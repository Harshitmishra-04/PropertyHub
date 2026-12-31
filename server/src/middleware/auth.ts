import type { RequestHandler } from "express";
import type { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";
import { AppError } from "../utils/appError";

type AuthUser = NonNullable<Express.Request["authUser"]>;

function decodeToken(token: string, secret: string): string | null {
  try {
    const payload = jwt.verify(token, secret);
    return typeof payload === "string" || typeof payload.sub !== "string" ? null : payload.sub;
  } catch {
    return null;
  }
}

export function optionalAuth(prisma: PrismaClient, secret: string): RequestHandler {
  return async (req, _res, next) => {
    const authorization = req.headers.authorization;
    if (!authorization?.startsWith("Bearer ")) return next();
    const subject = decodeToken(authorization.slice(7), secret);
    if (!subject) return next();
    try {
      const user = await prisma.user.findUnique({ where: { id: subject }, select: { id: true, email: true, name: true, role: true } });
      if (user) req.authUser = user;
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

export function authenticate(prisma: PrismaClient, secret: string): RequestHandler {
  return async (req, _res, next) => {
    const authorization = req.headers.authorization;
    if (!authorization?.startsWith("Bearer ")) return next(new AppError(401, "Unauthorized"));
    const subject = decodeToken(authorization.slice(7), secret);
    if (!subject) return next(new AppError(401, "Invalid token"));
    try {
      const user = await prisma.user.findUnique({ where: { id: subject }, select: { id: true, email: true, name: true, role: true } });
      if (!user) return next(new AppError(401, "Invalid token"));
      req.authUser = user;
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

export function requireRoles(...roles: string[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.authUser) return next(new AppError(401, "Unauthorized"));
    if (!roles.includes(req.authUser.role)) return next(new AppError(403, "Forbidden"));
    return next();
  };
}

export function authenticatedUser(req: Express.Request): AuthUser {
  if (!req.authUser) throw new AppError(401, "Unauthorized");
  return req.authUser;
}
