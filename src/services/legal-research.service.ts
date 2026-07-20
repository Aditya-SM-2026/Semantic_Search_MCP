import { performance } from "node:perf_hooks";

import { env } from "../config/env";
import { GeminiService } from "./gemini.service";
import { IndianKanoonService } from "./indian-kanoon.service";
import type { LegalResearchResult } from "../types/legal-research";
import { logger } from "../utils/logger";

export class LegalResearchService {
  private gemini = new GeminiService();
  private indianKanoon = new IndianKanoonService();

  async research(query: string): Promise<LegalResearchResult> {
    const start = performance.now();

    logger.info(
      { service: "LegalResearchService", input: query },
      "→ LegalResearchService: INPUT (user query from MCP tool)"
    );

    const ai = await this.gemini.extractLegalKeywords(query);

    logger.info(
      { service: "LegalResearchService", searchQuery: ai.searchQuery },
      "↳ LegalResearchService: passing Gemini-derived searchQuery to Indian Kanoon"
    );

    const results = await this.indianKanoon.search(ai.searchQuery);

    const end = performance.now();

    const result: LegalResearchResult = {
      originalQuery: query,

      ai,

      results,

      metadata: {
        provider: "Indian Kanoon",
        model: env.MODEL,
        executionTimeMs: Number((end - start).toFixed(2)),
      },
    };

    logger.info(
      {
        service: "LegalResearchService",
        executionTimeMs: result.metadata.executionTimeMs,
        documentCount: results.documents.length,
      },
      "← LegalResearchService: OUTPUT (assembled research result)"
    );

    return result;
  }
}