/**
 * @file authController.js
 * @description Registers new students dynamically in Firebase Auth and Firestore.
 * ES Module syntax ("type": "module").
 */

import { auth, db } from '../config/firebaseAdmin.js';

export const registerStudent = async (req, res) => {
  try {
    const { name, email, password, university } = req.body;

    // Validate incoming payload
    if (!name || !email || !password || !university) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, password, and university are all required.',
      });
    }

    // 1. Create student in Firebase Auth using form inputs
    const userRecord = await auth.createUser({
      email,
      password,
      displayName: name,
    });

    // 2. Set role claim
    await auth.setCustomUserClaims(userRecord.uid, { role: 'student' });

    // 3. Create document in Firestore collection 'students' with document ID = userRecord.uid
    await db.collection('students').doc(userRecord.uid).set({
      fullName: name,
      email: email,
      university: university,
      degree: '', 
      gradYear: '',
      bio: '',
      skills: [],
      createdAt: new Date().toISOString(),
    });

    return res.status(201).json({
      success: true,
      message: 'Student account created successfully.',
      uid: userRecord.uid,
    });
  } catch (error) {
    console.error('Error during student registration:', error);

    if (error.code === 'auth/email-already-exists') {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || 'Internal server error.',
    });
  }
};