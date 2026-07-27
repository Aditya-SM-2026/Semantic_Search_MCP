// Local dev script: store a dummy cache entry then search a similar query.
//
//   bun run scripts/test-cache.ts
//
import { VectorCacheService } from "../src/services/vector-cache.service";

const cache = new VectorCacheService();

await cache.initialize();

console.log("================================");
console.log("Storing First Query...");
console.log("================================");

await cache.store("Someone stabbed my brother during a fight.", {
  originalQuery: "Someone stabbed my brother during a fight.",

  ai: {
    keywords: ["stabbing", "dangerous weapon"],
    searchQuery: "stabbing dangerous weapon Section 324",
    reasoning: "Dummy",
    confidence: 0.95,
  },

  results: {
    totalResults: "10",
    documents: [],
  },

  metadata: {
    provider: "Indian Kanoon",
    model: "test",
    executionTimeMs: 100,
    cache: {
      hit: false,
    },
  },
});

console.log("\nStored Successfully.\n");

console.log("================================");
console.log("Searching Similar Query...");
console.log("================================");

const matches = await cache.search("A man attacked my brother with a knife.");

console.log(JSON.stringify(matches, null, 2));