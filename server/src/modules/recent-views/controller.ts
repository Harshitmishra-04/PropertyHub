import type { RequestHandler } from "express";
import type { RecentViewsService } from "./service";
import { authenticatedUser } from "../../middleware/auth";
import { validatedBody } from "../../middleware/validate";
export function recentViewsController(service: RecentViewsService) { return {
  list: (async (req, res) => res.json(await service.list(authenticatedUser(req)))) satisfies RequestHandler,
  add: (async (req, res) => res.status(201).json(await service.add(authenticatedUser(req), validatedBody<{ propertyId: string }>(res).propertyId))) satisfies RequestHandler,
}; }
