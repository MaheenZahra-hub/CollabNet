import express from "express";
import verifyToken from "../middleware/authMiddleware.js";
import {
  discoverStudents,
  getPublicStudentProfile,
  getStudentAccountSettings,
  getStudentPrivacySettings,
  getStudentProfile,
  updateStudentAccountSettings,
  updateStudentPrivacySettings,
} from "../controllers/studentController.js";
import {
  getPublicPortfolioByUid,
  updatePortfolioVisibility,
} from "../controllers/portfolioController.js";

const router = express.Router();

// Discovery route (must be declared before /:id)
router.get("/discover", verifyToken, discoverStudents);

// Student profile, account & privacy routes
router.get("/:id", verifyToken, getStudentProfile);
router.get("/:id/public", verifyToken, getPublicStudentProfile);
router.get("/:id/account-settings", verifyToken, getStudentAccountSettings);
router.patch("/:id/account-settings", verifyToken, updateStudentAccountSettings);
router.get("/:id/privacy", verifyToken, getStudentPrivacySettings);
router.patch("/:id/privacy", verifyToken, updateStudentPrivacySettings);

// Portfolio public view & visibility routes
router.get("/:id/portfolio-public", getPublicPortfolioByUid);
router.patch("/:id/portfolio-visibility", verifyToken, updatePortfolioVisibility);

export default router;