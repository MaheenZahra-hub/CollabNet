import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase.js';

const PROJECTS_COLLECTION = 'studentProjects';
const TEAMS_COLLECTION = 'studentTeams';
const INVITES_COLLECTION = 'teamInvites';

/**
 * Fetches projects owned by or joined by the authenticated student.
 */
export const getStudentProjects = async (uid) => {
  if (!uid) return [];
  const q = query(collection(db, PROJECTS_COLLECTION), where('ownerId', '==', uid));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

/**
 * Creates a new student project post in Firestore.
 */
export const createStudentProject = async (uid, projectData) => {
  if (!uid) throw new Error('User must be signed in to create a project.');

  const payload = {
    ownerId: uid,
    ownerName: projectData.ownerName || 'Student',
    title: (projectData.title || '').trim(),
    description: (projectData.description || '').trim(),
    domain: projectData.domain || 'Software Development',
    status: projectData.status || 'Recruiting',
    skillsNeeded: Array.isArray(projectData.skillsNeeded) ? projectData.skillsNeeded : [],
    openRoles: Number(projectData.openRoles) || 1,
    members: [uid],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, PROJECTS_COLLECTION), payload);
  return { id: docRef.id, ...payload, createdAt: new Date().toISOString() };
};

/**
 * Updates status or details of an existing project.
 */
export const updateStudentProject = async (projectId, updates) => {
  const ref = doc(db, PROJECTS_COLLECTION, projectId);
  await updateDoc(ref, { ...updates, updatedAt: serverTimestamp() });
};

/**
 * Deletes a student project post.
 */
export const deleteStudentProject = async (projectId) => {
  await deleteDoc(doc(db, PROJECTS_COLLECTION, projectId));
};

/**
 * Fetches teams where the student is a member.
 */
export const getStudentTeams = async (uid) => {
  if (!uid) return [];
  const q = query(collection(db, TEAMS_COLLECTION), where('memberIds', 'array-contains', uid));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

/**
 * Fetches incoming and outgoing team invitations for a student.
 */
export const getTeamInvites = async (uid) => {
  if (!uid) return { incoming: [], outgoing: [] };

  const [incomingSnap, outgoingSnap] = await Promise.all([
    getDocs(query(collection(db, INVITES_COLLECTION), where('toUid', '==', uid))),
    getDocs(query(collection(db, INVITES_COLLECTION), where('fromUid', '==', uid))),
  ]);

  return {
    incoming: incomingSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    outgoing: outgoingSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
  };
};

/**
 * Sends a team collaboration invite to another student.
 */
export const sendTeamInvite = async (inviteData) => {
  const payload = {
    fromUid: inviteData.fromUid,
    fromName: inviteData.fromName || 'Student',
    toUid: inviteData.toUid || '',
    toEmail: (inviteData.toEmail || '').trim(),
    toName: (inviteData.toName || inviteData.toEmail || 'Collaborator').trim(),
    teamName: (inviteData.teamName || 'Project Team').trim(),
    role: (inviteData.role || 'Contributor').trim(),
    message: (inviteData.message || '').trim(),
    status: 'pending',
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, INVITES_COLLECTION), payload);
  return { id: docRef.id, ...payload };
};

/**
 * Responds to an incoming team invite ('accepted' | 'declined').
 */
export const respondToTeamInvite = async (inviteId, status) => {
  const ref = doc(db, INVITES_COLLECTION, inviteId);
  await updateDoc(ref, { status, respondedAt: serverTimestamp() });
};

/**
 * Saves or updates a Team Charter agreement.
 */
export const saveTeamCharter = async (teamId, charterData) => {
  const ref = doc(db, TEAMS_COLLECTION, teamId);
  await updateDoc(ref, {
    charter: charterData,
    updatedAt: serverTimestamp(),
  });
};