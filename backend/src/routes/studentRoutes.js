/**
 * @file studentRoutes.js
 * @description Express routing definitions for student profile and collaboration operations.
 */

const express = require('express');
const router = express.Router();

const verifyToken = require('../middleware/authMiddleware');
const studentController = require('../controllers/studentController');
const matchController = require('../controllers/matchController');
const roadmapController = require('../controllers/roadmapController');

// Profile Read Route
router.get('/:id', verifyToken, studentController.getStudentProfile);

// AI & Collaboration Routes
router.post('/match', verifyToken, matchController.getMatches);
router.post('/roadmap', verifyToken, roadmapController.generateRoadmap);

module.exports = router;