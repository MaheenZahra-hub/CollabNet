
/**
 * @file orgRoutes.js
 * @description Routes for organization profile management.
 */

import express from 'express';
import { rateLimit } from 'express-rate-limit';
import verifyToken from '../middleware/authMiddleware.js';
import { requireAdminRole, requireApprovedOrganizationRole, requireStudentRole } from '../middleware/requireRole.js';
import * as orgController from '../controllers/orgController.js';

const router = express.Router();

const registrationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many registration attempts. Please try again after 15 minutes.',
  },
});

router.post('/applications', verifyToken, orgController.submitOrganizationApplication);
router.get('/applications/me', verifyToken, orgController.getMyOrganizationApplication);
router.get('/applications', verifyToken, requireAdminRole, orgController.listOrganizationApplications);
router.post('/applications/:uid/approve', verifyToken, requireAdminRole, orgController.approveOrganizationApplication);
router.get('/admin/users', verifyToken, requireAdminRole, orgController.listRegisteredUsers);
router.get('/directory', verifyToken, requireStudentRole, orgController.listOrganizationDirectory);
router.get('/profile', verifyToken, requireApprovedOrganizationRole, orgController.getOrganizationProfile);
router.post('/register', registrationLimiter, orgController.registerOrganizationAccount);
router.post('/profile', verifyToken, requireApprovedOrganizationRole, orgController.createOrUpdateOrganizationProfile);
router.get('/events/discovery', verifyToken, requireStudentRole, orgController.listPublishedOrganizationEvents);
router.get('/events/:id/application', verifyToken, requireStudentRole, orgController.getOpportunityApplication);
router.get('/events', verifyToken, requireApprovedOrganizationRole, orgController.listOrganizationEvents);
router.post('/events', verifyToken, requireApprovedOrganizationRole, orgController.createOrganizationEvent);
router.put('/events/:id', verifyToken, requireApprovedOrganizationRole, orgController.updateOrganizationEvent);
router.delete('/events/:id', verifyToken, requireApprovedOrganizationRole, orgController.deleteOrganizationEvent);

export default router;
