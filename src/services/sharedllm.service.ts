import { sharedLLMClient } from "../clients/sharedllm.client";

import { LEGAL_KEYWORD_PROMPT } from "../prompts/legal-keywords.prompt";
import type { LegalKeywordExtraction } from "../types/legal-keyword";

import { parseGeminiJson } from "../utils/json";

import { env } from "../config/env";

/**
 * Common surface every legal-keyword extraction provider implements.
 * Lets the research layer stay provider-agnostic.
 */
export interface LegalKeywordService {
  /** Model id used for extraction (surfaced in response metadata). */
  readonly model: string;

  extractLegalKeywords(query: string): Promise<LegalKeywordExtraction>;
}

export class SharedLLMService implements LegalKeywordService {
  /** Model id used for keyword extraction (reported in response metadata). */
  readonly model = env.SHAREDLLM_MODEL;

  async extractLegalKeywords(
    query: string,
  ): Promise<LegalKeywordExtraction> {
    if (!sharedLLMClient) {
      throw new Error(
        "SharedLLM client is unavailable because SHAREDLLM_KEY is missing.",
      );
    }

    const prompt = `
${LEGAL_KEYWORD_PROMPT}

User Statement:

${query}
`;

    const response = await sharedLLMClient.chat.completions.create({
      model: env.SHAREDLLM_MODEL,

      temperature: 0,

      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    const text = response.choices[0]?.message?.content;

    if (!text) {
      throw new Error("SharedLLM returned an empty response.");
    }

    try {
      const parsed = parseGeminiJson<LegalKeywordExtraction>(text);

      return parsed;
    } catch {
      throw new Error(
        `Failed to parse SharedLLM response.\n\nResponse:\n${text}`,
      );
    }
  }
}