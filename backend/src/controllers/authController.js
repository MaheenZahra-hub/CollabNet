/**
 * @file authController.js
 * @description Registers new students dynamically in Firebase Auth and Firestore.
 * ES Module syntax ("type": "module").
 */

import { auth, db } from '../config/firebaseAdmin.js';

const MIN_PASSWORD_LENGTH = 8;

export const registerStudent = async (req, res) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().replace(/\s+/g, ' ') : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = req.body?.password;
    const university = typeof req.body?.university === 'string'
      ? req.body.university.trim().replace(/\s+/g, ' ')
      : '';
    const errors = [];
    const validPersonName = /^[\p{L}\p{M}]+(?:[ .'\u2019\u02BC\-\u2010\u2011][\p{L}\p{M}]+)*\.?$/u.test(name);

    if (!name) errors.push('Name is required.');
    else if (name.length < 2 || name.length > 100 || !validPersonName) {
      errors.push('Enter a valid name using letters, spaces, apostrophes, periods, or hyphens (2-100 characters).');
    }

    if (!email) errors.push('Email is required.');
    else if (email.length > 254) errors.push('Email must be 254 characters or fewer.');

    if (typeof password !== 'string' || !password.trim()) {
      errors.push('Password is required.');
    } else if (password.length < MIN_PASSWORD_LENGTH || password.length > 4096) {
      errors.push(`Password must be between ${MIN_PASSWORD_LENGTH} and 4096 characters.`);
    }

    if (!university) errors.push('University is required.');
    else if (university.length < 2 || university.length > 120) {
      errors.push('University must be between 2 and 120 characters.');
    }

    if (errors.length) {
      return res.status(400).json({
        success: false,
        message: errors.join(' '),
        validationErrors: errors,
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

    if (error.code === 'auth/invalid-password') {
      return res.status(400).json({
        success: false,
        message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || 'Internal server error.',
    });
  }
};