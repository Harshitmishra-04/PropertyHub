import type { RequestHandler } from "express";
import type { FavoritesService } from "./service";
import { authenticatedUser } from "../../middleware/auth";
import { validatedBody, validatedParams } from "../../middleware/validate";
export function favoritesController(service: FavoritesService) { return {
  list: (async (req, res) => res.json(await service.list(authenticatedUser(req)))) satisfies RequestHandler,
  add: (async (req, res) => res.status(201).json(await service.add(authenticatedUser(req), validatedBody<{ propertyId: string }>(res).propertyId))) satisfies RequestHandler,
  remove: (async (req, res) => { await service.remove(authenticatedUser(req), validatedParams<{ propertyId: string }>(res).propertyId); res.status(204).send(); }) satisfies RequestHandler,
}; }
