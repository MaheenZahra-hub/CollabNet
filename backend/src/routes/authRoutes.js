/**
 * @file authRoutes.js
 * @description Authentication routing with registration rate limiting.
 */

import express from "express";
import { rateLimit } from "express-rate-limit";
import * as authController from "../controllers/authController.js";
import domainCheck from "../middleware/domainCheck.js";

const router = express.Router();

// Limit repeated registration attempts from the same IP.
const registrationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many registration attempts. Please try again later.",
  },
});

router.post(
  "/register-student",
  registrationLimiter,
  domainCheck,
  authController.registerStudent,
);

export default router;
