import { performance } from "node:perf_hooks";

import { logger } from "../utils/logger";
import { createLLMService } from "./llm.factory";
import type { LegalKeywordService } from "./sharedllm.service";

import { IndianKanoonService } from "./indian-kanoon.service";
import { VectorCacheService } from "./vector-cache.service";
import { extractSectionsFromDocuments } from "../utils/section-extractor";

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

    // --- Step 1: Gemini extracts keywords (no section numbers in searchQuery) ---
    const ai = await this.llm.extractLegalKeywords(query);

    // --- Step 2: First Indian Kanoon pass with keywords only ---
    const firstPassResults = await this.indianKanoon.search(ai.searchQuery);

    // --- Step 3: Extract sections from real case headlines ---
    const extractedSections = extractSectionsFromDocuments(
      firstPassResults.documents,
    );

    // --- Step 4: Second Indian Kanoon pass with enriched query (keywords + real sections) ---
    let finalResults = firstPassResults;
    let enrichedQuery = ai.searchQuery;

    if (extractedSections.length > 0 && firstPassResults.documents.length > 0) {
      enrichedQuery = `${ai.searchQuery} ${extractedSections.join(" ")}`;

      logger.info({
        event: "SECOND_PASS_SEARCH",
        extractedSections,
        enrichedQuery,
        firstPassDocumentCount: firstPassResults.documents.length,
      });

      finalResults = await this.indianKanoon.search(enrichedQuery);
    }

    const end = performance.now();

    // Update the searchQuery in the AI response to reflect what was actually searched
    const aiWithEnrichedQuery = {
      ...ai,
      searchQuery: enrichedQuery,
    };

    const response: LegalResearchResult = {
      originalQuery: query,

      ai: aiWithEnrichedQuery,

      results: finalResults,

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

    // Cache the final (second pass) results
    await this.cache.store(query, response);

    logger.info({
      event: "CACHE_STORE",
      query,
      totalResults: finalResults.documents.length,
      searchQuery: enrichedQuery,
      extractedSections,
    });

    return response;
  }
}