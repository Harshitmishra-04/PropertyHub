import { z } from "zod";
export const comparisonPropertyIdSchema = z.object({ propertyId: z.string().uuid() }).strict();
export const comparisonParamsSchema = z.object({ propertyId: z.string().uuid() }).strict();
