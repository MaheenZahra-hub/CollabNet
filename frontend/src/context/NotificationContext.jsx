import React, { createContext, useContext, useState } from 'react';

/**
 * Notification Context
 * Manages toast messages and global alerts across all screens.
 */
const NotificationContext = createContext(null);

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
            background: notification.type === 'error' ? '#ef4444' : '#2563eb',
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

/**
 * Custom hook to consume notification alerts in any component
 */
export function useNotification() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
}