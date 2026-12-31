import { z } from "zod";
export const aiChatSchema = z.object({
  messages: z.array(z.object({ role: z.enum(["system", "user", "assistant"]), content: z.string().max(100_000) }).strict()).min(1).max(50),
  model: z.string().trim().min(1).max(160).optional(),
}).strict();
