/**
 * Authentication Service
 * Handles user registration, sign in, logout, password reset, and token persistence.
 */

import {
  signInWithEmailAndPassword,
  signOut,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { auth } from '../config/firebase.js';

const API_BASE_URL = import.meta.env.VITE_API_URL
  || import.meta.env.VITE_API_BASE_URL
  || 'http://localhost:5000/api';

const TOKEN_STORAGE_KEY = 'token';
const PERSISTENCE_STORAGE_KEY = 'authPersistence';

export function setAuthTokenStorage(token, rememberMe = false) {
  if (!token) {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    return;
  }

  if (rememberMe) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } else {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }

  localStorage.setItem(PERSISTENCE_STORAGE_KEY, rememberMe ? 'local' : 'session');
}

export function clearAuthTokenStorage() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(PERSISTENCE_STORAGE_KEY);
  sessionStorage.removeItem(PERSISTENCE_STORAGE_KEY);
}

/**
 * Registers a new student account
 * @param {Object} studentData - { name, email, password, university }
 */
export async function registerStudent(studentData) {
  const response = await fetch(`${API_BASE_URL}/auth/register-student`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(studentData),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const error = new Error(errorData.error || errorData.message || 'Registration failed');
    error.status = response.status;
    error.validationErrors = errorData.validationErrors || [];
    throw error;
  }

  return response.json();
}

/**
 * Signs in an existing student or organization
 * @param {string} email
 * @param {string} password
 * @param {boolean} rememberMe
 */
export async function loginUser(email, password, rememberMe = false) {
  const persistence = rememberMe
    ? browserLocalPersistence
    : browserSessionPersistence;

  await setPersistence(auth, persistence);
  localStorage.setItem(PERSISTENCE_STORAGE_KEY, rememberMe ? 'local' : 'session');

  const credential = await signInWithEmailAndPassword(auth, email, password);
  const tokenResult = await credential.user.getIdTokenResult();

  setAuthTokenStorage(tokenResult.token, rememberMe);

  return {
    user: credential.user,
    role: tokenResult.claims.role || null,
    token: tokenResult.token,
  };
}

/**
 * Sends a password reset email via Firebase Auth
 * @param {string} email
 */
export async function resetPassword(email) {
  if (!email || typeof email !== 'string' || !email.trim()) {
    throw new Error('A valid account email is required to send a password reset link.');
  }
  await sendPasswordResetEmail(auth, email.trim());
}

/**
 * Signs out the current user session
 */
export async function logoutUser() {
  await signOut(auth);
  clearAuthTokenStorage();
}
