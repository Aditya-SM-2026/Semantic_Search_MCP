import { env } from "../config/env";
import { GeminiService } from "./gemini.service";
import { SharedLLMService } from "./sharedllm.service";
import type { LegalKeywordService } from "./sharedllm.service";

export type { LegalKeywordService };

/**
 * Returns the active LLM provider based on `LLM_PROVIDER`.
 * Switching providers requires no code changes — only the env var:
 *   LLM_PROVIDER=gemini      -> Google Gemini via @google/genai
 *   LLM_PROVIDER=sharedllm   -> OpenAI-compatible SharedLLM gateway
 */
export function createLLMService(): LegalKeywordService {
  if (env.LLM_PROVIDER === "sharedllm") {
    return new SharedLLMService();
  }

  return new GeminiService();
}