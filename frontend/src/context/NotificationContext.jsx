import { useState } from 'react';
import { NotificationContext } from './notificationContext';
import api from '../services/api';

/**
 * Notification Context
 * Manages toast messages across all screens and provides a safe non-blocking
 * helper for recording student notification events via the backend service.
 */
export function NotificationProvider({ children }) {
  const [notification, setNotification] = useState(null);

  // Show a notification banner/toast
  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const clearNotification = () => setNotification(null);

  // Non-blocking event helper: never throws or interrupts the caller's action
  const emitStudentNotification = async (payload) => {
    try {
      if (!payload || !payload.type || !payload.title || !payload.body) {
        return null;
      }
      const res = await api.post('/notifications/events', payload);
      return res?.data?.data || null;
    } catch (err) {
      console.warn('Student notification event skipped:', err?.message || err);
      return null;
    }
  };

  return (
    <NotificationContext.Provider
      value={{
        notification,
        showNotification,
        clearNotification,
        emitStudentNotification,
      }}
    >
      {children}
      {/* Toast popup renderer */}
      {notification && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            padding: '12px 20px',
            borderRadius: '8px',
            background:
              notification.type === 'error'
                ? '#ef4444'
                : notification.type === 'warning'
                  ? '#d97706'
                  : notification.type === 'success'
                    ? '#16a34a'
                    : '#64748b',
            color: '#ffffff',
            fontSize: '13px',
            fontWeight: 600,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            zIndex: 9999,
          }}
        >
          {notification.message}
        </div>
      )}
    </NotificationContext.Provider>
  );
}