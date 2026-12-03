/**
 * @file notificationService.js
 * @description Shared notification service for student-side events and category preferences.
 */

import admin from 'firebase-admin';
import { db } from '../config/firebaseAdmin.js';
import { logger } from '../utils/logger.js';

const NOTIFICATIONS_COLLECTION = 'notifications';
const SETTINGS_COLLECTION = 'user_settings';

export const NOTIFICATION_TYPES = Object.freeze({
  TEAM_INVITE: 'team_invite',
  INVITE_RESPONSE: 'invite_response',
  TASK_ASSIGNED: 'task_assigned',
  PROJECT_UPDATE: 'project_update',
  ROADMAP_REMINDER: 'roadmap_reminder',
  OPPORTUNITY_DEADLINE: 'opportunity_deadline',
  ACCOUNT_UPDATE: 'account_update',
});

export const DEFAULT_PREFERENCE_CATEGORIES = Object.freeze({
  teamInvites: true,
  projectUpdates: true,
  roadmapReminders: true,
  opportunityDeadlines: true,
  accountUpdates: true,
});

const TYPE_TO_CATEGORY = Object.freeze({
  team_invite: 'teamInvites',
  invitation: 'teamInvites',
  invite_response: 'teamInvites',
  invitation_accepted: 'teamInvites',
  task_assigned: 'projectUpdates',
  project_update: 'projectUpdates',
  roadmap_reminder: 'roadmapReminders',
  opportunity_deadline: 'opportunityDeadlines',
  opportunity_match: 'opportunityDeadlines',
  account_update: 'accountUpdates',
});

/**
 * Ensures links stay inside the app on a valid relative path starting with '/'.
 * Rejects external URLs, protocol-relative '//', or 'javascript:' schemes.
 */
export function sanitizeNotificationLink(link) {
  if (typeof link !== 'string') return '/student/notifications';
  const trimmed = link.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return '/student/notifications';
  }
  return trimmed;
}

export function normalizeCategoryPreferences(raw = {}) {
  const source =
    raw && typeof raw.notificationPreferences === 'object' && raw.notificationPreferences !== null
      ? raw.notificationPreferences
      : raw || {};

  return {
    teamInvites:
      source.teamInvites !== undefined
        ? Boolean(source.teamInvites)
        : source.matchAlerts !== undefined
          ? Boolean(source.matchAlerts)
          : true,
    projectUpdates:
      source.projectUpdates !== undefined ? Boolean(source.projectUpdates) : true,
    roadmapReminders:
      source.roadmapReminders !== undefined ? Boolean(source.roadmapReminders) : true,
    opportunityDeadlines:
      source.opportunityDeadlines !== undefined ? Boolean(source.opportunityDeadlines) : true,
    accountUpdates:
      source.accountUpdates !== undefined ? Boolean(source.accountUpdates) : true,
  };
}

export async function getPreferencesForStudent(uid) {
  if (!uid) return { ...DEFAULT_PREFERENCE_CATEGORIES };
  const snap = await db.collection(SETTINGS_COLLECTION).doc(uid).get();
  if (!snap.exists) return { ...DEFAULT_PREFERENCE_CATEGORIES };
  return normalizeCategoryPreferences(snap.data());
}

export async function updatePreferencesForStudent(uid, updates = {}) {
  if (!uid) {
    throw new Error('Student UID is required to update notification preferences.');
  }

  const current = await getPreferencesForStudent(uid);
  const nextPrefs = normalizeCategoryPreferences({ ...current, ...updates });

  await db
    .collection(SETTINGS_COLLECTION)
    .doc(uid)
    .set(
      {
        uid,
        notificationPreferences: nextPrefs,
        matchAlerts: nextPrefs.teamInvites,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

  return nextPrefs;
}

/**
 * Creates a student notification if valid, allowed by preferences, and not a duplicate.
 */
export async function createNotification({
  recipientUid,
  type,
  title,
  body,
  link = '/student/notifications',
  dedupeKey = null,
  metadata = {},
}) {
  if (!recipientUid || !type || !title || !body) {
    return null;
  }

  const category = TYPE_TO_CATEGORY[type];
  if (category) {
    const prefs = await getPreferencesForStudent(recipientUid);
    if (prefs[category] === false) {
      return { skipped: true, reason: 'category_disabled', category };
    }
  }

  if (dedupeKey) {
    const existing = await db
      .collection(NOTIFICATIONS_COLLECTION)
      .where('recipientUid', '==', recipientUid)
      .where('dedupeKey', '==', String(dedupeKey))
      .limit(1)
      .get();

    if (!existing.empty) {
      const docSnap = existing.docs[0];
      return { id: docSnap.id, ...docSnap.data(), deduplicated: true };
    }
  }

  const record = {
    recipientUid,
    type: String(type).trim(),
    title: String(title).trim(),
    body: String(body).trim(),
    link: sanitizeNotificationLink(link),
    dedupeKey: dedupeKey ? String(dedupeKey) : null,
    metadata: metadata && typeof metadata === 'object' ? metadata : {},
    isRead: false,
    readAt: null,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  };

  const docRef = await db.collection(NOTIFICATIONS_COLLECTION).add(record);
  return { id: docRef.id, ...record };
}

/**
 * Fault-tolerant wrapper: never lets notification failures break parent actions.
 */
export async function createNotificationSafe(payload) {
  try {
    return await createNotification(payload);
  } catch (err) {
    logger?.warn?.('Notification creation failed safely:', err?.message || err);
    return null;
  }
}

export async function getNotificationsForStudent(recipientUid, { filter = 'all', limit = 50 } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const snap = await db
    .collection(NOTIFICATIONS_COLLECTION)
    .where('recipientUid', '==', recipientUid)
    .get();

  const sorted = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => {
      const aMs = a.createdAt?.toMillis?.() ?? (a.createdAt?.seconds ? a.createdAt.seconds * 1000 : 0);
      const bMs = b.createdAt?.toMillis?.() ?? (b.createdAt?.seconds ? b.createdAt.seconds * 1000 : 0);
      return bMs - aMs;
    })
    .slice(0, safeLimit);

  if (filter === 'unread') return sorted.filter((item) => !item.isRead);
  if (filter === 'read') return sorted.filter((item) => Boolean(item.isRead));
  return sorted;
}

export async function getUnreadNotificationCount(recipientUid) {
  const snap = await db
    .collection(NOTIFICATIONS_COLLECTION)
    .where('recipientUid', '==', recipientUid)
    .where('isRead', '==', false)
    .get();

  return snap.size;
}

export async function markNotificationAsRead(recipientUid, notificationId) {
  const ref = db.collection(NOTIFICATIONS_COLLECTION).doc(notificationId);
  const snap = await ref.get();

  if (!snap.exists) {
    return { ok: false, code: 404, error: 'Notification not found.' };
  }

  const data = snap.data();
  if (data.recipientUid !== recipientUid) {
    return { ok: false, code: 403, error: 'Forbidden: You cannot modify another student\'s notification.' };
  }

  if (!data.isRead) {
    await ref.update({
      isRead: true,
      readAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }

  const updated = await ref.get();
  return { ok: true, code: 200, data: { id: updated.id, ...updated.data() } };
}

export async function markAllNotificationsAsRead(recipientUid) {
  const snap = await db
    .collection(NOTIFICATIONS_COLLECTION)
    .where('recipientUid', '==', recipientUid)
    .where('isRead', '==', false)
    .get();

  if (snap.empty) {
    return { updatedCount: 0 };
  }

  const batch = db.batch();
  const readAt = admin.firestore.FieldValue.serverTimestamp();
  snap.docs.forEach((docSnap) => {
    batch.update(docSnap.ref, { isRead: true, readAt });
  });
  await batch.commit();

  return { updatedCount: snap.size };
}