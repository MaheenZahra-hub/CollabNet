/**
 * Authentication Service
 * Handles user registration, sign in, email verification,
 * logout, and token persistence.
 */

import {
  signInWithEmailAndPassword,
  signOut,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  sendPasswordResetEmail,
  sendEmailVerification,
  reload,
} from "firebase/auth";

import { auth } from "../config/firebase.js";

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000/api";

const TOKEN_STORAGE_KEY = "token";
const PERSISTENCE_STORAGE_KEY = "authPersistence";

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

  localStorage.setItem(
    PERSISTENCE_STORAGE_KEY,
    rememberMe ? "local" : "session",
  );
}

export function clearAuthTokenStorage() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(PERSISTENCE_STORAGE_KEY);
  sessionStorage.removeItem(PERSISTENCE_STORAGE_KEY);
}

/**
 * Registers a new student account.
 */
export async function registerStudent(studentData) {
  const response = await fetch(`${API_BASE_URL}/auth/register-student`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(studentData),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const error = new Error(
      errorData.error || errorData.message || "Registration failed",
    );
    error.status = response.status;
    error.validationErrors = errorData.validationErrors || [];
    throw error;
  }

  return response.json();
}

/**
 * Signs in an existing student or organization.
 */
export async function loginUser(email, password, rememberMe = false) {
  const persistence = rememberMe
    ? browserLocalPersistence
    : browserSessionPersistence;

  await setPersistence(auth, persistence);

  localStorage.setItem(
    PERSISTENCE_STORAGE_KEY,
    rememberMe ? "local" : "session",
  );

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
 * Sends an email verification link to the signed-in user.
 */
export async function sendVerificationEmail() {
  const firebaseUser = auth.currentUser;

  if (!firebaseUser) {
    throw new Error("You must be signed in to verify your email.");
  }

  if (firebaseUser.emailVerified) {
    return;
  }

  await sendEmailVerification(firebaseUser);
}

/**
 * Reloads the signed-in user's latest Firebase account information.
 */
export async function refreshEmailVerificationStatus() {
  const firebaseUser = auth.currentUser;

  if (!firebaseUser) {
    throw new Error("You must be signed in to check email verification.");
  }

  await reload(firebaseUser);
  await firebaseUser.getIdToken(true);

  return firebaseUser.emailVerified;
}

/**
 * Sends a password reset email.
 */
export async function resetPassword(email) {
  await sendPasswordResetEmail(auth, email);
}

/**
 * Signs out the current user session.
 */
export async function logoutUser() {
  await signOut(auth);
  clearAuthTokenStorage();
}
