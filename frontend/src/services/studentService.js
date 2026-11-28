/**
 * @file studentService.js
 * @description Client-side service methods for querying and updating student entities.
 */

import {
  doc,
  getDoc,
  setDoc,
  getDocs,
  deleteDoc,
  collection,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase.js';
import api from './api.js';
import {
  calculateStudentProfileCompletion,
  normalizeText,
  normalizeUrl,
} from '../utils/formValidation.js';

/**
 * Fetches the student document for the given Firebase UID via backend API.
 * @param {string} uid - Firebase Auth user UID.
 * @returns {Promise<{success: boolean, data: object}>}
 */
export const getStudentProfile = async (uid) => {
  const response = await api.get(`/students/${uid}`);
  return response.data;
};

/**
 * Reads the student document directly from Firestore (used for onboarding hydration & routing checks).
 * @param {string} uid
 * @returns {Promise<object|null>}
 */
export const getStudentFirestoreDoc = async (uid) => {
  if (!uid) return null;
  const snap = await getDoc(doc(db, 'students', uid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

/**
 * Creates or updates students/{user_uid} in Firestore with structured onboarding data.
 * Uses { merge: true } so existing account fields or AI-generated artifacts are never overwritten.
 * @param {string} uid - Authenticated Firebase user UID.
 * @param {object} formData - Validated onboarding form fields.
 * @param {object} [options] - { isComplete: boolean }
 */
export const saveStudentOnboarding = async (uid, formData, { isComplete = true } = {}) => {
  if (!uid) {
    throw new Error('Authenticated user ID is required to save profile.');
  }

  const cleanFullName = normalizeText(formData.fullName || '');
  const cleanUniversity = normalizeText(formData.university || '');
  const cleanDegree = normalizeText(formData.degree || '');
  const cleanSemester = normalizeText(formData.semester || '');
  const cleanSkills = Array.from(
    new Set(
      (formData.skills || [])
        .map((s) => normalizeText(String(s)))
        .filter((s) => s.length > 0 && s.length <= 40)
    )
  );
  const cleanInterests = Array.from(
    new Set((formData.interests || []).map((i) => normalizeText(String(i))).filter(Boolean))
  );

  const parsedGradYear = Number(formData.graduationYear);

  const basePayload = {
    uid,
    role: 'student',
    fullName: cleanFullName,
    name: cleanFullName, // Preserves backward compatibility with RegisterStudent schema
    photoUrl: normalizeUrl(formData.photoUrl),
    university: cleanUniversity,
    degree: cleanDegree,
    semester: cleanSemester,
    ...(Number.isInteger(parsedGradYear) && parsedGradYear > 2000
      ? { graduationYear: parsedGradYear }
      : {}),
    skills: cleanSkills,
    interests: cleanInterests,
    careerGoals: (formData.careerGoals || '').trim().slice(0, 600),
    experience: (formData.experience || '').trim().slice(0, 1500),
    projectsSummary: (formData.projectsSummary || '').trim().slice(0, 1200),
    certifications: (formData.certifications || '').trim().slice(0, 1000),
    availability: normalizeText(formData.availability || '').slice(0, 120),
    bio: (formData.bio || '').trim().slice(0, 250),
    links: {
      github: normalizeUrl(formData.githubUrl),
      linkedin: normalizeUrl(formData.linkedinUrl),
      portfolio: normalizeUrl(formData.portfolioUrl),
    },
    profileCompleted: Boolean(isComplete),
    updatedAt: serverTimestamp(),
  };

  const payload = {
    ...basePayload,
    profileCompletion: calculateStudentProfileCompletion(basePayload),
  };

  const studentRef = doc(db, 'students', uid);
  await setDoc(studentRef, payload, { merge: true });
  return payload;
};

/**
 * Updates students/{user_uid} in Firestore with complete Student Profile fields.
 * Uses { merge: true } so existing account fields and portfolio items remain untouched.
 * @param {string} uid - Authenticated Firebase user UID.
 * @param {object} formData - Validated StudentProfile form fields.
 */
export const updateStudentProfile = async (uid, formData) => {
  if (!uid) {
    throw new Error('Authenticated user ID is required to update profile.');
  }

  const sanitizeTags = (list) =>
    Array.from(
      new Set(
        (list || [])
          .map((item) => normalizeText(String(item)))
          .filter((item) => item.length > 0 && item.length <= 40)
      )
    );

  const cleanFullName = normalizeText(formData.fullName);
  const cleanUniversity = normalizeText(formData.university);
  const cleanDegree = normalizeText(formData.degree);
  const cleanSemester = normalizeText(formData.semester);

  const basePayload = {
    uid,
    role: 'student',
    fullName: cleanFullName,
    name: cleanFullName,
    photoUrl: normalizeUrl(formData.photoUrl),
    headline: normalizeText(formData.headline || '').slice(0, 120),
    bio: (formData.bio || '').trim().slice(0, 250),
    university: cleanUniversity,
    degree: cleanDegree,
    semester: cleanSemester,
    graduationYear: Number(formData.graduationYear),
    skills: sanitizeTags(formData.skills),
    tools: sanitizeTags(formData.tools),
    softSkills: sanitizeTags(formData.softSkills),
    interests: Array.isArray(formData.interests) ? formData.interests : [],
    careerGoals: (formData.careerGoals || '').trim().slice(0, 600),
    experience: (formData.experience || '').trim().slice(0, 1500),
    projectsSummary: (formData.projectsSummary || '').trim().slice(0, 1200),
    certifications: (formData.certifications || '').trim().slice(0, 1000),
    availability: normalizeText(formData.availability || '').slice(0, 120),
    links: {
      github: normalizeUrl(formData.githubUrl),
      linkedin: normalizeUrl(formData.linkedinUrl),
      portfolio: normalizeUrl(formData.portfolioUrl),
    },
    alternateEmail: (formData.alternateEmail || '').trim().toLowerCase(),
    phone: (formData.phone || '').trim(),
    profileCompleted: true,
    updatedAt: serverTimestamp(),
  };

  const payload = {
    ...basePayload,
    profileCompletion: calculateStudentProfileCompletion(basePayload),
  };

  const studentRef = doc(db, 'students', uid);
  await setDoc(studentRef, payload, { merge: true });
  return payload;
};

/**
 * Fetches custom portfolio showcase items from students/{uid}/portfolioItems.
 */
export const getStudentPortfolioItems = async (uid) => {
  if (!uid) return [];
  const snap = await getDocs(collection(db, 'students', uid, 'portfolioItems'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

/**
 * Saves a portfolio showcase item under students/{uid}/portfolioItems/{itemId}.
 */
export const addStudentPortfolioItem = async (uid, item) => {
  if (!uid) throw new Error('Authenticated user ID is required.');
  const itemId = item.id || `item_${Date.now()}`;
  const ref = doc(db, 'students', uid, 'portfolioItems', itemId);
  const payload = {
    ...item,
    id: itemId,
    createdAt: serverTimestamp(),
  };
  await setDoc(ref, payload);
  return { ...item, id: itemId };
};

/**
 * Deletes a portfolio showcase item from students/{uid}/portfolioItems/{itemId}.
 */
export const deleteStudentPortfolioItem = async (uid, itemId) => {
  if (!uid || !itemId) return;
  await deleteDoc(doc(db, 'students', uid, 'portfolioItems', itemId));
};