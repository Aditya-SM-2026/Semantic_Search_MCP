import { geminiClient } from "../clients/gemini.client";
import { GEMINI_MODEL } from "../constants/models";
import { LEGAL_KEYWORD_PROMPT } from "../prompts/legal-keywords.prompt.ts";
import type { LegalKeywordExtraction } from "../types/legal-keyword";
import { parseGeminiJson } from "../utils/json";

export class GeminiService {
  /** Model id used for keyword extraction (reported in response metadata). */
  readonly model = GEMINI_MODEL;

  async extractLegalKeywords(query: string): Promise<LegalKeywordExtraction> {
    if (!geminiClient) {
      throw new Error("Gemini client is unavailable because GEMINI_API_KEY is missing.");
    }

    const prompt = `
${LEGAL_KEYWORD_PROMPT}

User Statement:

${query}
`;

    const response = await geminiClient.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
    });

    const text = response.text;

    if (!text) {
      throw new Error("Gemini returned an empty response.");
    }

    try {
      const parsed = parseGeminiJson<LegalKeywordExtraction>(text);
      return parsed;
    } catch (error) {
      throw new Error(`Failed to parse Gemini response.\n\nResponse:\n${text}`);
    }
  }
}