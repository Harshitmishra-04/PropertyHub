import { Router } from "express";
import type { PrismaClient } from "@prisma/client";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { InMemoryRateLimiter } from "../../utils/rateLimiter";
import { AppError } from "../../utils/appError";
import { LeadsService } from "./service";
import { leadsController } from "./controller";
import { leadCreateSchema, leadIdParamsSchema, leadUpdateSchema } from "./validation";
export function leadRoutes(prisma: PrismaClient, jwtSecret: string) {
  const router = Router(); const service = new LeadsService(prisma); const c = leadsController(service);
  const limiter = new InMemoryRateLimiter(5, 15 * 60 * 1000);
  router.post("/", (req, _res, next) => limiter.allow(req.ip || req.socket.remoteAddress || "unknown") ? next() : next(new AppError(429, "Too many inquiries. Try again later.")), validate(leadCreateSchema, "body"), asyncHandler(c.create));
  router.get("/", authenticate(prisma, jwtSecret), asyncHandler(c.list));
  router.patch("/:id", authenticate(prisma, jwtSecret), validate(leadIdParamsSchema, "params"), validate(leadUpdateSchema, "body"), asyncHandler(c.update));
  router.delete("/:id", authenticate(prisma, jwtSecret), validate(leadIdParamsSchema, "params"), asyncHandler(c.remove));
  return router;
}
