/**
 * @file AuthContext.jsx
 * @description Global authentication provider managing Firebase session state, role claims, and Firestore role fallbacks.
 */

import { useState, useEffect } from 'react';
import { onIdTokenChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { AuthContext } from './authContext';
import { loginUser, logoutUser, setAuthTokenStorage, clearAuthTokenStorage } from '../services/authService';
import { getStudentFirestoreDoc } from '../services/studentService';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [studentProfile, setStudentProfile] = useState(null);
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

            const studentDoc = await getStudentFirestoreDoc(firebaseUser.uid).catch(() => null);
            if (studentDoc) {
              setStudentProfile(studentDoc);
              if (!resolvedRole) {
                resolvedRole = studentDoc.role || 'student';
              }
            } else if (!resolvedRole && db) {
              const orgSnap = await getDoc(doc(db, 'organizations', firebaseUser.uid)).catch(() => null);
              if (orgSnap?.exists()) {
                resolvedRole = orgSnap.data()?.role || 'organization';
              }
            }

            const rememberMe = localStorage.getItem('authPersistence') === 'local';

            setUserRole(resolvedRole);
            setAuthTokenStorage(tokenResult.token, rememberMe);
          } catch (error) {
            console.error('Could not read Firebase ID token claims:', error);
            await logoutUser().catch(() => {});
            setUser(null);
            setUserRole(null);
            setStudentProfile(null);
            clearAuthTokenStorage();
          }
        } else {
          setUser(null);
          setUserRole(null);
          setStudentProfile(null);
          clearAuthTokenStorage();
        }
        setLoading(false);
      });

      return () => unsubscribe();
    }
  }, []);

  const updateStudentProfileState = (updatedFields) => {
    setStudentProfile((prev) => ({ ...(prev || {}), ...updatedFields }));
    if (updatedFields?.fullName) {
      setUser((prev) => (prev ? { ...prev, displayName: updatedFields.fullName } : prev));
    }
  };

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
    setStudentProfile(null);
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
    currentUser: user,
    userRole,
    studentProfile,
    updateStudentProfileState,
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