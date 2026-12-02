/**
 * @file opportunityRoutes.js
 * @description Express routes for /api/opportunities.
 */

import { Router } from "express";
import verifyToken from "../middleware/authMiddleware.js";
import { requireAdminRole } from "../middleware/requireRole.js";
import {
  getOpportunitiesHandler,
  getOpportunityByIdHandler,
  createOpportunityHandler,
  updateOpportunityHandler,
} from "../controllers/opportunityController.js";

const router = Router();

// Student/public discovery: returns only verified, published, active opportunities
router.get("/", getOpportunitiesHandler);

// Student/public detail view: returns single verified, published opportunity
router.get("/:id", getOpportunityByIdHandler);

// Verified organizations or admins can submit/ingest opportunities (queued as pending/draft unless admin verifies)
router.post(
  "/",
  verifyToken,
  (req, res, next) => {
    if (req.user?.role === "admin" || req.user?.role === "organization") {
      return next();
    }
    return res.status(403).json({
      success: false,
      error: "Forbidden: organization or administrator role required.",
    });
  },
  createOpportunityHandler
);

// Update opportunity details or admin verification/publication status
router.patch("/:id", verifyToken, updateOpportunityHandler);

// Dedicated admin verification route
router.patch("/:id/verify", verifyToken, requireAdminRole, (req, res, next) => {
  req.body = {
    ...req.body,
    verificationStatus: "verified",
    publicationStatus: req.body?.publicationStatus || "published",
  };
  return updateOpportunityHandler(req, res, next);
});

export default router;