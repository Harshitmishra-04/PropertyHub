import { Router } from "express";
import { validate } from "../../middleware/validate";
import { asyncHandler } from "../../utils/asyncHandler";
import { aiChatSchema } from "./validation";
import { AiService } from "./service";
import { aiController } from "./controller";
import { InMemoryRateLimiter } from "../../utils/rateLimiter";
import { AppError } from "../../utils/appError";
export function aiRoutes(key: string, url: string, referer: string, maxTokens: number) {
  const r = Router(); const c = aiController(new AiService(key, url, referer, maxTokens)); const limiter = new InMemoryRateLimiter(20, 60_000);
  r.post("/chat", (req, _res, next) => limiter.allow(req.ip || req.socket.remoteAddress || "unknown") ? next() : next(new AppError(429, "Too many AI requests. Try again later.")), validate(aiChatSchema, "body"), asyncHandler(c.chat));
  return r;
}
