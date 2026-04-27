/**
 * ConfigPilot AI — Axios API Client
 * Pre-configured with auth token interceptor.
 */

import axios from 'axios';
import { auth } from './firebase';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Automatically attach Firebase ID token to every request.
// If the caller already set an Authorization header (e.g. useAuth verify call
// with a freshly-forced token), we skip to avoid overwriting it with a stale one.
api.interceptors.request.use(
  async (config) => {
    if (config.headers.Authorization) {
      // Caller already set the token — don't overwrite
      return config;
    }
    const user = auth?.currentUser;
    if (user) {
      try {
        const token = await user.getIdToken();
        config.headers.Authorization = `Bearer ${token}`;
      } catch (error) {
        console.error('Failed to get auth token:', error);
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
// NOTE: Do NOT redirect on 401 here — the React auth state (ProtectedRoute)
// already handles routing unauthenticated users to /login. A hard redirect
// via window.location causes a full page reload loop when tokens are still
// being propagated by Firebase after sign-in.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.warn('API returned 401 — auth will be handled by React state.');
    }
    return Promise.reject(error);
  }
);

export default api;
export { API_BASE_URL };
