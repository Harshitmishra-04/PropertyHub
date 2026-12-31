import { Router } from "express";
import type { PrismaClient } from "@prisma/client";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { recentViewSchema } from "./validation";
import { RecentViewsService } from "./service";
import { recentViewsController } from "./controller";
export function recentViewRoutes(prisma: PrismaClient, secret: string) { const r = Router(); const c = recentViewsController(new RecentViewsService(prisma)); const auth = authenticate(prisma, secret);
  r.get("/", auth, asyncHandler(c.list)); r.post("/", auth, validate(recentViewSchema, "body"), asyncHandler(c.add)); return r; }
