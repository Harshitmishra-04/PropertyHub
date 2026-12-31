import { Router } from "express";
import type { PrismaClient } from "@prisma/client";
import { authenticate, optionalAuth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { ReviewsService } from "./service";
import { reviewsController } from "./controller";
import { reviewCreateSchema, reviewIdParamsSchema } from "./validation";
export function reviewRoutes(prisma: PrismaClient, jwtSecret: string) {
  const router = Router(); const c = reviewsController(new ReviewsService(prisma));
  router.get("/properties/:id/reviews", optionalAuth(prisma, jwtSecret), validate(reviewIdParamsSchema, "params"), asyncHandler(c.list));
  router.post("/properties/:id/reviews", authenticate(prisma, jwtSecret), validate(reviewIdParamsSchema, "params"), validate(reviewCreateSchema, "body"), asyncHandler(c.create));
  router.post("/reviews/:id/helpful", authenticate(prisma, jwtSecret), validate(reviewIdParamsSchema, "params"), asyncHandler(c.helpful));
  return router;
}
