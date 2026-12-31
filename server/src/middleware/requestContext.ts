import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";
import { logger } from "../utils/logger";

export const requestContext: RequestHandler = (req, res, next) => {
  const incoming = req.get("x-request-id");
  req.requestId = incoming && /^[A-Za-z0-9._-]{1,128}$/.test(incoming) ? incoming : randomUUID();
  res.setHeader("x-request-id", req.requestId);
  const started = process.hrtime.bigint();
  res.once("finish", () => {
    const route = req.route?.path;
    logger.info("http_request", {
      requestId: req.requestId,
      method: req.method,
      route: route ? `${req.baseUrl}${String(route)}` : "unmatched",
      status: res.statusCode,
      durationMs: Number(process.hrtime.bigint() - started) / 1_000_000,
    });
  });
  next();
};
