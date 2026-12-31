import type { RequestHandler } from "express";
import type { PropertiesService } from "./service";
import { authenticatedUser } from "../../middleware/auth";
import { validatedBody, validatedParams, validatedQuery } from "../../middleware/validate";
import type { propertyCreateSchema, propertyTypeQuerySchema, propertyUpdateSchema } from "./validation";
import type { z } from "zod";

export function propertiesController(service: PropertiesService) {
  return {
    list: (async (req, res) => res.json(await service.list(validatedQuery<z.infer<typeof propertyTypeQuerySchema>>(res), req.authUser ?? null))) satisfies RequestHandler,
    get: (async (req, res) => res.json(await service.get(validatedParams<{ id: string }>(res).id, req.authUser ?? null))) satisfies RequestHandler,
    create: (async (req, res) => res.status(201).json(await service.create(validatedBody<z.infer<typeof propertyCreateSchema>>(res), authenticatedUser(req)))) satisfies RequestHandler,
    update: (async (req, res) => res.json(await service.update(validatedParams<{ id: string }>(res).id, validatedBody<z.infer<typeof propertyUpdateSchema>>(res), authenticatedUser(req)))) satisfies RequestHandler,
    moderate: (async (_req, res) => { const body = validatedBody<{ approvalStatus: "approved" | "rejected" }>(res); res.json(await service.moderate(validatedParams<{ id: string }>(res).id, body.approvalStatus)); }) satisfies RequestHandler,
    remove: (async (req, res) => { await service.remove(validatedParams<{ id: string }>(res).id, authenticatedUser(req)); res.status(204).send(); }) satisfies RequestHandler,
    view: (async (_req, res) => { await service.recordView(validatedParams<{ id: string }>(res).id); res.json({ recorded: true }); }) satisfies RequestHandler,
  };
}
