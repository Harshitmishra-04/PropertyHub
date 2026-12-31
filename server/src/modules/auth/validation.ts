import { z } from "zod";

const email = z.string().trim().email().max(254);
export const signUpSchema = z.object({ name: z.string().trim().min(2).max(100), email, password: z.string().min(8).max(200) }).strict();
export const loginSchema = z.object({ email, password: z.string().min(1).max(200) }).strict();
