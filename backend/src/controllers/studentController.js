/**
 * @file studentController.js
 * @description Controller handling student document queries and profile updates.
 * ES Module compatible ("type": "module").
 */

import { db } from '../config/firebaseAdmin.js';

/**
 * GET /api/students/:id
 * Fetches a student's document from the 'students' Firestore collection.
 */
export const getStudentProfile = async (req, res) => {
  try {
    const { id } = req.params;

    // Security Guard: Prevent IDOR (logged-in user can only read their own profile)
    if (!req.user || req.user.uid !== id) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: You are not authorized to view this profile document.',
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

    return res.status(200).json({
      success: true,
      data: docSnapshot.data(),
    });
  } catch (error) {
    console.error('Error fetching student profile:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error while retrieving student data.',
    });
  }
};
