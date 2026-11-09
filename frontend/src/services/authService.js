/**
 * Authentication Service
 * Handles user registration, sign in, logout, and token persistence.
 */

import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth } from '../config/firebase.js';

const API_BASE_URL = import.meta.env.VITE_API_URL
  || import.meta.env.VITE_API_BASE_URL
  || 'http://localhost:5000/api';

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
 */
export async function loginUser(email, password) {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  const tokenResult = await credential.user.getIdTokenResult();

  return {
    user: credential.user,
    role: tokenResult.claims.role || null,
    token: tokenResult.token,
  };
}

/**
 * Signs out the current user session
 */
export async function logoutUser() {
  await signOut(auth);
  localStorage.removeItem('token');
}