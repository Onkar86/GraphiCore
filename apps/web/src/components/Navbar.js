'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import useAuthStore from '@/store/authStore';
import styles from './Navbar.module.css';

export default function Navbar() {
  const { user, logout, isLoading } = useAuthStore();
  const router  = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  const dashboardPath =
    user?.role === 'admin'    ? '/admin'           :
    user?.role === 'designer' ? '/dashboard/designer' :
                                '/dashboard/buyer';

  return (
    <nav className={styles.navbar}>
      <div className="container flex items-center justify-between" style={{ height: '100%' }}>
        {/* Logo */}
        <Link href="/" className={styles.logo}>
          <span className="gradient-text">Graphics</span>Wale
        </Link>

        {/* Desktop Nav Links */}
        <div className={`${styles.navLinks} hide-mobile`}>
          <Link href="/products" className={styles.navLink}>Browse</Link>
          <Link href="/products?type=template" className={styles.navLink}>Templates</Link>
          <Link href="/products?type=service"  className={styles.navLink}>Services</Link>
        </div>

        {/* Right Side */}
        <div className="flex items-center gap-1">
          {isLoading ? (
            <div className="spinner" style={{ width: '1.2rem', height: '1.2rem' }} />
          ) : user ? (
            <div className={styles.userMenu}>
              <button className={styles.userBtn} onClick={() => setMenuOpen(!menuOpen)}>
                <span className={styles.avatar}>
                  {user.avatar
                    ? <img src={user.avatar} alt={user.name} />
                    : user.name?.[0]?.toUpperCase()}
                </span>
                <span className="hide-mobile">{user.name}</span>
                <span className={styles.chevron}>▾</span>
              </button>
              {menuOpen && (
                <div className={styles.dropdown} onClick={() => setMenuOpen(false)}>
                  <Link href={dashboardPath} className={styles.dropdownItem}>Dashboard</Link>
                  <Link href="/dashboard/buyer/orders" className={styles.dropdownItem}>My Orders</Link>
                  <hr className={styles.divider} />
                  <button className={styles.dropdownItem} onClick={handleLogout}>
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/login"    className="btn btn-ghost btn-sm hide-mobile">Sign In</Link>
              <Link href="/register" className="btn btn-primary btn-sm">Get Started</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
