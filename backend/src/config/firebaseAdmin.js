/**
 * @file firebaseAdmin.js
 * @description Securely initializes Firebase Admin SDK using environment variables.
 * ES Module compatible ("type": "module").
 */

import 'dotenv/config';
import admin from 'firebase-admin';

// Cleans up quotes and formats newlines properly so RSA RS256 parsing succeeds
const formatPrivateKey = (key) => {
  if (!key) return undefined;
  return key
    .replace(/^["']|["']$/g, '') // strips outer quotes if dotenv included them
    .replace(/\\n/g, '\n');       // turns '\n' characters into real line breaks
};

const requiredEnvironmentVariables = [
  'FIREBASE_PROJECT_ID',
  'FIREBASE_CLIENT_EMAIL',
  'FIREBASE_PRIVATE_KEY',
];
const missingEnvironmentVariables = requiredEnvironmentVariables.filter(
  (name) => !process.env[name]?.trim()
);

if (missingEnvironmentVariables.length) {
  throw new Error(
    `Missing Firebase Admin configuration: ${missingEnvironmentVariables.join(', ')}.`
  );
}

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: formatPrivateKey(process.env.FIREBASE_PRIVATE_KEY),
    }),
  });
}

const db = admin.firestore();
const auth = admin.auth();

export { admin, db, auth };
export default admin;