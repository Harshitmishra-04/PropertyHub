import { z } from "zod";
export const favoritePropertyIdSchema = z.object({ propertyId: z.string().uuid() }).strict();
export const favoriteParamsSchema = z.object({ propertyId: z.string().uuid() }).strict();
