import React, { createContext, useContext, useState, useEffect } from 'react';

/**
 * Authentication Context
 * Manages global user session, user role, and authentication status.
 * Includes safe fallbacks so the UI works smoothly even before Firebase keys are configured.
 */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Current user object (null when logged out)
  const [user, setUser] = useState(null);

  // User role: 'student', 'organization', or null
  const [userRole, setUserRole] = useState(null);

  // Loading state while checking active session
  const [loading, setLoading] = useState(false);

  // Placeholder login handler for frontend testing
  const login = async (email, password) => {
    setLoading(true);
    // Mock user session for development
    setUser({ email, uid: 'dev-user-123' });
    setUserRole('student');
    setLoading(false);
  };

  // Logout handler
  const logout = async () => {
    setUser(null);
    setUserRole(null);
  };

  const value = {
    user,
    userRole,
    loading,
    login,
    logout,
    setUser,
    setUserRole,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Custom hook to consume authentication context in any component
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}