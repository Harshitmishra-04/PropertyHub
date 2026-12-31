import { Router } from "express";
import type { Request, Response, NextFunction } from "express";
import type { PrismaClient } from "@prisma/client";
import { authenticate } from "../../middleware/auth";
import { asyncHandler } from "../../utils/asyncHandler";
import { validate } from "../../middleware/validate";
import { signUpSchema, loginSchema } from "./validation";
import { AuthService } from "./service";
import { authController } from "./controller";
import { InMemoryRateLimiter } from "../../utils/rateLimiter";
import { AppError } from "../../utils/appError";

export function authRoutes(prisma: PrismaClient, jwtSecret: string) {
  const router = Router();
  const controller = authController(new AuthService(prisma, jwtSecret));
  const limiter = new InMemoryRateLimiter(10, 15 * 60 * 1000);
  const limitAuth = (req: Request, _res: Response, next: NextFunction) => limiter.allow(req.ip || req.socket.remoteAddress || "unknown") ? next() : next(new AppError(429, "Too many authentication attempts. Try again later."));
  router.post("/signup", limitAuth, validate(signUpSchema, "body"), asyncHandler(controller.signUp));
  router.post("/login", limitAuth, validate(loginSchema, "body"), asyncHandler(controller.login));
  router.get("/me", authenticate(prisma, jwtSecret), controller.me);
  return router;
}
