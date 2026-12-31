import type { User } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      authUser?: Pick<User, "id" | "email" | "name" | "role">;
      requestId?: string;
    }
    interface Locals {
      validatedBody?: unknown;
      validatedParams?: unknown;
      validatedQuery?: unknown;
    }
    interface Response {
      locals: Locals;
    }
  }
}

export {};
