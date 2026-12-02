/**
 * @file orgRoutes.js
 * @description Routes for organization profile management.
 */

import express from "express";
import { rateLimit } from "express-rate-limit";
import verifyToken from "../middleware/authMiddleware.js";
import requireVerifiedEmail from "../middleware/requireVerifiedEmail.js";
import {
  requireAdminRole,
  requireApprovedOrganizationRole,
  requireStudentRole,
} from "../middleware/requireRole.js";
import * as orgController from "../controllers/orgController.js";

const router = express.Router();

const registrationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many registration attempts. Please try again after 15 minutes.",
  },
});

// Organization application submission is allowed before email verification
// so newly registered organizations can complete their initial application.
router.post(
  "/applications",
  verifyToken,
  orgController.submitOrganizationApplication,
);

// All other application and admin operations require verified email.
router.get(
  "/applications/me",
  verifyToken,
  requireVerifiedEmail,
  orgController.getMyOrganizationApplication,
);
router.get(
  "/applications",
  verifyToken,
  requireVerifiedEmail,
  requireAdminRole,
  orgController.listOrganizationApplications,
);
router.post(
  "/applications/:uid/approve",
  verifyToken,
  requireVerifiedEmail,
  requireAdminRole,
  orgController.approveOrganizationApplication,
);
router.get(
  "/admin/users",
  verifyToken,
  requireVerifiedEmail,
  requireAdminRole,
  orgController.listRegisteredUsers,
);

// Student features
router.get(
  "/directory",
  verifyToken,
  requireVerifiedEmail,
  requireStudentRole,
  orgController.listOrganizationDirectory,
);

// Public organization registration
router.post(
  "/register",
  registrationLimiter,
  orgController.registerOrganizationAccount,
);

// Approved organization features
router.get(
  "/profile",
  verifyToken,
  requireVerifiedEmail,
  requireApprovedOrganizationRole,
  orgController.getOrganizationProfile,
);
router.post(
  "/profile",
  verifyToken,
  requireVerifiedEmail,
  requireApprovedOrganizationRole,
  orgController.createOrUpdateOrganizationProfile,
);

router.get(
  "/events/discovery",
  verifyToken,
  requireVerifiedEmail,
  requireStudentRole,
  orgController.listPublishedOrganizationEvents,
);
router.get(
  "/events/:id/application",
  verifyToken,
  requireVerifiedEmail,
  requireStudentRole,
  orgController.getOpportunityApplication,
);

router.get(
  "/events",
  verifyToken,
  requireVerifiedEmail,
  requireApprovedOrganizationRole,
  orgController.listOrganizationEvents,
);
router.post(
  "/events",
  verifyToken,
  requireVerifiedEmail,
  requireApprovedOrganizationRole,
  orgController.createOrganizationEvent,
);
router.put(
  "/events/:id",
  verifyToken,
  requireVerifiedEmail,
  requireApprovedOrganizationRole,
  orgController.updateOrganizationEvent,
);
router.delete(
  "/events/:id",
  verifyToken,
  requireVerifiedEmail,
  requireApprovedOrganizationRole,
  orgController.deleteOrganizationEvent,
);

export default router;
