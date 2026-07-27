import { performance } from "node:perf_hooks";

import { logger } from "../utils/logger";
import { createLLMService } from "./llm.factory";
import type { LegalKeywordService } from "./llm.factory";

import { IndianKanoonService } from "./indian-kanoon.service";
import { VectorCacheService } from "./vector-cache.service";

import type { CachedLegalSearch } from "../types/vector-cache";
import type { LegalResearchResult } from "../types/legal-research";

export class LegalResearchService {
  // Active LLM provider chosen via LLM_PROVIDER env (gemini | sharedllm).
  private llm: LegalKeywordService = createLLMService();

  private indianKanoon = new IndianKanoonService();

  private cache = new VectorCacheService();

  async research(query: string): Promise<LegalResearchResult> {
    const cached = await this.cache.findSimilar(query);

    if (cached) {
      const payload = cached.payload as CachedLegalSearch;

      await this.cache.incrementHitCount(cached.id, payload);

      logger.info({
        event: "CACHE_HIT",
        similarity: Number(cached.score.toFixed(3)),
        incomingQuery: query,
        matchedQuery: payload.originalQuery,
        hitCount: payload.metadata.hitCount + 1,
      });

      return {
        ...payload.response,

        originalQuery: query,

        metadata: {
          ...payload.response.metadata,

          // Preserve the provider/model that originally produced this cache entry.
          model: payload.response.metadata.model,

          cache: {
            hit: true,
            similarity: Number(cached.score.toFixed(3)),
            hitCount: payload.metadata.hitCount + 1,
            cachedAt: payload.metadata.createdAt,
            lastAccessed: new Date().toISOString(),
          },
        },
      };
    }

    logger.info({
      event: "CACHE_MISS",
      query,
    });

    const start = performance.now();

    const ai = await this.llm.extractLegalKeywords(query);

    const results = await this.indianKanoon.search(ai.searchQuery);

    const end = performance.now();

    const response: LegalResearchResult = {
      originalQuery: query,

      ai,

      results,

      metadata: {
        provider: "Indian Kanoon",
        // Report the model that actually performed the extraction.
        model: this.llm.model,
        executionTimeMs: Number((end - start).toFixed(2)),

        cache: {
          hit: false,
        },
      },
    };

    await this.cache.store(query, response);

    logger.info({
      event: "CACHE_STORE",
      query,
      totalResults: results.documents.length,
      searchQuery: ai.searchQuery,
    });

    return response;
  }
}