'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import useAuthStore from '@/store/authStore';
import styles from './admin.module.css';

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, accessToken, isLoading } = useAuthStore();
  const [stats, setStats]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && (!user || user.role !== 'admin')) router.push('/login');
  }, [user, isLoading, router]);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await api.get('/admin/stats', {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        setStats(data.data);
      } catch (e) { console.error(e); }
      finally     { setLoading(false); }
    };
    if (accessToken) fetch();
  }, [accessToken]);

  if (loading || !stats) {
    return <div className="page-loader"><div className="spinner" style={{width:'3rem',height:'3rem'}} /></div>;
  }

  const STAT_CARDS = [
    { label: 'Total Users',       value: stats.users.total,           icon: '👥', sub: `${stats.users.designers} designers · ${stats.users.buyers} buyers`, color: 'var(--color-primary)' },
    { label: 'Total Products',    value: stats.products.total,         icon: '🖼️', sub: `${stats.products.pendingApproval} pending approval`,               color: 'var(--color-secondary)' },
    { label: 'Total Orders',      value: stats.orders.total,           icon: '📦', sub: `${stats.orders.completed} completed`,                               color: 'var(--color-success)' },
    { label: 'Revenue (INR)',     value: `₹${stats.revenue.totalINR.toFixed(0)}`, icon: '💰', sub: 'gross revenue (no commission yet)',  color: 'var(--color-warning)' },
  ];

  return (
    <div className="section">
      <div className="container">
        <h1 style={{ marginBottom: '0.35rem' }}>Admin Dashboard</h1>
        <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem' }}>Platform overview & management</p>

        {/* Stats Grid */}
        <div className={styles.statsGrid}>
          {STAT_CARDS.map((s) => (
            <div key={s.label} className={`${styles.statCard} card card-body`}>
              <div className={styles.statTop}>
                <span className={styles.statIcon}>{s.icon}</span>
                <span className={styles.statValue} style={{ color: s.color }}>{s.value}</span>
              </div>
              <p className={styles.statLabel}>{s.label}</p>
              <p className={styles.statSub}>{s.sub}</p>
            </div>
          ))}
        </div>

        {/* Quick Nav */}
        <h2 style={{ marginTop: '2.5rem', marginBottom: '1rem' }}>Management</h2>
        <div className={styles.navGrid}>
          {[
            { href: '/admin/products', icon: '🖼️', title: 'Products',   desc: `${stats.products.pendingApproval} pending approval` },
            { href: '/admin/users',    icon: '👥', title: 'Users',      desc: `${stats.users.total} total users` },
            { href: '/admin/orders',   icon: '📦', title: 'Orders',     desc: `${stats.orders.total} total orders` },
          ].map((item) => (
            <Link key={item.href} href={item.href} className={`${styles.navCard} card card-body`}>
              <span className={styles.navIcon}>{item.icon}</span>
              <div>
                <h3 className={styles.navTitle}>{item.title}</h3>
                <p className={styles.navDesc}>{item.desc}</p>
              </div>
              <span className={styles.navArrow}>→</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
