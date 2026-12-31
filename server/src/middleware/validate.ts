import type { RequestHandler } from "express";
import type { ZodTypeAny } from "zod";
import { AppError } from "../utils/appError";

type Target = "body" | "params" | "query";

export function validate(schema: ZodTypeAny, target: Target): RequestHandler {
  return (req, res, next) => {
    const parsed = schema.safeParse(req[target]);
    if (!parsed.success) return next(new AppError(400, "Request validation failed", parsed.error.flatten()));
    if (target === "body") res.locals.validatedBody = parsed.data;
    if (target === "params") res.locals.validatedParams = parsed.data;
    if (target === "query") res.locals.validatedQuery = parsed.data;
    return next();
  };
}

export function validatedBody<T>(res: Express.Response): T {
  return res.locals.validatedBody as T;
}

export function validatedParams<T>(res: Express.Response): T {
  return res.locals.validatedParams as T;
}

export function validatedQuery<T>(res: Express.Response): T {
  return res.locals.validatedQuery as T;
}
