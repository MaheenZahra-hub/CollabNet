/**
 * @file studentRoutes.js
 * @description Express routing definitions for student profile and collaboration operations.
 * ES Module compatible ("type": "module").
 */

import express from 'express';
import verifyToken from '../middleware/authMiddleware.js';
import * as studentController from '../controllers/studentController.js';
import * as matchController from '../controllers/matchController.js';
import * as roadmapController from '../controllers/roadmapController.js';

const router = express.Router();

// Profile Read Route
router.get('/:id', verifyToken, studentController.getStudentProfile);

// AI & Collaboration Routes (preserved from your original file)
router.post('/match', verifyToken, matchController.getMatches);
router.post('/roadmap', verifyToken, roadmapController.generateRoadmap);

export default router;