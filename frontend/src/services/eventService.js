import {
  collection,
  getDocs,
  doc,
  setDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase.js';
import api from './api';

/**
 * Fetches published opportunities/events through the server-side availability check.
 */
export const getOpportunitiesFeed = async () => {
  const response = await api.get('/organizations/events/discovery');
  return Array.isArray(response.data?.data) ? response.data.data : [];
};

export const getOpportunityApplicationUrl = async (opportunityId) => {
  const response = await api.get(`/organizations/events/${opportunityId}/application`);
  return response.data?.data?.applicationUrl;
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