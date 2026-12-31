import type { z } from "zod";
import type { aiChatSchema } from "./validation";
import { AppError } from "../../utils/appError";
import { logger } from "../../utils/logger";
type ChatInput = z.infer<typeof aiChatSchema>;

function failureCategory(status: number): string {
  if (status === 401) return "provider_auth";
  if (status === 402) return "billing_or_credits";
  if (status === 403) return "provider_forbidden";
  if (status === 404) return "model_or_endpoint_not_found";
  if (status === 408) return "provider_timeout";
  if (status === 429) return "rate_limited";
  if (status >= 500) return "provider_unavailable";
  return "provider_rejected";
}

export class AiService {
  constructor(private readonly apiKey: string, private readonly url: string, private readonly referer: string, private readonly maxTokens: number) {}
  async chat(input: ChatInput, requestId?: string) {
    if (!this.apiKey) {
      logger.error("ai_provider_failure", { requestId, provider: "openrouter", category: "missing_api_key", upstreamStatus: null });
      throw new AppError(503, "AI service is not configured");
    }
    let response: Response;
    try {
      response = await fetch(this.url, { method: "POST", headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json", "HTTP-Referer": this.referer, "X-Title": "PropertyHub" }, body: JSON.stringify({ model: input.model?.trim() || "openai/gpt-4o-mini", messages: input.messages, max_tokens: this.maxTokens }) });
    } catch {
      logger.error("ai_provider_failure", { requestId, provider: "openrouter", category: "network_error", upstreamStatus: null });
      throw new AppError(502, "AI provider unavailable");
    }
    if (!response.ok) {
      const category = failureCategory(response.status);
      logger.error("ai_provider_failure", { requestId, provider: "openrouter", category, upstreamStatus: response.status });
      if (response.status === 402) throw new AppError(402, "The AI provider cannot process this request because of a billing or credit restriction.");
      throw new AppError(502, "AI provider error");
    }
    let data: unknown;
    try {
      data = await response.json();
    } catch {
      logger.error("ai_provider_failure", { requestId, provider: "openrouter", category: "invalid_provider_response", upstreamStatus: response.status });
      throw new AppError(502, "AI provider returned an invalid response");
    }
    const choices = typeof data === "object" && data !== null && "choices" in data ? data.choices : undefined;
    const first = Array.isArray(choices) ? choices[0] : undefined;
    const message = typeof first === "object" && first !== null && "message" in first ? first.message : undefined;
    const content = typeof message === "object" && message !== null && "content" in message && typeof message.content === "string" ? message.content : "";
    return { content };
  }
}
