// Local dev script: exercise cache miss -> store -> cache hit across two queries.
//
//   bun run scripts/test-cache-flow.ts
//
import { LegalResearchService } from "../src/services/legal-research.service";

const service = new LegalResearchService();

console.log("========================================");
console.log("QUERY 1");
console.log("========================================");

const result1 = await service.research(
  "Someone transferred all the money from my bank account without my permission.",
);

console.log(result1.metadata);

console.log("\n========================================");
console.log("QUERY 2");
console.log("========================================");

const result2 = await service.research(
  "A hacker emptied my bank account through online banking.",
);

console.log(result2.metadata);