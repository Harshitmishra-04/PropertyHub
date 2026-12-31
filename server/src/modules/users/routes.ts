import { Router } from "express";
import type { PrismaClient } from "@prisma/client";
import { authenticate, requireRoles } from "../../middleware/auth";
import { asyncHandler } from "../../utils/asyncHandler";
import { UsersService } from "./service";
import { usersController } from "./controller";

export function userRoutes(prisma: PrismaClient, jwtSecret: string) {
  const router = Router();
  const service = new UsersService(prisma);
  router.get("/", authenticate(prisma, jwtSecret), requireRoles("admin"), asyncHandler(usersController(service).list));
  return router;
}
