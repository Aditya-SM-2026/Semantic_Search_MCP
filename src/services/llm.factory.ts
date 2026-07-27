import { env } from "../config/env";
import { GeminiService } from "./gemini.service";
import { SharedLLMService } from "./sharedllm.service";
import type { LegalKeywordExtraction } from "../types/legal-keyword";

/**
 * Common surface every legal-keyword extraction provider implements.
 * Lets the research layer stay provider-agnostic.
 */
export interface LegalKeywordService {
  /** Model id used for extraction (surfaced in response metadata). */
  readonly model: string;

  extractLegalKeywords(query: string): Promise<LegalKeywordExtraction>;
}

/**
 * Returns the active LLM provider based on `LLM_PROVIDER`.
 *   "gemini"    -> Google Gemini (default)
 *   "sharedllm" -> OpenAI-compatible endpoint
 *
 * Both implement LegalKeywordService, so callers never branch.
 */
export function createLLMService(): LegalKeywordService {
  switch (env.LLM_PROVIDER) {
    case "sharedllm":
      return new SharedLLMService();

    case "gemini":
    default:
      return new GeminiService();
  }
}