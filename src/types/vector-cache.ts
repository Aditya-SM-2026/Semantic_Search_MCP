import type { LegalResearchResult } from "./legal-research";

export interface CachedLegalSearch extends Record<string, unknown> {
  id: string;

  originalQuery: string;

  embeddingModel: string;

  response: LegalResearchResult;

  metadata: {
    createdAt: string;
    lastAccessed: string;
    hitCount: number;
  };
}

export interface CacheHit {
  id: string | number;
  score: number;
  payload: CachedLegalSearch;
}