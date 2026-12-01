import axios from 'axios';

/**
 * Configured Axios instance for all API calls.
 * - Sends cookies with every request (for HTTP-only JWT)
 * - Handles 401 responses by clearing local auth state
 */
const apiBaseUrl = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL.replace(/\/$/, '')}/api`
  : '/api';

const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true, // Send cookies with every request
  timeout: 30000,        // 30s timeout (AI responses can be slow)
  headers: {
    'Content-Type': 'application/json',
  },
});

// ─── Response Interceptor ─────────────────────────────────────────────────────

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Session expired — clear local auth state
      // Import lazily to avoid circular dependency
      import('../store/authStore').then(({ useAuthStore }) => {
        useAuthStore.getState().clearUser();
      });
    }
    return Promise.reject(error);
  }
);

export default api;
