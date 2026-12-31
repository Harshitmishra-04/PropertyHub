import { Router } from "express";
import type { PrismaClient } from "@prisma/client";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { favoriteParamsSchema, favoritePropertyIdSchema } from "./validation";
import { FavoritesService } from "./service";
import { favoritesController } from "./controller";
export function favoriteRoutes(prisma: PrismaClient, secret: string) { const r = Router(); const c = favoritesController(new FavoritesService(prisma)); const auth = authenticate(prisma, secret);
  r.get("/", auth, asyncHandler(c.list)); r.post("/", auth, validate(favoritePropertyIdSchema, "body"), asyncHandler(c.add)); r.delete("/:propertyId", auth, validate(favoriteParamsSchema, "params"), asyncHandler(c.remove)); return r; }
