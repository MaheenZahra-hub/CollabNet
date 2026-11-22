import { useState, useEffect } from 'react';
import { onIdTokenChanged } from 'firebase/auth';
import { auth } from '../config/firebase';
import { AuthContext } from './authContext';
import { loginUser, logoutUser, setAuthTokenStorage, clearAuthTokenStorage } from '../services/authService';
import { loginUser, logoutUser } from '../services/authService';
import { getStudentFirestoreDoc } from '../services/studentService';

/**
 * Authentication Context
 * Manages global user session, role, and auth status.
 * Supports both real Firebase auth subscriptions and local development states.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(Boolean(auth));

  useEffect(() => {
    // If Firebase Auth is initialized, listen for live auth state changes
    if (auth) {
      const unsubscribe = onIdTokenChanged(auth, async (firebaseUser) => {
        if (firebaseUser) {
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName || firebaseUser.email || 'Member',
          });
          try {
  const tokenResult = await firebaseUser.getIdTokenResult();
  let resolvedRole = tokenResult.claims.role || null;

  // Fallback: check Firestore if custom claim is not yet attached
  if (!resolvedRole) {
    const studentDoc = await getStudentFirestoreDoc(firebaseUser.uid).catch(() => null);
    if (studentDoc) {
      resolvedRole = studentDoc.role || 'student';
    }
  }

  const rememberMe = localStorage.getItem('authPersistence') === 'local';

  setUserRole(resolvedRole);
  setAuthTokenStorage(tokenResult.token, rememberMe);
} catch (error) {
  console.error('Could not read Firebase ID token claims:', error);
  setUserRole(null);
  clearAuthTokenStorage();
}
        setLoading(false);
      });

      return () => unsubscribe();
    }
  }, []);

  const login = async (email, password, rememberMe = false) => {
    setLoading(true);
    try {
      const { user: firebaseUser, role, token } = await loginUser(email, password, rememberMe);
      setUser({
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName || firebaseUser.email || 'Member',
      });
      setUserRole(role);
      setAuthTokenStorage(token, rememberMe);
      return role;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await logoutUser();
    setUser(null);
    setUserRole(null);
    clearAuthTokenStorage();
  };

  const refreshUserClaims = async () => {
    const firebaseUser = auth?.currentUser;
    if (!firebaseUser) {
      throw new Error('You must be signed in to refresh your account.');
    }

    const tokenResult = await firebaseUser.getIdTokenResult(true);
    const rememberMe = localStorage.getItem('authPersistence') === 'local';
    setUser({
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      displayName: firebaseUser.displayName || firebaseUser.email || 'Member',
    });
    setUserRole(tokenResult.claims.role || null);
    setAuthTokenStorage(tokenResult.token, rememberMe);
    return tokenResult.claims.role || null;
  };

  const value = {
    user,
    currentUser: user, // Alias so both useAuth().user and useAuth().currentUser work smoothly
    userRole,
    loading,
    login,
    logout,
    refreshUserClaims,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}