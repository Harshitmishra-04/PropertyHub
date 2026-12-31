import { z } from "zod";
export const reviewIdParamsSchema = z.object({ id: z.string().uuid() }).strict();
export const reviewCreateSchema = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().min(3).max(1_000) }).strict();
