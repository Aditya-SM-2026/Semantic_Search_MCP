import { env } from "../config/env";
import { GeminiService } from "./gemini.service";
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
 * Only Gemini is supported in the current runtime.
 */
export function createLLMService(): LegalKeywordService {
  return new GeminiService();
}