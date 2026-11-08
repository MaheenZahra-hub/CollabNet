import express from "express";
import verifyToken from "../middleware/authMiddleware.js";
import { getStudentProfile } from "../controllers/studentController.js";

const router = express.Router();

// Student profile route
router.get("/:id", verifyToken, getStudentProfile);

export default router;
