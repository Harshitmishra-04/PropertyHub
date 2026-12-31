import type { RequestHandler } from "express";
import type { LeadsService } from "./service";
import { authenticatedUser } from "../../middleware/auth";
import { validatedBody, validatedParams } from "../../middleware/validate";
import type { leadCreateSchema, leadUpdateSchema } from "./validation";
import type { z } from "zod";
export function leadsController(service: LeadsService) {
  return {
    create: (async (_req, res) => res.status(201).json(await service.create(validatedBody<z.infer<typeof leadCreateSchema>>(res)))) satisfies RequestHandler,
    list: (async (req, res) => res.json(await service.list(authenticatedUser(req)))) satisfies RequestHandler,
    update: (async (req, res) => res.json(await service.update(validatedParams<{ id: string }>(res).id, validatedBody<z.infer<typeof leadUpdateSchema>>(res), authenticatedUser(req)))) satisfies RequestHandler,
    remove: (async (req, res) => { await service.remove(validatedParams<{ id: string }>(res).id, authenticatedUser(req)); res.status(204).send(); }) satisfies RequestHandler,
  };
}
