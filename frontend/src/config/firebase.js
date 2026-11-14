/**
 * @file firebase.js
 * @description Client-side Firebase configuration for CollabNet frontend.
 * Initializes the Firebase app and exports the browser Authentication and Firestore instances.
 */

import { initializeApp } from 'firebase/app';
import { getAuth, setPersistence, browserSessionPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Reads Vite environment variables configured in frontend/.env.local
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Initialize Firebase client app
const app = initializeApp(firebaseConfig);

// Export authentication and firestore services for client-side usage
export const auth = getAuth(app);
export const db = getFirestore(app);

// Scope auth session to the active browser session so closing the browser clears old test logins
setPersistence(auth, browserSessionPersistence).catch((err) => {
  console.error('Failed to configure Firebase session persistence:', err);
});

export default app;