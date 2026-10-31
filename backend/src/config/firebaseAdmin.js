// Every request to your backend API must carry a Firebase ID token that is verified cryptographically by Firebase Admin SDK 

const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.applicationDefault() // or cert(serviceAccount)
  });
}

module.exports = admin;