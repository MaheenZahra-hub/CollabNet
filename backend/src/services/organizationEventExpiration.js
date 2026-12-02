import { admin, db } from '../config/firebaseAdmin.js';
import { isOpportunityExpired } from '../utils/organizationEvent.js';

export async function expireDueOrganizationEvents(now = new Date()) {
  const snapshot = await db.collection('events')
    .where('status', 'in', ['published', 'active'])
    .get();
  let expiredCount = 0;

  for (const document of snapshot.docs) {
    if (!isOpportunityExpired(document.data(), now)) continue;

    const expired = await db.runTransaction(async (transaction) => {
      const current = await transaction.get(document.ref);
      if (!current.exists) return false;

      const currentEvent = current.data();
      if (
        !['published', 'active'].includes(currentEvent.status)
        || !isOpportunityExpired(currentEvent, now)
      ) {
        return false;
      }

      transaction.update(document.ref, {
        status: 'expired',
        expiredAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      return true;
    });

    if (expired) expiredCount += 1;
  }

  return expiredCount;
}

export function startOrganizationEventExpirationScheduler({
  intervalMs = 60 * 1000,
  onError = (error) => console.error('Organization event expiration failed:', error),
} = {}) {
  let running = false;
  const expire = async () => {
    if (running) return;
    running = true;
    try {
      await expireDueOrganizationEvents();
    } catch (error) {
      onError(error);
    } finally {
      running = false;
    }
  };

  void expire();
  const timer = setInterval(expire, intervalMs);
  timer.unref?.();
  return timer;
}
