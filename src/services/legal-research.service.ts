import { performance } from "node:perf_hooks";

import { logger } from "../utils/logger";
import { env } from "../config/env";
import { GeminiService } from "./gemini.service";
import { IndianKanoonService } from "./indian-kanoon.service";
import { VectorCacheService } from "./vector-cache.service";

import type { CachedLegalSearch } from "../types/vector-cache";
import type { LegalResearchResult } from "../types/legal-research";

export class LegalResearchService {
  private gemini = new GeminiService();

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

    const ai = await this.gemini.extractLegalKeywords(query);

    const results = await this.indianKanoon.search(ai.searchQuery);

    const end = performance.now();

    const response: LegalResearchResult = {
      originalQuery: query,

      ai,

      results,

      metadata: {
        provider: "Indian Kanoon",
        model: env.MODEL,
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