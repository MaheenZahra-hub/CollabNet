/**
 * @file savedOpportunityService.js
 * @description Firestore persistence for saved opportunities and application status tracking.
 */

import { db } from '../config/firebaseAdmin.js';
import {
  TRACKING_STATUSES,
  isValidTrackingStatus,
  buildTrackedDocId,
  buildOpportunitySnapshot,
} from '../models/savedOpportunityModel.js';

const COLLECTION_NAME = 'savedOpportunities';

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export async function listStudentTrackedOpportunities(studentUid, statusFilter) {
  if (!studentUid) {
    throw createHttpError('Student identity is required.', 401);
  }

  let query = db
    .collection(COLLECTION_NAME)
    .where('studentUid', '==', studentUid);

  if (statusFilter && statusFilter !== 'All') {
    if (!isValidTrackingStatus(statusFilter)) {
      throw createHttpError(
        `Invalid status filter. Allowed values: All, ${TRACKING_STATUSES.join(', ')}`,
        400
      );
    }
    query = query.where('status', '==', statusFilter);
  }

  const snapshot = await query.get();
  const items = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));

  items.sort((a, b) =>
    String(b.updatedAt || b.savedAt || '').localeCompare(
      String(a.updatedAt || a.savedAt || '')
    )
  );

  return items;
}

export async function saveStudentOpportunity(
  studentUid,
  opportunityId,
  opportunitySnapshot = {}
) {
  if (!studentUid) {
    throw createHttpError('Student identity is required.', 401);
  }

  const cleanOpportunityId = String(opportunityId || '').trim();
  if (!cleanOpportunityId) {
    throw createHttpError('opportunityId is required.', 400);
  }

  const docRef = db
    .collection(COLLECTION_NAME)
    .doc(buildTrackedDocId(studentUid, cleanOpportunityId));
  const now = new Date().toISOString();

  return db.runTransaction(async (tx) => {
    const existing = await tx.get(docRef);
    if (existing.exists) {
      throw createHttpError('This opportunity is already saved.', 409);
    }

    const record = {
      studentUid,
      opportunityId: cleanOpportunityId,
      status: 'Saved',
      savedAt: now,
      appliedAt: null,
      updatedAt: now,
      notes: '',
      opportunitySnapshot: buildOpportunitySnapshot(opportunitySnapshot),
    };

    tx.set(docRef, record);
    return { id: docRef.id, ...record };
  });
}

export async function updateStudentApplicationStatus(
  studentUid,
  opportunityId,
  status,
  notes
) {
  if (!studentUid) {
    throw createHttpError('Student identity is required.', 401);
  }

  const cleanOpportunityId = String(opportunityId || '').trim();
  if (!cleanOpportunityId) {
    throw createHttpError('opportunityId is required.', 400);
  }

  if (!isValidTrackingStatus(status)) {
    throw createHttpError(
      `Invalid application status. Allowed values: ${TRACKING_STATUSES.join(', ')}`,
      400
    );
  }

  const docRef = db
    .collection(COLLECTION_NAME)
    .doc(buildTrackedDocId(studentUid, cleanOpportunityId));
  const snap = await docRef.get();

  if (!snap.exists || snap.data()?.studentUid !== studentUid) {
    throw createHttpError('Tracked opportunity not found.', 404);
  }

  const current = snap.data();
  const now = new Date().toISOString();
  const appliedAt =
    status === 'Applied' && !current.appliedAt ? now : current.appliedAt || null;

  const updates = {
    status,
    appliedAt,
    updatedAt: now,
  };

  if (typeof notes === 'string') {
    updates.notes = notes.trim();
  }

  await docRef.update(updates);
  return { id: docRef.id, ...current, ...updates };
}

export async function unsaveStudentOpportunity(studentUid, opportunityId) {
  if (!studentUid) {
    throw createHttpError('Student identity is required.', 401);
  }

  const cleanOpportunityId = String(opportunityId || '').trim();
  if (!cleanOpportunityId) {
    throw createHttpError('opportunityId is required.', 400);
  }

  const docRef = db
    .collection(COLLECTION_NAME)
    .doc(buildTrackedDocId(studentUid, cleanOpportunityId));
  const snap = await docRef.get();

  if (!snap.exists || snap.data()?.studentUid !== studentUid) {
    throw createHttpError('Tracked opportunity not found.', 404);
  }

  await docRef.delete();
  return { deleted: true, opportunityId: cleanOpportunityId };
}