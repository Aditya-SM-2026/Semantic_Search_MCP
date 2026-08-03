// Test 5: Land Dispute — "My neighbour is claiming ownership of my ancestral land using fake documents."
//
//   bun run scripts/test-two-pass-5-land-dispute.ts
//
// Compares: first pass (keywords only) vs second pass (keywords + extracted sections)

import { createLLMService } from "../src/services/llm.factory";
import { IndianKanoonService } from "../src/services/indian-kanoon.service";
import { extractSectionsFromDocuments } from "../src/utils/section-extractor";

const TEST_QUERY = "My neighbour is claiming ownership of my ancestral land using fake documents.";

console.log("=".repeat(80));
console.log("TEST 5: LAND DISPUTE / FAKE DOCUMENTS CASE");
console.log("=".repeat(80));
console.log(`\nUser Query: "${TEST_QUERY}"\n`);

// --- Step 1: Gemini extracts keywords (no sections in searchQuery) ---
console.log("─".repeat(80));
console.log("STEP 1: Gemini extracts keywords (sections NOT included in searchQuery)");
console.log("─".repeat(80));

const llm = createLLMService();
const ai = await llm.extractLegalKeywords(TEST_QUERY);

console.log(`\nKeywords: ${ai.keywords.join(", ")}`);
console.log(`Search Query (keywords only): ${ai.searchQuery}`);
console.log(`Confidence: ${ai.confidence}`);
console.log(`Reasoning: ${ai.reasoning}\n`);

// --- Step 2: First Indian Kanoon pass with keywords only ---
console.log("─".repeat(80));
console.log("STEP 2: FIRST PASS — Search Indian Kanoon with keywords only");
console.log("─".repeat(80));

const indianKanoon = new IndianKanoonService();
const firstPassResults = await indianKanoon.search(ai.searchQuery);

console.log(`\nTotal results available: ${firstPassResults.totalResults}`);
console.log(`Documents shown (first 10): ${firstPassResults.documents.length}\n`);

console.log("FIRST PASS RESULTS (keywords only):");
console.log("─".repeat(80));
firstPassResults.documents.forEach((doc, i) => {
  console.log(`  [${i + 1}] ${doc.title}`);
  console.log(`      Court: ${doc.court}`);
  console.log(`      Date: ${doc.publishDate}`);
  console.log(`      Headline: ${doc.headline.substring(0, 200)}`);
  console.log("");
});

// --- Step 3: Extract sections from real case headlines ---
console.log("─".repeat(80));
console.log("STEP 3: Extract sections from first pass result headlines");
console.log("─".repeat(80));

const extractedSections = extractSectionsFromDocuments(
  firstPassResults.documents,
);

if (extractedSections.length > 0) {
  console.log(`\nSections found in headlines: ${extractedSections.join(", ")}`);
} else {
  console.log("\nNo sections found in headlines.");
}
console.log("");

// --- Step 4: Second Indian Kanoon pass with enriched query ---
console.log("─".repeat(80));
console.log("STEP 4: SECOND PASS — Search Indian Kanoon with keywords + extracted sections");
console.log("─".repeat(80));

let enrichedQuery = ai.searchQuery;
if (extractedSections.length > 0) {
  enrichedQuery = `${ai.searchQuery} ${extractedSections.join(" ")}`;
}

console.log(`\nEnriched Search Query: ${enrichedQuery}\n`);

const secondPassResults = await indianKanoon.search(enrichedQuery);

console.log(`Total results available: ${secondPassResults.totalResults}`);
console.log(`Documents shown (first 10): ${secondPassResults.documents.length}\n`);

console.log("SECOND PASS RESULTS (keywords + extracted sections):");
console.log("─".repeat(80));
secondPassResults.documents.forEach((doc, i) => {
  console.log(`  [${i + 1}] ${doc.title}`);
  console.log(`      Court: ${doc.court}`);
  console.log(`      Date: ${doc.publishDate}`);
  console.log(`      Headline: ${doc.headline.substring(0, 200)}`);
  console.log("");
});

// --- Step 5: Comparison ---
console.log("=".repeat(80));
console.log("COMPARISON: First Pass vs Second Pass");
console.log("=".repeat(80));

const firstIds = new Set(firstPassResults.documents.map((d) => d.id));
const secondIds = new Set(secondPassResults.documents.map((d) => d.id));
const commonDocs = firstPassResults.documents.filter((d) => secondIds.has(d.id));
const onlyInFirst = firstPassResults.documents.filter((d) => !secondIds.has(d.id));
const onlyInSecond = secondPassResults.documents.filter((d) => !firstIds.has(d.id));

console.log(`\n  First Pass (keywords only):        ${firstPassResults.documents.length} documents shown`);
console.log(`  Second Pass (keywords + sections): ${secondPassResults.documents.length} documents shown`);
console.log(`  Documents appearing in BOTH:        ${commonDocs.length}`);
console.log(`  Documents ONLY in first pass:      ${onlyInFirst.length}`);
console.log(`  Documents ONLY in second pass:     ${onlyInSecond.length}`);
console.log(`  Sections extracted & added:         ${extractedSections.join(", ") || "none"}`);
console.log("");

if (onlyInSecond.length > 0) {
  console.log("NEW documents that appeared ONLY in second pass:");
  onlyInSecond.forEach((doc) => {
    console.log(`  → ${doc.title} [${doc.court}]`);
  });
  console.log("");
}

if (onlyInFirst.length > 0) {
  console.log("Documents LOST from first pass (not in second pass):");
  onlyInFirst.forEach((doc) => {
    console.log(`  → ${doc.title} [${doc.court}]`);
  });
  console.log("");
}

console.log("=".repeat(80));
console.log("TEST 5 COMPLETE");
console.log("=".repeat(80));
