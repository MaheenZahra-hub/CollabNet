const admin = require('../config/firebaseAdmin');

module.exports = async function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;

  // Expect: Bearer <FIREBASE_ID_TOKEN>
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: No token provided.' });
  }

  const idToken = authHeader.split('Bearer ')[1];

  try {
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    req.user = decodedToken; // Attaches uid, email, and custom claims to req
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Unauthorized: Invalid or expired token.' });
  }
};