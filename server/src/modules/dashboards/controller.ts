import type { RequestHandler } from "express";
import type { DashboardsService } from "./service";
import { authenticatedUser } from "../../middleware/auth";
import { validatedQuery } from "../../middleware/validate";
import type { adminDashboardQuerySchema, sellerDashboardQuerySchema } from "./validation";
import type { z } from "zod";

export function dashboardsController(service: DashboardsService) {
  return {
    seller: (async (req, res) => res.json(await service.seller(authenticatedUser(req), validatedQuery<z.infer<typeof sellerDashboardQuerySchema>>(res)))) satisfies RequestHandler,
    admin: (async (req, res) => res.json(await service.admin(authenticatedUser(req), validatedQuery<z.infer<typeof adminDashboardQuerySchema>>(res)))) satisfies RequestHandler,
    adminAnalytics: (async (req, res) => res.json(await service.adminAnalytics(authenticatedUser(req)))) satisfies RequestHandler,
  };
}
