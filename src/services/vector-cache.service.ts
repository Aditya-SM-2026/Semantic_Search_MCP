import { randomUUID } from "node:crypto";
import type { CacheHit, CachedLegalSearch } from "../types/vector-cache";
import { qdrant } from "../clients/qdrant.client";
import { env } from "../config/env";
import { EmbeddingService } from "./embedding.service";
import type { LegalResearchResult } from "../types/legal-research";

export class VectorCacheService {
  private embedding = new EmbeddingService();

  async initialize() {
    const collections = await qdrant.getCollections();

    const exists = collections.collections.some(
      (c) => c.name === env.VECTOR_COLLECTION,
    );

    if (!exists) {
      await qdrant.createCollection(env.VECTOR_COLLECTION, {
        vectors: {
          size: 384,
          distance: "Cosine",
        },
      });

      console.log("Qdrant collection created.");
    }
  }

  async store(
    originalQuery: string,
    response: LegalResearchResult,
  ) {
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

    return await qdrant.search(env.VECTOR_COLLECTION, {
      vector,
      limit: 5,
      with_payload: true,
      with_vector: false,
    });
  }

  async findSimilar(query: string) {
  const matches = await this.search(query);

  console.log("================================");
  console.log("QDRANT MATCHES");
  console.log(JSON.stringify(matches, null, 2));
  console.log("================================\n");

  if (matches.length === 0) {
    return null;
  }

  const best = matches[0]!;

  console.log("Similarity:", best.score);

  if (!best || best.score < env.CACHE_SIMILARITY_THRESHOLD) {
    return null;
  }

  return best;
}
  async incrementHitCount(
    id: string | number,
    payload: CachedLegalSearch,
  ) {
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