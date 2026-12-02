import express from "express";
import rateLimit from "express-rate-limit";

import verifyToken from "../middleware/authMiddleware.js";
import requireVerifiedEmail from "../middleware/requireVerifiedEmail.js";

import { getMatches } from "../controllers/matchController.js";
import {
  generateRoadmap,
  getMyRoadmaps,
  getRoadmapById,
  updateRoadmapProgressController,
  recommendCareerDomains,
} from "../controllers/roadmapController.js";
import {
  generateBioDraft,
  generateProjectDescriptionDraft,
} from "../controllers/portfolioController.js";

const router = express.Router();

// Limit each IP to 15 AI requests every 15 minutes
const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: {
    success: false,
    error: "Too many AI requests. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiting before the routes
router.use(aiLimiter);

// AI endpoints require authentication and verified email
router.post("/match", verifyToken, requireVerifiedEmail, getMatches);
router.get("/roadmaps", verifyToken, requireVerifiedEmail, getMyRoadmaps);
router.get("/roadmap/:id", verifyToken, requireVerifiedEmail, getRoadmapById);
router.patch(
  "/roadmap/:id/progress",
  verifyToken,
  requireVerifiedEmail,
  updateRoadmapProgressController,
);
router.post("/roadmap", verifyToken, requireVerifiedEmail, generateRoadmap);
router.post(
  "/career-recommendations",
  verifyToken,
  requireVerifiedEmail,
  recommendCareerDomains,
);
router.post(
  "/portfolio/bio",
  verifyToken,
  requireVerifiedEmail,
  generateBioDraft,
);
router.post(
  "/portfolio/project-description",
  verifyToken,
  requireVerifiedEmail,
  generateProjectDescriptionDraft,
);

export default router;
