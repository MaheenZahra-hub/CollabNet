import React, { createContext, useContext, useState, useEffect } from 'react';
import { onAuthStateChanged, signOut as firebaseSignOut } from 'firebase/auth';
import { auth } from '../config/firebase';

/**
 * Authentication Context
 * Manages global user session, role, and auth status.
 * Supports both real Firebase auth subscriptions and local development states.
 */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // If Firebase Auth is initialized, listen for live auth state changes
    if (auth) {
      const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        if (firebaseUser) {
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName || 'Student',
          });
          setUserRole('student');
        } else {
          setUser(null);
          setUserRole(null);
        }
        setLoading(false);
      });

      return () => unsubscribe();
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    // Dev fallback login
    setUser({ email, uid: 'dev-user-123', displayName: 'Student' });
    setUserRole('student');
    setLoading(false);
  };

  const logout = async () => {
    try {
      if (auth) await firebaseSignOut(auth);
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setUser(null);
      setUserRole(null);
    }
  };

  const value = {
    user,
    currentUser: user, // Alias so both useAuth().user and useAuth().currentUser work smoothly
    userRole,
    loading,
    login,
    logout,
    setUser,
    setUserRole,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}