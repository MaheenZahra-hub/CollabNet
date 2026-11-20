import {
  collection,
  getDocs,
  doc,
  setDoc,
  deleteDoc,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase.js';

const EVENTS_COLLECTION = 'events';

/**
 * Fetches published opportunities/events from Firestore.
 */
export const getOpportunitiesFeed = async () => {
  try {
    const q = query(collection(db, EVENTS_COLLECTION), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch {
    const snap = await getDocs(collection(db, EVENTS_COLLECTION));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
};

/**
 * Fetches saved opportunity IDs for a student.
 */
export const getSavedOpportunityIds = async (uid) => {
  if (!uid) return [];
  const snap = await getDocs(collection(db, 'students', uid, 'savedOpportunities'));
  return snap.docs.map((d) => d.id);
};

/**
 * Toggles saving/bookmarking an opportunity for a student.
 */
export const toggleSaveOpportunity = async (uid, opportunity, currentlySaved) => {
  if (!uid || !opportunity?.id) return false;
  const ref = doc(db, 'students', uid, 'savedOpportunities', opportunity.id);

  if (currentlySaved) {
    await deleteDoc(ref);
    return false;
  }

  await setDoc(ref, {
    opportunityId: opportunity.id,
    title: opportunity.title || '',
    organization: opportunity.organization || opportunity.orgName || '',
    savedAt: serverTimestamp(),
  });
  return true;
};