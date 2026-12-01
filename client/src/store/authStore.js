import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authApi } from '../api/auth';

/**
 * Zustand auth store with persistence.
 * Stores minimal user data in localStorage (no sensitive data).
 */
export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      isLoading: false,
      error: null,

      setUser: (user) => set({ user, error: null }),

      clearUser: () => set({ user: null }),

      login: async (email, password) => {
        set({ isLoading: true, error: null });
        try {
          const response = await authApi.login({ email, password });
          set({ user: response.data.user, isLoading: false });
          return { success: true };
        } catch (error) {
          const message = error.response?.data?.message || 'Login failed';
          set({ error: message, isLoading: false });
          return { success: false, message };
        }
      },

      register: async (name, email, password) => {
        set({ isLoading: true, error: null });
        try {
          const response = await authApi.register({ name, email, password });
          set({ user: response.data.user, isLoading: false });
          return { success: true };
        } catch (error) {
          const message = error.response?.data?.message || 'Registration failed';
          set({ error: message, isLoading: false });
          return { success: false, message };
        }
      },

      logout: async () => {
        try {
          await authApi.logout();
        } catch {
          // Ignore logout errors — clear local state regardless
        }
        set({ user: null, error: null });
      },

      fetchMe: async () => {
        try {
          const response = await authApi.me();
          set({ user: response.data.user });
        } catch {
          set({ user: null });
        }
      },
    }),
    {
      name: 'shopassist-auth',
      // Only persist the user object, not loading/error states
      partialize: (state) => ({ user: state.user }),
    }
  )
);
