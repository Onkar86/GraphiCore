'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import useAuthStore from '@/store/authStore';
import { uploadToS3 } from '@/lib/upload';
import styles from './designer.module.css';

export default function DesignerOrdersPage() {
  const router = useRouter();
  const { user, accessToken, isLoading } = useAuthStore();

  const [orders,   setOrders]   = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [actions,  setActions]  = useState({});
  const [msg,      setMsg]      = useState('');

  useEffect(() => {
    if (!isLoading && (!user || user.role !== 'designer')) router.push('/login');
  }, [user, isLoading, router]);

  const authHeaders = { headers: { Authorization: `Bearer ${accessToken}` } };

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await api.get('/orders', authHeaders);
        setOrders(data.data.orders);
      } catch (e) { console.error(e); }
      finally     { setLoading(false); }
    };
    if (accessToken) fetch();
  }, [accessToken]);

  const handleDeliver = async (orderId) => {
    const input = document.createElement('input');
    input.type = 'file'; input.multiple = true;
    input.onchange = async () => {
      const files = Array.from(input.files);
      if (!files.length) return;

      setActions((a) => ({ ...a, [orderId]: 'uploading' }));
      setMsg('');
      try {
        const keys = await Promise.all(
          files.map((file) => uploadToS3(file, 'deliverable', null).then((r) => r.key))
        );
        await api.post(`/orders/${orderId}/deliver`, { deliveryKeys: keys }, authHeaders);
        const { data } = await api.get('/orders', authHeaders);
        setOrders(data.data.orders);
        setMsg('✅ Files delivered to buyer!');
      } catch (e) {
        setMsg(e.response?.data?.message || 'Delivery failed.');
      } finally {
        setActions((a) => ({ ...a, [orderId]: false }));
      }
    };
    input.click();
  };

  if (loading) return <div className="page-loader"><div className="spinner" style={{width:'3rem',height:'3rem'}} /></div>;

  const activeOrders    = orders.filter((o) => ['paid','in_progress','delivered'].includes(o.status));
  const completedOrders = orders.filter((o) => o.status === 'completed');
  const totalEarned     = completedOrders.reduce((sum, o) => sum + o.amount, 0);

  return (
    <div className="section">
      <div className="container">
        <div className={styles.header}>
          <div>
            <h1>Designer Dashboard</h1>
            <p style={{ color: 'var(--color-text-muted)' }}>Manage your orders and listings</p>
          </div>
          <Link href="/dashboard/designer/listings/new" className="btn btn-primary">
            + New Listing
          </Link>
        </div>

        {/* Stats */}
        <div className={styles.statsRow}>
          {[
            { label: 'Active Orders',   value: activeOrders.length,               icon: '⚡' },
            { label: 'Completed',        value: completedOrders.length,             icon: '✅' },
            { label: 'Total Earned',     value: `₹${(totalEarned/100).toFixed(0)}`, icon: '💰' },
            { label: 'Total Orders',     value: orders.length,                      icon: '📦' },
          ].map((s) => (
            <div key={s.label} className={`${styles.statCard} card card-body`}>
              <span className={styles.statIcon}>{s.icon}</span>
              <span className={styles.statValue}>{s.value}</span>
              <span className={styles.statLabel}>{s.label}</span>
            </div>
          ))}
        </div>

        {msg && <div className={`${styles.msg} ${msg.startsWith('✅') ? styles.msgSuccess : styles.msgError}`}>{msg}</div>}

        <h2 style={{ margin: '2rem 0 1rem' }}>Active Orders</h2>

        {activeOrders.length === 0 ? (
          <div className={styles.empty}>No active orders at the moment.</div>
        ) : (
          <div className={styles.ordersList}>
            {activeOrders.map((order) => (
              <div key={order._id} className={`${styles.orderCard} card`}>
                <div className={styles.orderTop}>
                  <div>
                    <h3>{order.product?.title}</h3>
                    <p className={styles.buyerName}>👤 {order.buyer?.name}</p>
                    <p className={styles.orderId}>#{order._id.slice(-8).toUpperCase()}</p>
                    <Link href={`/dashboard/orders/${order._id}`} className="btn btn-outline btn-sm mt-1" style={{ display: 'inline-block', width: 'fit-content' }}>
                      💬 View & Chat
                    </Link>
                  </div>
                  <div className={styles.orderRight}>
                    <span className={`badge ${
                      order.status === 'in_progress' ? 'badge-warning' :
                      order.status === 'delivered'   ? 'badge-primary' : 'badge-muted'
                    }`}>{order.status.replace('_', ' ')}</span>
                    <span className={styles.amount}>₹{(order.amount/100).toFixed(0)}</span>
                  </div>
                </div>

                {order.requirementNote && (
                  <div className={styles.requirement}>
                    <strong>📝 Requirements:</strong> {order.requirementNote}
                  </div>
                )}

                {order.revisions?.notes?.length > 0 && (
                  <div className={styles.revisionNote}>
                    <strong>🔄 Latest revision note:</strong>{' '}
                    {order.revisions.notes.at(-1)?.note}
                  </div>
                )}

                <div className={styles.orderActions}>
                  {['paid', 'in_progress'].includes(order.status) && (
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => handleDeliver(order._id)}
                      disabled={actions[order._id]}
                    >
                      {actions[order._id] === 'uploading' ? '⏳ Uploading…' : '📤 Deliver Files'}
                    </button>
                  )}
                  {order.deadline && (
                    <span className={styles.deadline}>
                      ⏱ Due: {new Date(order.deadline).toLocaleDateString('en-IN')}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
