import express from 'express';
import verifyToken from '../middleware/authMiddleware.js';
import { requireAdminRole } from '../middleware/requireRole.js';
import * as adminController from '../controllers/adminController.js';

const router = express.Router();

router.use(verifyToken, requireAdminRole);

router.get('/overview', adminController.getDashboardOverview);
router.get('/organizations', adminController.listOrganizations);
router.get('/organizations/:uid', adminController.getOrganizationDetails);
router.post('/organizations/:uid/status', adminController.updateOrganizationStatus);
router.get('/users', adminController.listUsers);
router.get('/users/:uid', adminController.getUserDetails);
router.post('/users/:uid/account', adminController.updateUserAccount);
router.post('/users/:uid/role', adminController.changeUserRole);
router.get('/audit', adminController.listAuditLogs);

export default router;
