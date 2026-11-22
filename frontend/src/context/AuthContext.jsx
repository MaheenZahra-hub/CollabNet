/**
 * @file AuthContext.jsx
 * @description Global authentication provider managing Firebase session state, role claims, and Firestore role fallbacks.
 */

import { useState, useEffect } from 'react';
import { onIdTokenChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { AuthContext } from './authContext';
import { loginUser, logoutUser } from '../services/authService';
import { getStudentFirestoreDoc } from '../services/studentService';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(Boolean(auth));

  useEffect(() => {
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

            // Fallback: check Firestore collections if custom claim is not yet attached
            if (!resolvedRole) {
              const studentDoc = await getStudentFirestoreDoc(firebaseUser.uid).catch(() => null);
              if (studentDoc) {
                resolvedRole = studentDoc.role || 'student';
              } else if (db) {
                const orgSnap = await getDoc(doc(db, 'organizations', firebaseUser.uid)).catch(() => null);
                if (orgSnap?.exists()) {
                  resolvedRole = orgSnap.data()?.role || 'organization';
                }
              }
            }

            setUserRole(resolvedRole);
            localStorage.setItem('token', tokenResult.token);
          } catch (error) {
            console.error('Could not read Firebase ID token claims:', error);
            setUserRole(null);
            localStorage.removeItem('token');
          }
        } else {
          setUser(null);
          setUserRole(null);
          localStorage.removeItem('token');
        }
        setLoading(false);
      });

      return () => unsubscribe();
    }
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const { user: firebaseUser, role, token } = await loginUser(email, password);
      setUser({
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName || firebaseUser.email || 'Member',
      });
      setUserRole(role);
      localStorage.setItem('token', token);
      return role;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await logoutUser();
    setUser(null);
    setUserRole(null);
  };

  const refreshUserClaims = async () => {
    const firebaseUser = auth?.currentUser;
    if (!firebaseUser) {
      throw new Error('You must be signed in to refresh your account.');
    }

    const tokenResult = await firebaseUser.getIdTokenResult(true);
    setUser({
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      displayName: firebaseUser.displayName || firebaseUser.email || 'Member',
    });
    setUserRole(tokenResult.claims.role || null);
    localStorage.setItem('token', tokenResult.token);
    return tokenResult.claims.role || null;
  };

  const value = {
    user,
    currentUser: user,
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