'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import useAuthStore from '@/store/authStore';
import styles from '../admin.module.css';

export default function AdminProductsPage() {
  const router = useRouter();
  const { user, accessToken, isLoading } = useAuthStore();

  const [products, setProducts] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [filter,   setFilter]   = useState('pending');
  const [msg,      setMsg]      = useState('');

  useEffect(() => {
    if (!isLoading && (!user || user.role !== 'admin')) router.push('/login');
  }, [user, isLoading, router]);

  const authHeaders = { headers: { Authorization: `Bearer ${accessToken}` } };

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/products?status=${filter}`, authHeaders);
      setProducts(data.data.products);
    } catch (e) { console.error(e); }
    finally     { setLoading(false); }
  }, [filter, accessToken]);

  useEffect(() => { if (accessToken) fetchProducts(); }, [fetchProducts, accessToken]);

  const handleApprove = async (productId, status) => {
    setMsg('');
    try {
      await api.put(`/admin/products/${productId}/status`, { status }, authHeaders);
      setMsg(`✅ Product ${status}.`);
      fetchProducts();
    } catch (e) {
      setMsg(e.response?.data?.message || 'Action failed.');
    }
  };

  return (
    <div className="section">
      <div className="container">
        <h1 style={{ marginBottom: '1.5rem' }}>Product Management</h1>

        {/* Filter tabs */}
        <div className={styles.filterTabs}>
          {['pending', 'approved', 'rejected'].map((s) => (
            <button
              key={s}
              className={`${styles.filterTabBtn} ${filter === s ? styles.filterTabActive : ''}`}
              onClick={() => setFilter(s)}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        {msg && <div className={`${styles.msg} ${msg.startsWith('✅') ? styles.msgSuccess : styles.msgError}`}>{msg}</div>}

        {loading ? (
          <div className="page-loader"><div className="spinner" style={{width:'2rem',height:'2rem'}} /></div>
        ) : products.length === 0 ? (
          <div className={styles.empty}>No {filter} products.</div>
        ) : (
          <div className={styles.table}>
            <div className={styles.tableHeader}>
              <span>Product</span>
              <span>Designer</span>
              <span>Price</span>
              <span>Type</span>
              <span>Actions</span>
            </div>
            {products.map((p) => (
              <div key={p._id} className={styles.tableRow}>
                <span className={styles.productTitle}>{p.title}</span>
                <span style={{color:'var(--color-text-muted)'}}>{p.designer?.name}</span>
                <span>₹{p.price}</span>
                <span className={`badge ${p.type === 'service' ? 'badge-primary' : 'badge-muted'}`}>{p.type}</span>
                <div className={styles.tableActions}>
                  {p.status !== 'approved' && (
                    <button className="btn btn-sm" style={{background:'rgba(34,197,94,0.15)',color:'var(--color-success)',border:'1px solid rgba(34,197,94,0.3)'}} onClick={() => handleApprove(p._id, 'approved')}>
                      ✅ Approve
                    </button>
                  )}
                  {p.status !== 'rejected' && (
                    <button className="btn btn-danger btn-sm" onClick={() => handleApprove(p._id, 'rejected')}>
                      ✗ Reject
                    </button>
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
