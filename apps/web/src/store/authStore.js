'use client';

import { create } from 'zustand';

const useAuthStore = create((set, get) => ({
  user:        null,
  accessToken: null,
  isLoading:   true,

  setToken: (token) => set({ accessToken: token }),

  setUser: (user) => set({ user }),

  login: (user, token) => set({ user, accessToken: token, isLoading: false }),

  logout: () => {
    set({ user: null, accessToken: null, isLoading: false });
    // Call logout API to clear cookie (fire-and-forget)
    import('@/lib/api').then(({ default: api }) => {
      api.post('/auth/logout').catch(() => {});
    });
  },

  initAuth: async () => {
    set({ isLoading: true });
    try {
      // Try to refresh access token using HttpOnly cookie
      const { default: api } = await import('@/lib/api');
      const { data } = await api.post('/auth/refresh');
      const token = data.data.accessToken;

      // Fetch user profile
      const meRes = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });

      set({ user: meRes.data.data.user, accessToken: token, isLoading: false });
    } catch {
      set({ user: null, accessToken: null, isLoading: false });
    }
  },

  isAuthenticated: () => !!get().accessToken,
  isAdmin:         () => get().user?.role === 'admin',
  isDesigner:      () => get().user?.role === 'designer',
  isBuyer:         () => get().user?.role === 'buyer',
}));

// Expose store globally for the Axios interceptor
if (typeof window !== 'undefined') {
  window.__authStore = useAuthStore;
}

export default useAuthStore;
