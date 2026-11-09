/**
 * @file orgRoutes.js
 * @description Routes for organization profile management.
 */

import express from 'express';
import verifyToken from '../middleware/authMiddleware.js';
import { requireAdminRole, requireOrganizationRole, requireStudentRole } from '../middleware/requireRole.js';
import * as orgController from '../controllers/orgController.js';

const router = express.Router();

router.post('/applications', verifyToken, orgController.submitOrganizationApplication);
router.get('/applications/me', verifyToken, orgController.getMyOrganizationApplication);
router.get('/applications', verifyToken, requireAdminRole, orgController.listOrganizationApplications);
router.post('/applications/:uid/approve', verifyToken, requireAdminRole, orgController.approveOrganizationApplication);
router.get('/admin/users', verifyToken, requireAdminRole, orgController.listRegisteredUsers);
router.get('/directory', verifyToken, requireStudentRole, orgController.listOrganizationDirectory);
router.get('/profile', verifyToken, requireOrganizationRole, orgController.getOrganizationProfile);
router.post('/profile', verifyToken, orgController.createOrUpdateOrganizationProfile);

export default router;
