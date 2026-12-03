/**
 * @file savedOpportunityRoutes.js
 * @description Protected student routes for /api/saved-opportunities.
 */

import { Router } from 'express';
import verifyToken from '../middleware/authMiddleware.js';
import { requireStudentRole } from '../middleware/requireRole.js';
import {
  getTrackedOpportunitiesHandler,
  saveOpportunityHandler,
  updateApplicationStatusHandler,
  unsaveOpportunityHandler,
} from '../controllers/savedOpportunityController.js';

const router = Router();

router.use(verifyToken, requireStudentRole);

router.get('/', getTrackedOpportunitiesHandler);
router.post('/', saveOpportunityHandler);
router.patch('/:opportunityId/status', updateApplicationStatusHandler);
router.delete('/:opportunityId', unsaveOpportunityHandler);

export default router;