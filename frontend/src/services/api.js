/**
 * @file api.js
 * @description Centralized Axios instance with automatic Firebase authentication and expired-session handling.
 */

import axios from "axios";
import { signOut } from "firebase/auth";
import { auth } from "../config/firebase.js";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach the current Firebase user's ID token to authenticated requests.
api.interceptors.request.use(
  async (config) => {
    await auth.authStateReady();

    const currentUser = auth.currentUser;

    if (currentUser) {
      const token = await currentUser.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      delete config.headers.Authorization;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// Refresh an expired token once before ending the session.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry
    ) {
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

      localStorage.removeItem("token");
      sessionStorage.removeItem("token");

      if (window.location.pathname !== "/login") {
        window.location.assign("/login");
      }
    }

    return Promise.reject(error);
  },
);

export default api;
