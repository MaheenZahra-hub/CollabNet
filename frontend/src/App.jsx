import React from 'react';
import AppRoutes from './routes';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';

/**
 * Root Application Component
 * Wraps global context providers (Auth & Notifications) around the application router.
 */
export default function App() {
  return (
    // Provides global user authentication state (logged in user, tokens, roles)
    <AuthProvider>
      {/* Provides global toast/banner notifications across all pages */}
      <NotificationProvider>
        {/* Handles client-side page routing */}
        <AppRoutes />
      </NotificationProvider>
    </AuthProvider>
  );
}