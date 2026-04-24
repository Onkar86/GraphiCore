'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import useAuthStore from '@/store/authStore';
import styles from './orders.module.css';

const STATUS_BADGE = {
  pending:     'badge-muted',
  paid:        'badge-info',
  in_progress: 'badge-warning',
  delivered:   'badge-primary',
  completed:   'badge-success',
  disputed:    'badge-danger',
  refunded:    'badge-muted',
};

export default function BuyerOrdersPage() {
  const router = useRouter();
  const { user, accessToken, isLoading } = useAuthStore();

  const [orders,  setOrders]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [action,  setAction]  = useState({});   // orderId → loading state
  const [msg,     setMsg]     = useState('');

  useEffect(() => {
    if (!isLoading && (!user || user.role !== 'buyer')) router.push('/login');
  }, [user, isLoading, router]);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await api.get('/orders', {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        setOrders(data.data.orders);
      } catch (e) { console.error(e); }
      finally     { setLoading(false); }
    };
    if (accessToken) fetch();
  }, [accessToken]);

  const authHeaders = { headers: { Authorization: `Bearer ${accessToken}` } };

  const doAction = async (orderId, endpoint, body = {}) => {
    setAction((a) => ({ ...a, [orderId]: true }));
    setMsg('');
    try {
      await api.post(`/orders/${orderId}/${endpoint}`, body, authHeaders);
      // Refresh orders
      const { data } = await api.get('/orders', authHeaders);
      setOrders(data.data.orders);
      setMsg('✅ Action completed.');
    } catch (e) {
      setMsg(e.response?.data?.message || 'Action failed.');
    } finally {
      setAction((a) => ({ ...a, [orderId]: false }));
    }
  };

  const handleDownload = async (order) => {
    setAction((a) => ({ ...a, [order._id]: true }));
    try {
      const type = order.product?.type === 'template' ? 'deliverable' : 'delivery';
      const { data } = await api.get(`/orders/${order._id}/download/${type}`, authHeaders);
      if (data.data.downloadUrl) {
        window.open(data.data.downloadUrl, '_blank');
      } else if (data.data.downloadUrls) {
        data.data.downloadUrls.forEach((url) => window.open(url, '_blank'));
      }
    } catch (e) {
      setMsg(e.response?.data?.message || 'Download failed.');
    } finally {
      setAction((a) => ({ ...a, [order._id]: false }));
    }
  };

  const handleUploadRequirement = async (orderId) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.zip,.pdf,.doc,.docx,.txt';
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;

      setAction((a) => ({ ...a, [orderId]: true }));
      setMsg('');
      try {
        const { uploadToS3 } = await import('@/lib/upload');
        const res = await uploadToS3(file, 'private', accessToken);
        
        await api.post(`/orders/${orderId}/requirement`, { requirementKey: res.key }, authHeaders);
        
        const { data } = await api.get('/orders', authHeaders);
        setOrders(data.data.orders);
        setMsg('✅ Requirement uploaded. Designer has been notified!');
      } catch (e) {
        setMsg(e.response?.data?.message || 'Upload failed.');
      } finally {
        setAction((a) => ({ ...a, [orderId]: false }));
      }
    };
    input.click();
  };

  if (loading) return <div className="page-loader"><div className="spinner" style={{width:'3rem',height:'3rem'}} /></div>;

  return (
    <div className="section">
      <div className="container">
        <h1 style={{ marginBottom: '0.5rem' }}>My Orders</h1>
        <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem' }}>
          Track and manage all your purchases
        </p>

        {msg && <div className={`${styles.msg} ${msg.startsWith('✅') ? styles.msgSuccess : styles.msgError}`}>{msg}</div>}

        {orders.length === 0 ? (
          <div className={styles.empty}>
            <p style={{fontSize:'3rem'}}>🛍️</p>
            <p style={{marginTop:'0.75rem', color:'var(--color-text-muted)'}}>No orders yet. Start browsing!</p>
            <a href="/products" className="btn btn-primary mt-2">Browse Products</a>
          </div>
        ) : (
          <div className={styles.ordersList}>
            {orders.map((order) => (
              <div key={order._id} className={`${styles.orderCard} card`}>
                <div className={styles.orderHeader}>
                  <div className={styles.productInfo}>
                    <h3 className={styles.productTitle}>{order.product?.title || 'Product'}</h3>
                    <p className={styles.orderId}>Order #{order._id.slice(-8).toUpperCase()}</p>
                    <Link href={`/dashboard/orders/${order._id}`} className="btn btn-outline btn-sm mt-1" style={{ display: 'inline-block', width: 'fit-content' }}>
                      💬 View & Chat
                    </Link>
                  </div>
                  <div className={styles.orderMeta}>
                    <span className={`badge ${STATUS_BADGE[order.status] || 'badge-muted'}`}>
                      {order.status.replace('_', ' ')}
                    </span>
                    <span className={styles.amount}>₹{(order.amount / 100).toFixed(0)}</span>
                  </div>
                </div>

                <div className={styles.orderDetails}>
                  <span>🧑‍🎨 {order.designer?.name}</span>
                  <span>📅 {new Date(order.createdAt).toLocaleDateString('en-IN')}</span>
                  {order.deadline && <span>⏱ Due: {new Date(order.deadline).toLocaleDateString('en-IN')}</span>}
                </div>

                {/* Actions */}
                <div className={styles.orderActions}>

                  {/* Template download or delivered Service download */}
                  {['paid', 'delivered', 'completed'].includes(order.status) && order.product?.type === 'template' && (
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => handleDownload(order)}
                      disabled={action[order._id]}
                    >
                      {action[order._id] ? '⏳' : '⬇️'} Download Purchase
                    </button>
                  )}

                  {['delivered', 'completed'].includes(order.status) && order.product?.type === 'service' && (
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => handleDownload(order)}
                      disabled={action[order._id]}
                    >
                      {action[order._id] ? '⏳' : '⬇️'} Download Delivery
                    </button>
                  )}

                  {/* Upload Requirement for Services */}
                  {order.status === 'paid' && order.product?.type === 'service' && (
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => handleUploadRequirement(order._id)}
                      disabled={action[order._id]}
                    >
                      {action[order._id] ? '⏳' : '📤'} Upload Requirements
                    </button>
                  )}

                  {/* Complete & Revise */}
                  {order.status === 'delivered' && (
                    <>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => doAction(order._id, 'complete')}
                        disabled={action[order._id]}
                      >
                        ✅ Mark Complete
                      </button>
                      {order.revisions?.count < order.revisions?.max && (
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => {
                            const note = prompt('Describe the revision needed:');
                            if (note) doAction(order._id, 'revision', { note });
                          }}
                          disabled={action[order._id]}
                        >
                          🔄 Request Revision ({order.revisions.max - order.revisions.count} left)
                        </button>
                      )}
                    </>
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
