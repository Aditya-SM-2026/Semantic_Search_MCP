import { performance } from "node:perf_hooks";

import { env } from "../config/env";
import { GeminiService } from "./gemini.service";
import { IndianKanoonService } from "./indian-kanoon.service";
import type { LegalResearchResult } from "../types/legal-research";

export class LegalResearchService {
  private gemini = new GeminiService();
  private indianKanoon = new IndianKanoonService();

  async research(query: string): Promise<LegalResearchResult> {
    const start = performance.now();

    const ai = await this.gemini.extractLegalKeywords(query);

    const results = await this.indianKanoon.search(ai.searchQuery);

    const end = performance.now();

    return {
      originalQuery: query,

      ai,

      results,

      metadata: {
        provider: "Indian Kanoon",
        model: env.MODEL,
        executionTimeMs: Number((end - start).toFixed(2)),
      },
    };
  }
}