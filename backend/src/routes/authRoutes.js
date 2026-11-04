/**
 * @file authRoutes.js
 * @description Authentication routing.
 * ES Module syntax ("type": "module").
 */

import express from 'express';
import * as authController from '../controllers/authController.js';
import domainCheck from '../middleware/domainCheck.js';

const router = express.Router();

router.post('/register-student', domainCheck, authController.registerStudent);

export default router;