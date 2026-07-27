// Local dev script: verify the Qdrant collection initializes.
//
//   bun run scripts/test-qdrant.ts
//
import { VectorCacheService } from "../src/services/vector-cache.service";

const cache = new VectorCacheService();
await cache.initialize();
console.log("Done.");