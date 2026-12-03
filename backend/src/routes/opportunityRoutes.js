/**
 * @file opportunityRoutes.js
 * @description Express routes for /api/opportunities.
 */

import { Router } from "express";
import verifyToken from "../middleware/authMiddleware.js";
import {
  requireAdminRole,
  requireApprovedOrganizationRole,
} from "../middleware/requireRole.js";
import {
  getOpportunitiesHandler,
  getOpportunityByIdHandler,
  createOpportunityHandler,
  updateOpportunityHandler,
} from "../controllers/opportunityController.js";

const router = Router();

// Public discovery: only verified, published, active opportunities.
router.get("/", getOpportunitiesHandler);

// Public detail view: only verified, published opportunities.
router.get("/:id", getOpportunityByIdHandler);

// Only approved organizations and administrators can submit opportunities.
router.post(
  "/",
  verifyToken,
  (req, res, next) => {
    if (req.user?.role === "admin") {
      return next();
    }

    return requireApprovedOrganizationRole(req, res, next);
  },
  createOpportunityHandler,
);

// Only admins and approved organizations can attempt updates.
// The service additionally verifies organization ownership.
router.patch(
  "/:id",
  verifyToken,
  (req, res, next) => {
    if (req.user?.role === "admin") {
      return next();
    }

    return requireApprovedOrganizationRole(req, res, next);
  },
  updateOpportunityHandler,
);

// Only administrators can verify and publish opportunities.
router.patch("/:id/verify", verifyToken, requireAdminRole, (req, res, next) => {
  req.body = {
    ...req.body,
    verificationStatus: "verified",
    publicationStatus: req.body?.publicationStatus || "published",
  };

  return updateOpportunityHandler(req, res, next);
});

export default router;
