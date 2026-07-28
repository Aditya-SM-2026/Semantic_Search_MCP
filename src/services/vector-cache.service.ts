import { randomUUID } from "node:crypto";
import type { CacheHit, CachedLegalSearch } from "../types/vector-cache";
import { qdrant } from "../clients/qdrant.client";
import { env } from "../config/env";
import { EmbeddingService } from "./embedding.service";
import type { LegalResearchResult } from "../types/legal-research";
import { logger } from "../utils/logger";

export class VectorCacheService {
  private embedding = new EmbeddingService();

  // Guards one-time collection creation so repeated calls are cheap and so a
  // transient Qdrant outage during cold start never crashes the process.
  private initialized = false;

  async initialize() {
    if (this.initialized) {
      return;
    }

    try {
      const collections = await qdrant.getCollections();

      const exists = collections.collections.some(
        (c) => c.name === env.VECTOR_COLLECTION,
      );

      if (!exists) {
        await qdrant.createCollection(env.VECTOR_COLLECTION, {
          vectors: {
            // Must match the active embedding model's output length.
            size: env.EMBEDDING_DIMENSION,
            distance: "Cosine",
          },
        });

        logger.info(
          { collection: env.VECTOR_COLLECTION, dimension: env.EMBEDDING_DIMENSION },
          "Qdrant collection created.",
        );
      }

      this.initialized = true;
    } catch (error) {
      // Don't crash boot / Lambda init if Qdrant is briefly unreachable.
      // The first cache op will simply miss; creation is retried on next boot.
      logger.warn(
        { err: (error as Error).message },
        "Qdrant initialize() failed; cache will be unavailable until next cold start.",
      );
    }
  }

  async store(originalQuery: string, response: LegalResearchResult) {
    const vector = await this.embedding.embed(originalQuery);

    const payload: CachedLegalSearch = {
      id: randomUUID(),

      originalQuery,

      embeddingModel: env.EMBEDDING_MODEL,

      response,

      metadata: {
        createdAt: new Date().toISOString(),
        lastAccessed: new Date().toISOString(),
        hitCount: 0,
      },
    };

    await qdrant.upsert(env.VECTOR_COLLECTION, {
      wait: true,
      points: [
        {
          id: payload.id,
          vector,
          payload: payload as Record<string, unknown>,
        },
      ],
    });

    return payload;
  }

  async search(query: string) {
    const vector = await this.embedding.embed(query);

    try {
      return await qdrant.search(env.VECTOR_COLLECTION, {
        vector,
        limit: 5,
        with_payload: true,
        with_vector: false,
      });
    } catch (error) {
      const message = (error as Error).message ?? "";

      // Qdrant rejects vectors whose dimension does not match the collection.
      // Detect this and log the mismatch clearly so the fix is obvious.
      if (message.includes("Vector dimension error")) {
        const collectionInfo = await qdrant
          .getCollection(env.VECTOR_COLLECTION)
          .catch(() => null);

        const actualSize = (collectionInfo as { vectors?: { size?: number } } | null)
          ?.vectors?.size;

        logger.error(
          {
            collection: env.VECTOR_COLLECTION,
            configuredDimension: env.EMBEDDING_DIMENSION,
            actualCollectionDimension: actualSize ?? "unknown",
            embeddingModel: env.EMBEDDING_MODEL,
            embeddingProvider: env.EMBEDDING_PROVIDER,
          },
          "Qdrant vector dimension mismatch. The configured EMBEDDING_DIMENSION does not match the Qdrant collection size. Recreate the collection with bun run scripts/init-qdrant.ts --force",
        );
      }

      throw error;
    }
  }

  async findSimilar(query: string) {
    const matches = await this.search(query);

    if (matches.length === 0) {
      return null;
    }

    const best = matches[0]!;

    logger.debug(
      {
        matchCount: matches.length,
        bestScore: best.score,
        threshold: env.CACHE_SIMILARITY_THRESHOLD,
      },
      "Qdrant similarity search completed",
    );

    if (!best || best.score < env.CACHE_SIMILARITY_THRESHOLD) {
      return null;
    }

    return best;
  }

  async incrementHitCount(id: string | number, payload: CachedLegalSearch) {
    payload.metadata.hitCount += 1;
    payload.metadata.lastAccessed = new Date().toISOString();

    await qdrant.setPayload(env.VECTOR_COLLECTION, {
      points: [id],

      payload: {
        metadata: payload.metadata,
      },
    });
  }
}