import dotenv from "dotenv";
import { readJwtSecret } from "../security";

dotenv.config();

function integerEnv(value: string | undefined, fallback: number, name: string, min: number, max: number): number {
  if (value === undefined) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) throw new Error(`${name} must be an integer between ${min} and ${max}`);
  return parsed;
}

const isProduction = process.env.NODE_ENV === "production";
const databaseUrl = process.env.DATABASE_URL;
if (isProduction && !databaseUrl) throw new Error("DATABASE_URL is required in production");
if (isProduction && databaseUrl && !/^postgres(?:ql)?:\/\//i.test(databaseUrl)) throw new Error("DATABASE_URL must use PostgreSQL in production");
const clientOrigins = (process.env.CLIENT_ORIGIN || (isProduction ? "" : "http://localhost:5173")).split(",").map((origin) => origin.trim()).filter(Boolean);
if (isProduction && clientOrigins.length === 0) throw new Error("CLIENT_ORIGIN is required in production");
for (const origin of clientOrigins) {
  let parsed: URL;
  try { parsed = new URL(origin); } catch { throw new Error("CLIENT_ORIGIN must contain valid origins"); }
  if (parsed.origin !== origin || (isProduction && parsed.protocol !== "https:")) throw new Error("CLIENT_ORIGIN must contain origin-only HTTPS URLs in production");
}

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? "development",
  isProduction,
  port: integerEnv(process.env.PORT, 4000, "PORT", 1, 65_535),
  databaseUrl,
  jwtSecret: readJwtSecret(process.env),
  clientOrigins,
  openRouterApiKey: process.env.OPENROUTER_API_KEY || "",
  openRouterApiUrl: "https://openrouter.ai/api/v1/chat/completions",
  maxAiOutputTokens: integerEnv(process.env.MAX_AI_OUTPUT_TOKENS, 1024, "MAX_AI_OUTPUT_TOKENS", 128, 4096),
});
