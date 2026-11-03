
/**
 * @file authRoutes.js
 * @description Authentication routing.
 * ES Module syntax ("type": "module").
 */

import express from 'express';
import { registerStudent } from '../controllers/authController.js';

const router = express.Router();

router.post('/register-student', domainCheck, authController.registerStudent);

export default router;