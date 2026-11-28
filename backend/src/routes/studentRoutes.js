import express from "express";
import verifyToken from "../middleware/authMiddleware.js";
import {
  discoverStudents,
  getPublicStudentProfile,
  getStudentPrivacySettings,
  getStudentProfile,
  updateStudentPrivacySettings,
} from "../controllers/studentController.js";

const router = express.Router();

// Discovery route (must be declared before /:id)
router.get("/discover", verifyToken, discoverStudents);

// Student profile & privacy routes
router.get("/:id", verifyToken, getStudentProfile);
router.get("/:id/public", verifyToken, getPublicStudentProfile);
router.get("/:id/privacy", verifyToken, getStudentPrivacySettings);
router.patch("/:id/privacy", verifyToken, updateStudentPrivacySettings);

export default router;