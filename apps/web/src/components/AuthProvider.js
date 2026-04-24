'use client';

import { useEffect } from 'react';
import useAuthStore from '@/store/authStore';

/**
 * Runs initAuth on mount — silently restores session from HttpOnly cookie.
 * Must be a Client Component (uses useEffect).
 */
export default function AuthProvider({ children }) {
  const initAuth = useAuthStore((s) => s.initAuth);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  return <>{children}</>;
}
