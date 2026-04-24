'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import useAuthStore from '@/store/authStore';
import styles from '../admin.module.css';

export default function AdminUsersPage() {
  const router = useRouter();
  const { user, accessToken, isLoading } = useAuthStore();

  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState('');
  const [msg,     setMsg]     = useState('');

  useEffect(() => {
    if (!isLoading && (!user || user.role !== 'admin')) router.push('/login');
  }, [user, isLoading, router]);

  const authHeaders = { headers: { Authorization: `Bearer ${accessToken}` } };

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = search ? `?search=${search}` : '';
      const { data } = await api.get(`/admin/users${params}`, authHeaders);
      setUsers(data.data.users);
    } catch (e) { console.error(e); }
    finally     { setLoading(false); }
  }, [search, accessToken]);

  useEffect(() => { if (accessToken) fetchUsers(); }, [fetchUsers, accessToken]);

  const toggleActive = async (userId, currentStatus) => {
    setMsg('');
    try {
      await api.put(`/admin/users/${userId}`, { isActive: !currentStatus }, authHeaders);
      setMsg(`✅ User ${!currentStatus ? 'activated' : 'suspended'}.`);
      fetchUsers();
    } catch (e) {
      setMsg(e.response?.data?.message || 'Action failed.');
    }
  };

  return (
    <div className="section">
      <div className="container">
        <h1 style={{ marginBottom: '1.5rem' }}>User Management</h1>

        <div className={styles.searchBar}>
          <input
            type="text"
            className="form-input"
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ maxWidth: 320 }}
          />
          <button className="btn btn-outline btn-sm" onClick={fetchUsers}>Search</button>
        </div>

        {msg && <div className={`${styles.msg} ${msg.startsWith('✅') ? styles.msgSuccess : styles.msgError}`}>{msg}</div>}

        {loading ? (
          <div className="page-loader"><div className="spinner" style={{width:'2rem',height:'2rem'}} /></div>
        ) : (
          <div className={styles.table}>
            <div className={styles.tableHeader}>
              <span>Name</span>
              <span>Email</span>
              <span>Role</span>
              <span>Status</span>
              <span>Joined</span>
              <span>Actions</span>
            </div>
            {users.map((u) => (
              <div key={u._id} className={styles.tableRow}>
                <span style={{fontWeight:600}}>{u.name}</span>
                <span style={{color:'var(--color-text-muted)',fontSize:'0.875rem'}}>{u.email}</span>
                <span className={`badge ${
                  u.role === 'admin'    ? 'badge-danger'  :
                  u.role === 'designer' ? 'badge-primary' : 'badge-muted'
                }`}>{u.role}</span>
                <span className={`badge ${u.isActive ? 'badge-success' : 'badge-danger'}`}>
                  {u.isActive ? 'Active' : 'Suspended'}
                </span>
                <span style={{color:'var(--color-text-dim)',fontSize:'0.8rem'}}>
                  {new Date(u.createdAt).toLocaleDateString('en-IN')}
                </span>
                <div className={styles.tableActions}>
                  {u.role !== 'admin' && (
                    <button
                      className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-outline'}`}
                      onClick={() => toggleActive(u._id, u.isActive)}
                    >
                      {u.isActive ? 'Suspend' : 'Activate'}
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
