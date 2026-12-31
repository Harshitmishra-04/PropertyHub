import type { z } from "zod";
import type { aiChatSchema } from "./validation";
import { AppError } from "../../utils/appError";
type ChatInput = z.infer<typeof aiChatSchema>;
export class AiService {
  constructor(private readonly apiKey: string, private readonly url: string, private readonly referer: string, private readonly maxTokens: number) {}
  async chat(input: ChatInput) {
    if (!this.apiKey) throw new AppError(503, "AI service is not configured");
    const response = await fetch(this.url, { method: "POST", headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json", "HTTP-Referer": this.referer, "X-Title": "PropertyHub" }, body: JSON.stringify({ model: input.model?.trim() || "openai/gpt-4o-mini", messages: input.messages, max_tokens: this.maxTokens }) });
    if (!response.ok) {
      if (response.status === 402) throw new AppError(402, "OpenRouter credits are too low for this request (or add credits). The server now caps output tokens — try again after redeploy.");
      console.error("OpenRouter request failed with status", response.status);
      throw new AppError(502, "AI provider error");
    }
    const data: unknown = await response.json();
    const choices = typeof data === "object" && data !== null && "choices" in data ? data.choices : undefined;
    const first = Array.isArray(choices) ? choices[0] : undefined;
    const message = typeof first === "object" && first !== null && "message" in first ? first.message : undefined;
    const content = typeof message === "object" && message !== null && "content" in message && typeof message.content === "string" ? message.content : "";
    return { content };
  }
}
