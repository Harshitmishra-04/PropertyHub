import type { RequestHandler } from "express";
import type { z } from "zod";
import type { AiService } from "./service";
import { validatedBody } from "../../middleware/validate";
import type { aiChatSchema } from "./validation";
export function aiController(service: AiService) { return { chat: (async (req, res) => res.json(await service.chat(validatedBody<z.infer<typeof aiChatSchema>>(res), req.requestId))) satisfies RequestHandler }; }
