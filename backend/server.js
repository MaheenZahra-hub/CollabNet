import "dotenv/config";
import express from "express";
import cors from "cors";

import authRoutes from "./src/routes/authRoutes.js";
import studentRoutes from "./src/routes/studentRoutes.js";
import orgRoutes from "./src/routes/orgRoutes.js";
import aiRoutes from "./src/routes/aiRoutes.js";
import opportunityRoutes from "./src/routes/opportunityRoutes.js";
import adminRoutes from "./src/routes/adminRoutes.js";
import savedOpportunityRoutes from "./src/routes/savedOpportunityRoutes.js";
import notificationRoutes from "./src/routes/notificationRoutes.js";
import { requestLogger, logger } from "./src/utils/logger.js";
import { notFoundHandler, errorHandler } from "./src/middleware/errorHandler.js";
import { startOrganizationEventExpirationScheduler } from "./src/services/organizationEventExpiration.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(requestLogger);

// Base health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "CollabNet API is active",
  });
});

// API endpoints
app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/organizations", orgRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/opportunities", opportunityRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/saved-opportunities", savedOpportunityRoutes);
app.use("/api/notifications", notificationRoutes);

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  logger.info(`CollabNet backend running on http://localhost:${PORT}`);
  startOrganizationEventExpirationScheduler();
});