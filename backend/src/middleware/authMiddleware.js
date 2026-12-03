/**
 * @file authMiddleware.js
 * @description Verifies Firebase ID tokens and rejects revoked sessions.
 * ES Module compatible ("type": "module").
 */

import { auth } from "../config/firebaseAdmin.js";

export default async function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;

  // Expect: Bearer <FIREBASE_ID_TOKEN>
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      error: "Unauthorized: No token provided.",
    });
  }

  const idToken = authHeader.slice(7).trim();

  if (!idToken) {
    return res.status(401).json({
      error: "Unauthorized: No token provided.",
    });
  }

  try {
    // Verify signature, expiration, and revocation status.
    const decodedToken = await auth.verifyIdToken(idToken, true);

    req.user = decodedToken;

    return next();
  } catch (error) {
    // Do not log tokens or complete error details.
    console.error("Firebase token verification failed:", {
      code: error?.code || "unknown",
    });

    return res.status(401).json({
      error: "Unauthorized: Invalid, expired, or revoked token.",
    });
  }
}
