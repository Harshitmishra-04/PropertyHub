import { PrismaClient } from "@prisma/client";

const globalPrisma = globalThis as typeof globalThis & { propertyHubPrisma?: PrismaClient };

export const prisma = globalPrisma.propertyHubPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalPrisma.propertyHubPrisma = prisma;
