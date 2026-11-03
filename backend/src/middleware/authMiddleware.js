/**
 * @file authMiddleware.js
 * @description Verifies incoming Firebase JWT Bearer tokens from the Authorization header.
 * ES Module compatible ("type": "module").
 */

import { auth } from '../config/firebaseAdmin.js';

export default async function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;

  // Expect: Bearer <FIREBASE_ID_TOKEN>
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: No token provided.' });
  }

  const idToken = authHeader.split('Bearer ')[1];

  try {
    const decodedToken = await auth.verifyIdToken(idToken);
    req.user = decodedToken; // Attaches uid, email, and custom claims to req
    next();
  } catch (error) {
    console.error('Token verification error:', error.message);
    return res.status(401).json({ error: 'Unauthorized: Invalid or expired token.' });
  }
}