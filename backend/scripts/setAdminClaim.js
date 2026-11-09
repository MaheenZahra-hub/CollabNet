import { auth } from '../src/config/firebaseAdmin.js';

const uid = process.argv[2]?.trim();

if (!uid) {
  throw new Error('Usage: node scripts/setAdminClaim.js <firebase-user-uid>');
}

const user = await auth.getUser(uid);
await auth.setCustomUserClaims(uid, {
  ...(user.customClaims || {}),
  role: 'admin',
});

console.log(`Administrator role assigned to Firebase user ${uid}.`);
