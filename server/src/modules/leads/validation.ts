import { z } from "zod";

export const leadIdParamsSchema = z.object({ id: z.string().uuid() }).strict();
export const leadCreateSchema = z.object({
  propertyId: z.string().uuid(),
  buyerName: z.string().trim().min(2).max(120),
  buyerEmail: z.string().trim().email().max(254),
  buyerPhone: z.string().trim().min(7).max(40).regex(/^[+()\d\s.-]+$/),
  message: z.string().trim().max(2_000).optional(),
}).strict();
export const leadUpdateSchema = z.object({
  status: z.enum(["new", "contacted", "interested", "not-interested", "closed"]).optional(),
  notes: z.string().trim().max(2_000).nullable().optional(),
}).strict().refine((value) => value.status !== undefined || value.notes !== undefined, "At least one field is required");
