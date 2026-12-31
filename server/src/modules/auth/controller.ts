import type { RequestHandler } from "express";
import { AuthService } from "./service";
import { validatedBody } from "../../middleware/validate";
import { authenticatedUser } from "../../middleware/auth";

export function authController(service: AuthService) {
  return {
    signUp: (async (_req, res) => res.json(await service.signUp(validatedBody<{ name: string; email: string; password: string }>(res)))) satisfies RequestHandler,
    login: (async (_req, res) => res.json(await service.login(validatedBody<{ email: string; password: string }>(res)))) satisfies RequestHandler,
    me: ((req, res) => { const user = authenticatedUser(req); res.json({ id: user.id, email: user.email, name: user.name, role: user.role }); }) satisfies RequestHandler,
  };
}
