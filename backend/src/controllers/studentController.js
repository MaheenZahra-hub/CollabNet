/**
 * @file studentController.js
 * @description Controller handling student document queries and profile updates.
 * Direct Firestore operations are secured against the verified token payload.
 */

const admin = require('../config/firebaseAdmin');
const db = admin.firestore();

/**
 * GET /api/students/:id
 * Fetches a student's document from the 'students' Firestore collection.
 */
const getStudentProfile = async (req, res) => {
  try {
    const { id } = req.params;

    // Security Guard: Prevent IDOR (Insecure Direct Object Reference)
    // Ensures a logged-in student can only request their own profile data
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

module.exports = {
  getStudentProfile,
};