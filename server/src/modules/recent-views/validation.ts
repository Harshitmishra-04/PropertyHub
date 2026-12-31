import { z } from "zod";
export const recentViewSchema = z.object({ propertyId: z.string().uuid() }).strict();
