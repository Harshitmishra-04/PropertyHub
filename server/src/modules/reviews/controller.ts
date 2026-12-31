import type { RequestHandler } from "express";
import type { z } from "zod";
import type { ReviewsService } from "./service";
import { authenticatedUser } from "../../middleware/auth";
import { validatedBody, validatedParams } from "../../middleware/validate";
import type { reviewCreateSchema } from "./validation";
export function reviewsController(service: ReviewsService) {
  return {
    list: (async (req, res) => res.json(await service.list(validatedParams<{ id: string }>(res).id, req.authUser ?? null))) satisfies RequestHandler,
    create: (async (req, res) => res.status(201).json(await service.create(validatedParams<{ id: string }>(res).id, validatedBody<z.infer<typeof reviewCreateSchema>>(res), authenticatedUser(req)))) satisfies RequestHandler,
    helpful: (async (req, res) => res.json(await service.markHelpful(validatedParams<{ id: string }>(res).id, authenticatedUser(req)))) satisfies RequestHandler,
  };
}
