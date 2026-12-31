import { Router } from "express";
import type { PrismaClient } from "@prisma/client";
import { authenticate, optionalAuth, requireRoles } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { InMemoryRateLimiter } from "../../utils/rateLimiter";
import { AppError } from "../../utils/appError";
import { PropertiesService } from "./service";
import { propertiesController } from "./controller";
import { moderationSchema, propertyCreateSchema, propertyIdParamsSchema, propertyTypeQuerySchema, propertyUpdateSchema } from "./validation";

export function propertyRoutes(prisma: PrismaClient, jwtSecret: string, adminOnly = false) {
  const router = Router(); const service = new PropertiesService(prisma); const c = propertiesController(service);
  const views = new InMemoryRateLimiter(60, 10 * 60 * 1000);
  if (adminOnly) {
    router.patch("/:id/moderation", authenticate(prisma, jwtSecret), requireRoles("admin"), validate(propertyIdParamsSchema, "params"), validate(moderationSchema, "body"), asyncHandler(c.moderate));
    return router;
  }
  router.get("/", optionalAuth(prisma, jwtSecret), validate(propertyTypeQuerySchema, "query"), asyncHandler(c.list));
  router.post("/", authenticate(prisma, jwtSecret), validate(propertyCreateSchema, "body"), asyncHandler(c.create));
  router.get("/:id", optionalAuth(prisma, jwtSecret), validate(propertyIdParamsSchema, "params"), asyncHandler(c.get));
  router.patch("/:id", authenticate(prisma, jwtSecret), validate(propertyIdParamsSchema, "params"), validate(propertyUpdateSchema, "body"), asyncHandler(c.update));
  router.delete("/:id", authenticate(prisma, jwtSecret), validate(propertyIdParamsSchema, "params"), asyncHandler(c.remove));
  router.post("/:id/view", validate(propertyIdParamsSchema, "params"), (req, _res, next) => views.allow(`${req.ip}:${req.params.id}`) ? next() : next(new AppError(429, "Too many view events")), asyncHandler(c.view));
  return router;
}
