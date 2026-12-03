import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";

import authRoutes from "./src/routes/authRoutes.js";
import studentRoutes from "./src/routes/studentRoutes.js";
import orgRoutes from "./src/routes/orgRoutes.js";
import aiRoutes from "./src/routes/aiRoutes.js";
import opportunityRoutes from "./src/routes/opportunityRoutes.js";
import adminRoutes from "./src/routes/adminRoutes.js";

import { requestLogger, logger } from "./src/utils/logger.js";
import {
  notFoundHandler,
  errorHandler,
} from "./src/middleware/errorHandler.js";
import { startOrganizationEventExpirationScheduler } from "./src/services/organizationEventExpiration.js";

const app = express();
const PORT = process.env.PORT || 5000;

// Configure permitted frontend origins.
const allowedOrigins = (
  process.env.CLIENT_ORIGINS || "http://localhost:5173,http://localhost:4173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Add standard HTTP security headers.
app.use(helmet());

// Restrict cross-origin browser requests.
app.use(
  cors({
    origin(origin, callback) {
      // Requests without an Origin header are allowed.
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(null, false);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// Limit incoming JSON payload size.
app.use(express.json({ limit: "1mb" }));

// Log requests without exposing query-string values.
app.use(requestLogger);

// General API rate limit.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use("/api", apiLimiter);

// Base health check.
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "CollabNet API is active",
  });
});

// API endpoints.
app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/organizations", orgRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/opportunities", opportunityRoutes);
app.use("/api/admin", adminRoutes);

// 404 and centralized error handling.
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  logger.info(`CollabNet backend running on port ${PORT}`);
  startOrganizationEventExpirationScheduler();
});
