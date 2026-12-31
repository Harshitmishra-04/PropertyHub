import type { RequestHandler } from "express";
import type { UsersService } from "./service";
export function usersController(service: UsersService) {
  return { list: (async (_req, res) => res.json(await service.list())) satisfies RequestHandler };
}
