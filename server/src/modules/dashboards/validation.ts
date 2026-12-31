import { z } from "zod";

const page = z.coerce.number().int().min(1).max(1_000_000).default(1);
const limit = z.coerce.number().int().min(1).max(100).default(20);

export const sellerDashboardQuerySchema = z.object({ page, limit }).strict();
export const adminDashboardQuerySchema = z.object({
  page,
  pendingPage: page,
  limit,
  approvalStatus: z.enum(["pending", "approved", "rejected"]).optional(),
}).strict();
