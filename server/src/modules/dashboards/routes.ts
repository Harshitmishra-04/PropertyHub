import { Router } from "express";
import type { PrismaClient } from "@prisma/client";
import { authenticate, requireRoles } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { DashboardsService } from "./service";
import { dashboardsController } from "./controller";
import { adminDashboardQuerySchema, sellerDashboardQuerySchema } from "./validation";

export function sellerDashboardRoutes(prisma: PrismaClient, secret: string) {
  const router = Router();
  const controller = dashboardsController(new DashboardsService(prisma));
  router.get("/", authenticate(prisma, secret), requireRoles("seller", "user"), validate(sellerDashboardQuerySchema, "query"), asyncHandler(controller.seller));
  return router;
}

export function adminDashboardRoutes(prisma: PrismaClient, secret: string) {
  const router = Router();
  const controller = dashboardsController(new DashboardsService(prisma));
  router.get("/", authenticate(prisma, secret), requireRoles("admin"), validate(adminDashboardQuerySchema, "query"), asyncHandler(controller.admin));
  return router;
}

export function adminAnalyticsRoutes(prisma: PrismaClient, secret: string) {
  const router = Router();
  const controller = dashboardsController(new DashboardsService(prisma));
  router.get("/", authenticate(prisma, secret), requireRoles("admin"), asyncHandler(controller.adminAnalytics));
  return router;
}
