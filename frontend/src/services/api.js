/**
 * @file api.js
 * @description Centralized Axios instance with automatic authentication injection and expired-session handling.
 */

import axios from 'axios';
import { signOut } from 'firebase/auth';
import { auth } from '../config/firebase.js';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor: inject Bearer token on every outgoing request
api.interceptors.request.use(
  async (config) => {
    await auth.authStateReady();

    const currentUser = auth.currentUser;
    if (currentUser) {
      const token = await currentUser.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      // Fallback for local development if auth is not yet set up
      const devToken = localStorage.getItem('token') || sessionStorage.getItem('token');
      if (devToken) {
        config.headers.Authorization = `Bearer ${devToken}`;
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor: handle expired/revoked sessions on 401 responses
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest?._retry) {
      originalRequest._retry = true;
      const currentUser = auth.currentUser;

      if (currentUser) {
        try {
          const freshToken = await currentUser.getIdToken(true);
          originalRequest.headers.Authorization = `Bearer ${freshToken}`;
          return api(originalRequest);
        } catch {
          await signOut(auth).catch(() => {});
        }
      }

      localStorage.removeItem('token');
      sessionStorage.removeItem('token');
      localStorage.removeItem('authPersistence');
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }

    return Promise.reject(error);
  }
);

export default api;