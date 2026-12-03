/**
 * @file notificationRoutes.js
 * @description Routes for student notifications and preferences.
 */

import { Router } from 'express';
import verifyToken from '../middleware/authMiddleware.js';
import { requireStudentRole } from '../middleware/requireRole.js';
import {
  emitStudentNotificationEvent,
  getMyNotificationPreferences,
  getMyUnreadCount,
  listMyNotifications,
  markAllMyNotificationsRead,
  markSingleNotificationRead,
  updateMyNotificationPreferences,
} from '../controllers/notificationController.js';

const router = Router();

router.use(verifyToken, requireStudentRole);

router.get('/', listMyNotifications);
router.get('/unread-count', getMyUnreadCount);
router.patch('/read-all', markAllMyNotificationsRead);
router.patch('/:id/read', markSingleNotificationRead);
router.get('/preferences', getMyNotificationPreferences);
router.patch('/preferences', updateMyNotificationPreferences);
router.post('/events', emitStudentNotificationEvent);

export default router;