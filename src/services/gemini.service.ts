import { geminiClient } from "../clients/gemini.client";
import { GEMINI_MODEL } from "../constants/models";
import { LEGAL_KEYWORD_PROMPT } from "../prompts/legal-keywords.prompt.ts";
import type { LegalKeywordExtraction } from "../types/legal-keyword";
import { logger } from "../utils/logger";
import { parseGeminiJson } from "../utils/json";

export class GeminiService {
  async extractLegalKeywords(query: string): Promise<LegalKeywordExtraction> {
    const prompt = `
${LEGAL_KEYWORD_PROMPT}

User Statement:

${query}
`;

    logger.info(
      { service: "GeminiService", model: GEMINI_MODEL },
      "→ GeminiService: sending request to Google Gemini (legal keyword extraction)"
    );
    logger.info(
      { service: "GeminiService", input: query },
      "→ GeminiService: INPUT (user statement)"
    );
    logger.debug(
      { service: "GeminiService", prompt },
      "→ GeminiService: full prompt sent to Gemini"
    );

    const response = await geminiClient.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
    });

    const text = response.text;

    logger.info(
      { service: "GeminiService", responsePreview: text?.slice(0, 500) },
      "← GeminiService: received raw response from Google Gemini"
    );

    if (!text) {
      logger.error(
        { service: "GeminiService" },
        "✗ GeminiService: Gemini returned an empty response"
      );
      throw new Error("Gemini returned an empty response.");
    }

    try {
      const parsed = parseGeminiJson<LegalKeywordExtraction>(text);
      logger.info(
        { service: "GeminiService", output: parsed },
        "← GeminiService: OUTPUT (parsed legal keywords)"
      );
      return parsed;
    } catch (error) {
      logger.error(
        { service: "GeminiService", raw: text },
        "✗ GeminiService: failed to parse Gemini response"
      );
      throw new Error(`Failed to parse Gemini response.\n\nResponse:\n${text}`);
    }
  }
}