import type { LegalKeywordExtraction } from "./legal-keyword";
import type { IndianKanoonSearchResult } from "./indian-kanoon";

export interface CacheMetadata {
  hit: boolean;
  similarity?: number;
  hitCount?: number;
  cachedAt?: string;
  lastAccessed?: string;
}

export interface LegalResearchMetadata {
  provider: string;
  model: string;
  executionTimeMs: number;
  cache: CacheMetadata;
}

export interface LegalResearchResult {
  originalQuery: string;
  ai: LegalKeywordExtraction;
  results: IndianKanoonSearchResult;
  metadata: LegalResearchMetadata;
}
