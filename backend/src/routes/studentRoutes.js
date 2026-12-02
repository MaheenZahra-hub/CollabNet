import express from "express";
import verifyToken from "../middleware/authMiddleware.js";
import requireVerifiedEmail from "../middleware/requireVerifiedEmail.js";

import {
  discoverStudents,
  getPublicStudentProfile,
  getStudentPrivacySettings,
  getStudentProfile,
  updateStudentPrivacySettings,
} from "../controllers/studentController.js";

import {
  getPublicPortfolioByUid,
  updatePortfolioVisibility,
} from "../controllers/portfolioController.js";

const router = express.Router();

// Discovery route (must be declared before /:id)
router.get("/discover", verifyToken, requireVerifiedEmail, discoverStudents);

// Student profile & privacy routes
router.get("/:id", verifyToken, requireVerifiedEmail, getStudentProfile);
router.get(
  "/:id/public",
  verifyToken,
  requireVerifiedEmail,
  getPublicStudentProfile,
);
router.get(
  "/:id/privacy",
  verifyToken,
  requireVerifiedEmail,
  getStudentPrivacySettings,
);
router.patch(
  "/:id/privacy",
  verifyToken,
  requireVerifiedEmail,
  updateStudentPrivacySettings,
);

// Portfolio public view & visibility routes
router.get("/:id/portfolio-public", getPublicPortfolioByUid);
router.patch(
  "/:id/portfolio-visibility",
  verifyToken,
  requireVerifiedEmail,
  updatePortfolioVisibility,
);

export default router;
