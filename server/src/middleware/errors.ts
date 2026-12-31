import type { ErrorRequestHandler, RequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { AppError } from "../utils/appError";
import { logger } from "../utils/logger";

export const notFoundHandler: RequestHandler = (_req, _res, next) => next(new AppError(404, "Not found"));

export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, _next) => {
  const payloadError = error as { type?: string };
  if (payloadError?.type === "entity.too.large") return res.status(413).json({ error: "Request body is too large" });
  if (payloadError?.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON request body" });
  if (error instanceof ZodError) return res.status(400).json({ error: "Request validation failed", details: error.flatten() });
  if (error instanceof AppError) return res.status(error.status).json({ error: error.message, ...(error.details === undefined ? {} : { details: error.details }) });
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return res.status(409).json({ error: "A record with these values already exists" });
    if (error.code === "P2025") return res.status(404).json({ error: "Record not found" });
    if (error.code === "P2003") return res.status(400).json({ error: "Related record does not exist" });
  }
  const errorInfo = typeof error === "object" && error !== null ? error as { name?: unknown; code?: unknown } : {};
  logger.error("request_error", {
    requestId: req.requestId,
    method: req.method,
    route: req.route?.path ? String(req.route.path) : "unmatched",
    errorName: typeof errorInfo.name === "string" ? errorInfo.name : "Error",
    errorCode: typeof errorInfo.code === "string" ? errorInfo.code : undefined,
  });
  return res.status(500).json({ error: "Internal server error" });
};
