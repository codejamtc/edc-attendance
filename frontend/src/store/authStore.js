import { create } from 'zustand';
import { authApi } from '../lib/api';

const useAuthStore = create((set, get) => ({
  user: JSON.parse(localStorage.getItem('edc_user') || 'null'),
  token: localStorage.getItem('edc_token') || null,
  isLoggedIn: !!localStorage.getItem('edc_token'),
  loading: false,
  error: null,

  login: async (username, password) => {
    set({ loading: true, error: null });
    try {
      const { data } = await authApi.login({ username, password });
      localStorage.setItem('edc_token', data.token);
      localStorage.setItem('edc_user', JSON.stringify(data.user));
      set({ user: data.user, token: data.token, isLoggedIn: true, loading: false });
      return { success: true };
    } catch (err) {
      const msg = err.response?.data?.error || 'Login failed';
      set({ error: msg, loading: false });
      return { success: false, error: msg };
    }
  },

  logout: () => {
    localStorage.removeItem('edc_token');
    localStorage.removeItem('edc_user');
    set({ user: null, token: null, isLoggedIn: false });
  },

  clearError: () => set({ error: null }),
}));

export default useAuthStore;
