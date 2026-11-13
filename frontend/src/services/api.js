/**
 * @file api.js
 * @description Centralized Axios instance with automatic authentication injection.
 */

import axios from 'axios';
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
    try {
      const currentUser = auth?.currentUser;
      if (currentUser) {
        const token = await currentUser.getIdToken();
        config.headers.Authorization = `Bearer ${token}`;
      } else {
        // Fallback for local development if auth is not yet set up
        const devToken = localStorage.getItem('token');
        if (devToken) {
          config.headers.Authorization = `Bearer ${devToken}`;
        }
      }
    } catch (error) {
      console.warn('Could not attach Firebase auth token:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;