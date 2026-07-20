import type  { LegalKeywordExtraction } from "./legal-keyword";
import type  { IndianKanoonSearchResult } from "./indian-kanoon";

export interface LegalResearchMetadata {
  provider: string;
  model: string;
  executionTimeMs: number;
}

export interface LegalResearchResult {
  originalQuery: string;
  ai: LegalKeywordExtraction;
  results: IndianKanoonSearchResult;
  metadata: LegalResearchMetadata;
}