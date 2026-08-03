// Test script: verifies the two-pass Indian Kanoon search flow.
//
//   bun run scripts/test-two-pass-search.ts
//
// Flow tested:
//   1. Gemini extracts keywords (NO section numbers in searchQuery)
//   2. First Indian Kanoon pass with keywords only
//   3. Sections extracted from real case headlines
//   4. Second Indian Kanoon pass with keywords + real sections
//   5. Cache stores the final (second pass) results
//
// Also tests:
//   - Cache hit returns cached results (second pass results)
//   - Section extractor regex works correctly

import { LegalResearchService } from "../src/services/legal-research.service";
import { extractSectionsFromDocuments } from "../src/utils/section-extractor";
import type { IndianKanoonDocument } from "../src/types/indian-kanoon";

const TEST_QUERY = "Someone forged my signature on my property papers.";

console.log("=".repeat(60));
console.log("TEST: Two-Pass Search Flow");
console.log("=".repeat(60));
console.log(`\nQuery: "${TEST_QUERY}"\n`);

// --- Test 1: Section extractor regex ---
console.log("-".repeat(40));
console.log("Test 1: Section extractor regex");
console.log("-".repeat(40));

const mockDocs: IndianKanoonDocument[] = [
  {
    id: 1,
    title: "Case about forgery",
    court: "Supreme Court",
    publishDate: "2024-01-01",
    headline:
      "The appellant was convicted under Section 467 IPC and Section 471 IPC for forgery of valuable security.",
  },
  {
    id: 2,
    title: "Cheating case",
    court: "High Court",
    publishDate: "2024-02-01",
    headline:
      "Accused charged under S. 420 IPC and Section 120B for criminal conspiracy.",
  },
  {
    id: 3,
    title: "Property dispute",
    court: "High Court",
    publishDate: "2024-03-01",
    headline:
      "Sec 465 IPC applied for forgery of property documents. Also Section 468 IPC.",
  },
];

const extracted = extractSectionsFromDocuments(mockDocs);
console.log("Extracted sections:", extracted);

const expectedSections = [
  "Section 120B",
  "Section 420",
  "Section 465",
  "Section 467",
  "Section 468",
  "Section 471",
];

const allMatch = expectedSections.every((s) => extracted.includes(s));
console.log(`All expected sections found: ${allMatch ? "✅ PASS" : "❌ FAIL"}`);

if (extracted.length === expectedSections.length) {
  console.log("No extra sections: ✅ PASS");
} else {
  console.log(
    `Extra sections detected (${extracted.length} vs ${expectedSections.length}): ❌ FAIL`,
  );
}

// --- Test 2: Full pipeline ---
console.log("\n" + "-".repeat(40));
console.log("Test 2: Full pipeline (first pass → extract → second pass)");
console.log("-".repeat(40));

const service = new LegalResearchService();
const result = await service.research(TEST_QUERY);

console.log(`\nSearch Query: ${result.ai.searchQuery}`);
console.log(`Confidence: ${result.ai.confidence}`);
console.log(`Total Results: ${result.results.totalResults}`);
console.log(`Documents returned: ${result.results.documents.length}`);
console.log(`Cache hit: ${result.metadata.cache.hit}`);
console.log(`Execution time: ${result.metadata.executionTimeMs}ms`);

// Verify searchQuery contains section numbers (from second pass enrichment)
const hasSections = /Section\s+\d+/i.test(result.ai.searchQuery);
console.log(`\nSearch query has section numbers: ${hasSections ? "✅ PASS (enriched)" : "⚠️  No sections found in headlines"}`);

// Verify keywords array has sections (Gemini still extracts them)
const keywordsHaveSections = result.ai.keywords.some((k) =>
  /Section\s+\d+/i.test(k),
);
console.log(
  `Keywords array has sections: ${keywordsHaveSections ? "✅ PASS" : "⚠️  No sections in keywords"}`,
);

// --- Test 3: Cache hit returns same enriched query ---
console.log("\n" + "-".repeat(40));
console.log("Test 3: Cache hit verification");
console.log("-".repeat(40));

const cachedResult = await service.research(TEST_QUERY);
console.log(`Cache hit: ${cachedResult.metadata.cache.hit ? "✅ PASS" : "❌ FAIL"}`);
console.log(
  `Search query matches: ${cachedResult.ai.searchQuery === result.ai.searchQuery ? "✅ PASS" : "❌ FAIL"}`,
);
console.log(
  `Document count matches: ${cachedResult.results.documents.length === result.results.documents.length ? "✅ PASS" : "❌ FAIL"}`,
);

console.log("\n" + "=".repeat(60));
console.log("TEST COMPLETE");
console.log("=".repeat(60));
