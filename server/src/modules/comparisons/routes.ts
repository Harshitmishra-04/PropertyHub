import { Router } from "express";
import type { PrismaClient } from "@prisma/client";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { comparisonParamsSchema, comparisonPropertyIdSchema } from "./validation";
import { ComparisonsService } from "./service";
import { comparisonsController } from "./controller";
export function comparisonRoutes(prisma: PrismaClient, secret: string) { const r = Router(); const c = comparisonsController(new ComparisonsService(prisma)); const auth = authenticate(prisma, secret);
  r.get("/", auth, asyncHandler(c.list)); r.post("/", auth, validate(comparisonPropertyIdSchema, "body"), asyncHandler(c.add)); r.delete("/", auth, asyncHandler(c.clear)); r.delete("/:propertyId", auth, validate(comparisonParamsSchema, "params"), asyncHandler(c.remove)); return r; }
