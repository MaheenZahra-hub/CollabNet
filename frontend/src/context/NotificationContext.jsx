import { useState } from 'react';
import { NotificationContext } from './notificationContext';

/**
 * Notification Context
 * Manages toast messages and global alerts across all screens.
 */
export function NotificationProvider({ children }) {
  const [notification, setNotification] = useState(null);

  // Show a notification banner/toast
  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const clearNotification = () => setNotification(null);

  return (
    <NotificationContext.Provider value={{ notification, showNotification, clearNotification }}>
      {children}
      {/* Toast popup renderer */}
      {notification && (
        <div 
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            padding: '12px 20px',
            borderRadius: '8px',
            background: notification.type === 'error'
              ? '#ef4444'
              : notification.type === 'warning'
                ? '#d97706'
                : '#2563eb',
            color: '#ffffff',
            fontSize: '13px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            zIndex: 9999
          }}
        >
          {notification.message}
        </div>
      )}
    </NotificationContext.Provider>
  );
}
