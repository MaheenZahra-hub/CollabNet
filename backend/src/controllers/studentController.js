/**
 * @file studentController.js
 * @description Controller handling student document queries, privacy-enforced discovery,
 * and profile visibility preferences.
 * ES Module compatible ("type": "module").
 */

import admin from 'firebase-admin';
import { db } from '../config/firebaseAdmin.js';
import {
  VISIBILITY_LEVELS,
  canAccessStudentProfile,
  normalizePrivacySettings,
  sanitizeStudentProfileForViewer,
} from '../utils/profilePrivacy.js';

/**
 * GET /api/students/:id
 * Fetches the authenticated owner's full student profile document.
 */
export const getStudentProfile = async (req, res) => {
  try {
    const { id } = req.params;

    if (!req.user || req.user.uid !== id) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: You are not authorized to view this private profile document.',
      });
    }

    const docRef = db.collection('students').doc(id);
    const docSnapshot = await docRef.get();

    if (!docSnapshot.exists) {
      return res.status(404).json({
        success: false,
        error: 'Student profile not found in database.',
      });
    }

    const data = docSnapshot.data();
    return res.status(200).json({
      success: true,
      data: {
        ...data,
        uid: docSnapshot.id,
        privacy: normalizePrivacySettings(data.privacy),
      },
    });
  } catch (error) {
    console.error('Error fetching student profile:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error while retrieving student data.',
    });
  }
};

/**
 * GET /api/students/:id/public
 * Fetches a student profile filtered by the owner's privacy settings and the requester's role.
 */
export const getPublicStudentProfile = async (req, res) => {
  try {
    const { id } = req.params;

    if (!req.user?.uid) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Authentication required.',
      });
    }

    const docSnapshot = await db.collection('students').doc(id).get();

    if (!docSnapshot.exists) {
      return res.status(404).json({
        success: false,
        error: 'Student profile not found.',
      });
    }

    const studentData = { id: docSnapshot.id, uid: docSnapshot.id, ...docSnapshot.data() };

    if (!canAccessStudentProfile(studentData, req.user)) {
      return res.status(403).json({
        success: false,
        error: 'This student profile is private or restricted to verified university peers.',
      });
    }

    const sanitized = sanitizeStudentProfileForViewer(studentData, req.user);

    return res.status(200).json({
      success: true,
      data: sanitized,
    });
  } catch (error) {
    console.error('Error fetching public student profile:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error while retrieving public profile.',
    });
  }
};

/**
 * GET /api/students/discover
 * Returns discoverable student profiles sanitized according to each student's privacy settings.
 */
export const discoverStudents = async (req, res) => {
  try {
    if (!req.user?.uid) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Authentication required.',
      });
    }

    const snapshot = await db.collection('students').get();
    const peers = [];

    snapshot.forEach((docSnap) => {
      if (docSnap.id === req.user.uid) return;

      const raw = { id: docSnap.id, uid: docSnap.id, ...docSnap.data() };
      const privacy = normalizePrivacySettings(raw.privacy);

      if (privacy.profileVisibility === 'private' || !privacy.discoverable) {
        return;
      }

      if (!canAccessStudentProfile(raw, req.user)) {
        return;
      }

      const sanitized = sanitizeStudentProfileForViewer(raw, req.user);
      if (sanitized) {
        peers.push(sanitized);
      }
    });

    return res.status(200).json({
      success: true,
      data: peers,
    });
  } catch (error) {
    console.error('Error discovering students:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error while loading discoverable students.',
    });
  }
};

/**
 * GET /api/students/:id/privacy
 * Fetches the authenticated owner's privacy and notification preferences.
 */
export const getStudentPrivacySettings = async (req, res) => {
  try {
    const { id } = req.params;

    if (!req.user || req.user.uid !== id) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: You can only view your own privacy settings.',
      });
    }

    const [studentSnap, settingsSnap] = await Promise.all([
      db.collection('students').doc(id).get(),
      db.collection('user_settings').doc(id).get(),
    ]);

    const studentPrivacy = studentSnap.exists ? studentSnap.data()?.privacy : {};
    const settingsData = settingsSnap.exists ? settingsSnap.data() : {};

    const privacy = normalizePrivacySettings({
      ...settingsData,
      ...studentPrivacy,
    });

    return res.status(200).json({
      success: true,
      data: {
        privacy,
        notifications: {
          emailNotifications:
            settingsData?.emailNotifications !== undefined
              ? Boolean(settingsData.emailNotifications)
              : true,
          matchAlerts:
            settingsData?.matchAlerts !== undefined
              ? Boolean(settingsData.matchAlerts)
              : true,
        },
      },
    });
  } catch (error) {
    console.error('Error fetching student privacy settings:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error while retrieving privacy settings.',
    });
  }
};

/**
 * PATCH /api/students/:id/privacy
 * Validates and persists profile visibility and privacy preferences for the authenticated owner.
 */
export const updateStudentPrivacySettings = async (req, res) => {
  try {
    const { id } = req.params;

    if (!req.user || req.user.uid !== id) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: You can only modify your own privacy settings.',
      });
    }

    const body = req.body ?? {};
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid privacy preferences payload.',
      });
    }

    if (
      body.profileVisibility !== undefined &&
      !VISIBILITY_LEVELS.includes(body.profileVisibility)
    ) {
      return res.status(400).json({
        success: false,
        error: `profileVisibility must be one of: ${VISIBILITY_LEVELS.join(', ')}.`,
      });
    }

    const studentRef = db.collection('students').doc(id);
    const settingsRef = db.collection('user_settings').doc(id);

    const [studentSnap, settingsSnap] = await Promise.all([
      studentRef.get(),
      settingsRef.get(),
    ]);

    const existingPrivacy = normalizePrivacySettings({
      ...(settingsSnap.exists ? settingsSnap.data() : {}),
      ...(studentSnap.exists ? studentSnap.data()?.privacy : {}),
    });

    const nextPrivacy = normalizePrivacySettings(body, existingPrivacy);
    const serverNow = admin.firestore.FieldValue.serverTimestamp();

    const emailNotifications =
      body.emailNotifications !== undefined
        ? Boolean(body.emailNotifications)
        : settingsSnap.exists && settingsSnap.data()?.emailNotifications !== undefined
          ? Boolean(settingsSnap.data().emailNotifications)
          : true;

    const matchAlerts =
      body.matchAlerts !== undefined
        ? Boolean(body.matchAlerts)
        : settingsSnap.exists && settingsSnap.data()?.matchAlerts !== undefined
          ? Boolean(settingsSnap.data().matchAlerts)
          : true;

    const batch = db.batch();

    batch.set(
      studentRef,
      {
        uid: id,
        privacy: nextPrivacy,
        updatedAt: serverNow,
      },
      { merge: true }
    );

    batch.set(
      settingsRef,
      {
        uid: id,
        ...nextPrivacy,
        openToCollaborate: nextPrivacy.discoverable,
        showEmailOnPortfolio: nextPrivacy.showContactInfo,
        emailNotifications,
        matchAlerts,
        updatedAt: serverNow,
      },
      { merge: true }
    );

    await batch.commit();

    return res.status(200).json({
      success: true,
      data: {
        privacy: nextPrivacy,
        notifications: {
          emailNotifications,
          matchAlerts,
        },
      },
    });
  } catch (error) {
    console.error('Error updating student privacy settings:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error while saving privacy preferences.',
    });
  }
};