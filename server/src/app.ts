import express from "express";
import cors from "cors";
import type { PrismaClient } from "@prisma/client";
import { env } from "./config/env";
import { prisma } from "./config/database";
import { authRoutes } from "./modules/auth/routes";
import { userRoutes } from "./modules/users/routes";
import { propertyRoutes } from "./modules/properties/routes";
import { leadRoutes } from "./modules/leads/routes";
import { reviewRoutes } from "./modules/reviews/routes";
import { favoriteRoutes } from "./modules/favorites/routes";
import { comparisonRoutes } from "./modules/comparisons/routes";
import { recentViewRoutes } from "./modules/recent-views/routes";
import { aiRoutes } from "./modules/ai/routes";
import { adminAnalyticsRoutes, adminDashboardRoutes, sellerDashboardRoutes } from "./modules/dashboards/routes";
import { errorHandler, notFoundHandler } from "./middleware/errors";
import { requestContext } from "./middleware/requestContext";
import { Prisma } from "@prisma/client";

export function createApp(dependencies: { prisma?: PrismaClient; jwtSecret?: string; aiApiKey?: string } = {}) {
  const db = dependencies.prisma ?? prisma;
  const secret = dependencies.jwtSecret ?? env.jwtSecret;
  const app = express();
  app.set("trust proxy", 1);
  app.use(requestContext);
  app.use(cors({ origin: (origin, callback) => !origin || env.clientOrigins.includes(origin) ? callback(null, true) : callback(null, false), credentials: true }));
  app.use(express.json({ limit: "12mb" }));
  app.get("/health", (_req, res) => res.json({ status: "ok" }));
  app.get("/health/live", (_req, res) => res.json({ status: "ok" }));
  app.get("/health/ready", async (_req, res, next) => {
    try {
      await db.$queryRaw(Prisma.sql`SELECT 1`);
      return res.json({ status: "ready" });
    } catch {
      return res.status(503).json({ status: "not_ready" });
    }
  });
  app.use("/auth", authRoutes(db, secret));
  app.use("/admin/users", userRoutes(db, secret));
  app.use("/admin/dashboard", adminDashboardRoutes(db, secret));
  app.use("/admin/analytics", adminAnalyticsRoutes(db, secret));
  app.use("/seller/dashboard", sellerDashboardRoutes(db, secret));
  app.use("/properties", propertyRoutes(db, secret));
  app.use("/admin/properties", propertyRoutes(db, secret, true));
  app.use("/leads", leadRoutes(db, secret));
  app.use(reviewRoutes(db, secret));
  app.use("/favorites", favoriteRoutes(db, secret));
  app.use("/comparisons", comparisonRoutes(db, secret));
  app.use("/recently-viewed", recentViewRoutes(db, secret));
  app.use("/ai", aiRoutes(dependencies.aiApiKey ?? env.openRouterApiKey, env.openRouterApiUrl, env.clientOrigins[0] || "http://localhost:5173", env.maxAiOutputTokens));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

export const app = createApp();
export { prisma };
