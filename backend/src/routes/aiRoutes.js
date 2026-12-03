import express from "express";
import rateLimit from "express-rate-limit";

import verifyToken from "../middleware/authMiddleware.js";
import { getMatches, getOpportunityRecommendations } from "../controllers/matchController.js";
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

// AI endpoints
router.post("/match", verifyToken, getMatches);
router.get("/opportunity-recommendations", verifyToken, getOpportunityRecommendations);
router.get("/roadmaps", verifyToken, getMyRoadmaps);
router.get("/roadmap/:id", verifyToken, getRoadmapById);
router.patch("/roadmap/:id/progress", verifyToken, updateRoadmapProgressController);
router.post("/roadmap", verifyToken, generateRoadmap);
router.post("/career-recommendations", verifyToken, recommendCareerDomains);
router.post("/portfolio/bio", verifyToken, generateBioDraft);
router.post("/portfolio/project-description", verifyToken, generateProjectDescriptionDraft);

export default router;
