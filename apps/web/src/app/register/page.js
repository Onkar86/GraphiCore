'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import useAuthStore from '@/store/authStore';
import styles from '../auth.module.css';

export default function RegisterPage() {
  const router = useRouter();
  const login  = useAuthStore((s) => s.login);

  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'buyer' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', form);
      login(data.data.user, data.data.accessToken);
      router.push(form.role === 'designer' ? '/dashboard/designer' : '/dashboard/buyer');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.authPage}>
      <div className={styles.glow} />

      <div className={`${styles.authCard} glass`}>
        <div className={styles.authHeader}>
          <Link href="/" className={styles.brandLink}>
            <span className="gradient-text" style={{ fontFamily: 'var(--font-heading)', fontSize: '1.5rem', fontWeight: 800 }}>GraphicsWale</span>
          </Link>
          <h1 className={styles.authTitle}>Create account</h1>
          <p className={styles.authSub}>Join thousands of designers and buyers</p>
        </div>

        {error && <div className={styles.errorBanner}>{error}</div>}

        {/* Role selector */}
        <div className={styles.roleToggle}>
          <button
            type="button"
            className={`${styles.roleBtn} ${form.role === 'buyer' ? styles.roleActive : ''}`}
            onClick={() => setForm({ ...form, role: 'buyer' })}
          >
            🛍️ I&apos;m a Buyer
          </button>
          <button
            type="button"
            className={`${styles.roleBtn} ${form.role === 'designer' ? styles.roleActive : ''}`}
            onClick={() => setForm({ ...form, role: 'designer' })}
          >
            🎨 I&apos;m a Designer
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.authForm}>
          <div className="form-group">
            <label className="form-label" htmlFor="name">Full Name</label>
            <input
              id="name" name="name" type="text"
              className="form-input"
              placeholder="Rahul Sharma"
              value={form.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">Email</label>
            <input
              id="reg-email" name="email" type="email"
              className="form-input"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">Password</label>
            <input
              id="reg-password" name="password" type="password"
              className="form-input"
              placeholder="At least 6 characters"
              value={form.password}
              onChange={handleChange}
              minLength={6}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary w-full btn-lg" disabled={loading}>
            {loading
              ? <><span className="spinner" style={{width:'1rem',height:'1rem'}} /> Creating account…</>
              : `Create ${form.role === 'designer' ? 'Designer' : 'Buyer'} Account`}
          </button>
        </form>

        <p className={styles.authFooter}>
          Already have an account?{' '}
          <Link href="/login" className={styles.authLink}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
