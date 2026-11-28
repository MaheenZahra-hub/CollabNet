/**
 * @file studentEcosystemService.js
 * @description Reusable Firestore data access services across the CollabNet student ecosystem
 * (Issue 1.2). Standalone module that preserves existing service files untouched.
 */

import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  addDoc,
  getDocs,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  writeBatch,
  arrayUnion,
  increment,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase.js';
import {
  COLLECTIONS,
  DOC_IDS,
  SCHEMA_VERSION,
  createStudentProfileModel,
  createRoadmapModel,
  createRoadmapProgressModel,
  createPortfolioModel,
  createPortfolioProjectModel,
  createSavedOpportunityModel,
  createCollabProjectModel,
  createProjectTaskModel,
  createTeamModel,
  createTeamMembershipModel,
  createInvitationModel,
  createNotificationModel,
  createUserSettingsModel,
} from '../models/studentModels.js';

/**
 * Ensures the caller is signed in and matches the target student UID
 * so records cannot be created or modified under another student's ID.
 */
export const assertAuthenticatedOwner = (targetUid) => {
  const currentUser = auth?.currentUser;
  if (!currentUser) {
    throw new Error('Authentication required.');
  }
  if (targetUid && currentUser.uid !== targetUid) {
    throw new Error('Forbidden: Cannot create or modify records for another student.');
  }
  return currentUser.uid;
};

// ============================================================================
// 1. ACCOUNT INITIALIZATION & STUDENT PROFILE (`students/{uid}`)
// ============================================================================

/**
 * Idempotently initializes 1-to-1 student records (`students/{uid}`, `portfolios/{uid}`,
 * `user_settings/{uid}`) without overwriting existing documents.
 */
export const initializeStudentEcosystem = async (uid, initialProfileData = {}) => {
  assertAuthenticatedOwner(uid);

  const studentRef = doc(db, COLLECTIONS.STUDENTS, uid);
  const portfolioRef = doc(db, COLLECTIONS.PORTFOLIOS, uid);
  const settingsRef = doc(db, COLLECTIONS.USER_SETTINGS, uid);

  const [studentSnap, portfolioSnap, settingsSnap] = await Promise.all([
    getDoc(studentRef),
    getDoc(portfolioRef),
    getDoc(settingsRef),
  ]);

  const batch = writeBatch(db);
  let hasWrites = false;

  if (!studentSnap.exists()) {
    batch.set(studentRef, createStudentProfileModel(uid, initialProfileData));
    hasWrites = true;
  }
  if (!portfolioSnap.exists()) {
    batch.set(portfolioRef, createPortfolioModel(uid, { slug: uid }));
    hasWrites = true;
  }
  if (!settingsSnap.exists()) {
    batch.set(settingsRef, createUserSettingsModel(uid));
    hasWrites = true;
  }

  if (hasWrites) {
    await batch.commit();
  }

  return {
    createdStudent: !studentSnap.exists(),
    createdPortfolio: !portfolioSnap.exists(),
    createdSettings: !settingsSnap.exists(),
  };
};

export const fetchStudentProfile = async (uid) => {
  if (!uid) return null;
  const snap = await getDoc(doc(db, COLLECTIONS.STUDENTS, uid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

// ============================================================================
// 2. ROADMAPS & ROADMAP PROGRESS (`career_roadmaps`, `roadmap_progress/{uid}_{roadmapId}`)
// ============================================================================

export const createCareerRoadmap = async (uid, roadmapData) => {
  assertAuthenticatedOwner(uid);
  const payload = createRoadmapModel(uid, { ...roadmapData, ownerStudentUid: uid });
  const docRef = await addDoc(collection(db, COLLECTIONS.CAREER_ROADMAPS), payload);
  return { id: docRef.id, ...payload };
};

export const fetchStudentRoadmaps = async (uid) => {
  if (!uid) return [];
  const q = query(
    collection(db, COLLECTIONS.CAREER_ROADMAPS),
    where('ownerStudentUid', '==', uid)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const saveRoadmapProgress = async (uid, roadmapId, progressData) => {
  assertAuthenticatedOwner(uid);
  const docId = DOC_IDS.roadmapProgress(uid, roadmapId);
  const payload = createRoadmapProgressModel(uid, roadmapId, progressData);
  await setDoc(doc(db, COLLECTIONS.ROADMAP_PROGRESS, docId), payload, { merge: true });
  return { id: docId, ...payload };
};

export const fetchStudentRoadmapProgress = async (uid) => {
  if (!uid) return [];
  const q = query(
    collection(db, COLLECTIONS.ROADMAP_PROGRESS),
    where('studentUid', '==', uid)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

// ============================================================================
// 3. PORTFOLIOS & PORTFOLIO PROJECTS (`portfolios/{uid}`, `portfolio_projects`)
// ============================================================================

export const fetchStudentPortfolio = async (uid) => {
  if (!uid) return null;
  const snap = await getDoc(doc(db, COLLECTIONS.PORTFOLIOS, uid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

export const saveStudentPortfolio = async (uid, data) => {
  assertAuthenticatedOwner(uid);
  const ref = doc(db, COLLECTIONS.PORTFOLIOS, uid);
  const existing = await getDoc(ref);
  if (existing.exists()) {
    const { studentUid: _ignored, createdAt: _ignoredCreated, ...safeUpdates } = data;
    await updateDoc(ref, {
      ...safeUpdates,
      schemaVersion: SCHEMA_VERSION,
      updatedAt: serverTimestamp(),
    });
    return { id: uid, ...existing.data(), ...safeUpdates };
  }
  const payload = createPortfolioModel(uid, data);
  await setDoc(ref, payload);
  return { id: uid, ...payload };
};

export const createPortfolioProject = async (uid, projectData) => {
  assertAuthenticatedOwner(uid);
  const payload = createPortfolioProjectModel(uid, projectData);
  const docRef = await addDoc(collection(db, COLLECTIONS.PORTFOLIO_PROJECTS), payload);
  return { id: docRef.id, ...payload };
};

export const fetchStudentPortfolioProjects = async (uid) => {
  if (!uid) return [];
  const q = query(
    collection(db, COLLECTIONS.PORTFOLIO_PROJECTS),
    where('studentUid', '==', uid)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

// ============================================================================
// 4. SAVED OPPORTUNITIES (`saved_opportunities/{uid}_{opportunityId}`)
// ============================================================================

export const saveOpportunityRecord = async (uid, opportunityId, meta = {}) => {
  assertAuthenticatedOwner(uid);
  const docId = DOC_IDS.savedOpportunity(uid, opportunityId);
  const payload = createSavedOpportunityModel(uid, opportunityId, meta);
  await setDoc(doc(db, COLLECTIONS.SAVED_OPPORTUNITIES, docId), payload, { merge: true });
  return { id: docId, ...payload };
};

export const fetchSavedOpportunityRecords = async (uid) => {
  if (!uid) return [];
  const q = query(
    collection(db, COLLECTIONS.SAVED_OPPORTUNITIES),
    where('studentUid', '==', uid)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const deleteSavedOpportunityRecord = async (uid, opportunityId) => {
  assertAuthenticatedOwner(uid);
  const docId = DOC_IDS.savedOpportunity(uid, opportunityId);
  await deleteDoc(doc(db, COLLECTIONS.SAVED_OPPORTUNITIES, docId));
};

// ============================================================================
// 5. COLLABORATION PROJECTS & TASKS (`studentProjects`, `project_tasks`)
// ============================================================================

export const createCollaborationProjectRecord = async (ownerUid, projectData) => {
  assertAuthenticatedOwner(ownerUid);
  const payload = createCollabProjectModel(ownerUid, projectData);
  const docRef = await addDoc(collection(db, COLLECTIONS.STUDENT_PROJECTS), payload);
  return { id: docRef.id, ...payload };
};

export const createProjectTaskRecord = async (projectId, creatorUid, taskData) => {
  assertAuthenticatedOwner(creatorUid);
  const payload = createProjectTaskModel(projectId, creatorUid, taskData);
  const docRef = await addDoc(collection(db, COLLECTIONS.PROJECT_TASKS), payload);
  return { id: docRef.id, ...payload };
};

export const fetchProjectTaskRecords = async (projectId) => {
  if (!projectId) return [];
  const q = query(
    collection(db, COLLECTIONS.PROJECT_TASKS),
    where('projectId', '==', projectId)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

// ============================================================================
// 6. TEAMS, MEMBERSHIPS & INVITATIONS (`studentTeams`, `team_memberships`, `teamInvites`)
// ============================================================================

export const createTeamRecordWithLead = async (leadUid, teamData) => {
  assertAuthenticatedOwner(leadUid);
  const batch = writeBatch(db);

  const teamRef = doc(collection(db, COLLECTIONS.STUDENT_TEAMS));
  const teamPayload = createTeamModel(leadUid, teamData);
  const membershipRef = doc(
    db,
    COLLECTIONS.TEAM_MEMBERSHIPS,
    DOC_IDS.teamMembership(teamRef.id, leadUid)
  );
  const membershipPayload = createTeamMembershipModel(teamRef.id, leadUid, {
    role: 'lead',
    title: 'Team Lead',
  });

  batch.set(teamRef, teamPayload);
  batch.set(membershipRef, membershipPayload);

  await batch.commit();
  return { id: teamRef.id, ...teamPayload };
};

export const fetchStudentTeamMembershipRecords = async (uid) => {
  if (!uid) return [];
  const q = query(
    collection(db, COLLECTIONS.TEAM_MEMBERSHIPS),
    where('studentUid', '==', uid),
    where('status', '==', 'active')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const sendInvitationWithNotification = async (senderUid, recipientUid, inviteData) => {
  assertAuthenticatedOwner(senderUid);
  const payload = createInvitationModel(senderUid, recipientUid, inviteData);

  const batch = writeBatch(db);
  const inviteRef = doc(collection(db, COLLECTIONS.TEAM_INVITES));
  const notifRef = doc(collection(db, COLLECTIONS.NOTIFICATIONS));

  batch.set(inviteRef, payload);
  batch.set(
    notifRef,
    createNotificationModel(recipientUid, {
      actorUid: senderUid,
      type: 'invitation',
      title: 'New Collaboration Invitation',
      body: `${payload.fromName} invited you to join ${payload.teamName} as ${payload.role}.`,
      link: '/my-teams',
    })
  );

  await batch.commit();
  return { id: inviteRef.id, ...payload };
};

export const acceptTeamInvitationRecord = async (recipientUid, invitationId) => {
  assertAuthenticatedOwner(recipientUid);
  const inviteRef = doc(db, COLLECTIONS.TEAM_INVITES, invitationId);
  const inviteSnap = await getDoc(inviteRef);
  if (!inviteSnap.exists()) throw new Error('Invitation not found.');

  const invite = inviteSnap.data();
  if (invite.toUid !== recipientUid && invite.recipientUid !== recipientUid) {
    throw new Error('Forbidden: Only the recipient can accept this invitation.');
  }

  const batch = writeBatch(db);
  batch.update(inviteRef, {
    status: 'accepted',
    respondedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (invite.targetId) {
    const membershipRef = doc(
      db,
      COLLECTIONS.TEAM_MEMBERSHIPS,
      DOC_IDS.teamMembership(invite.targetId, recipientUid)
    );
    batch.set(
      membershipRef,
      createTeamMembershipModel(invite.targetId, recipientUid, {
        role: 'member',
        title: invite.role || 'Contributor',
      }),
      { merge: true }
    );
    batch.update(doc(db, COLLECTIONS.STUDENT_TEAMS, invite.targetId), {
      memberIds: arrayUnion(recipientUid),
      memberCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();
};

// ============================================================================
// 7. NOTIFICATIONS & USER SETTINGS (`notifications`, `user_settings/{uid}`)
// ============================================================================

export const fetchStudentNotifications = async (uid) => {
  if (!uid) return [];
  const q = query(
    collection(db, COLLECTIONS.NOTIFICATIONS),
    where('recipientUid', '==', uid),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const markStudentNotificationRead = async (uid, notificationId) => {
  assertAuthenticatedOwner(uid);
  await updateDoc(doc(db, COLLECTIONS.NOTIFICATIONS, notificationId), { isRead: true });
};

export const fetchUserSettings = async (uid) => {
  assertAuthenticatedOwner(uid);
  const ref = doc(db, COLLECTIONS.USER_SETTINGS, uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return { id: snap.id, ...snap.data() };
  const defaults = createUserSettingsModel(uid);
  await setDoc(ref, defaults);
  return { id: uid, ...defaults };
};

export const saveUserSettings = async (uid, updates) => {
  assertAuthenticatedOwner(uid);
  const { uid: _ignored, ...safeUpdates } = updates;
  await setDoc(
    doc(db, COLLECTIONS.USER_SETTINGS, uid),
    { uid, ...safeUpdates, schemaVersion: SCHEMA_VERSION, updatedAt: serverTimestamp() },
    { merge: true }
  );
};