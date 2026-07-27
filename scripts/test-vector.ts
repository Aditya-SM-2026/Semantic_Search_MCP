// Local dev script: generate an embedding and inspect its dimension.
//
//   bun run scripts/test-vector.ts
//
import { EmbeddingService } from "../src/services/embedding.service";

const embedding = new EmbeddingService();

console.log("Generating embedding...\n");

const vector = await embedding.embed("Someone stabbed my brother during a fight.");

console.log("Dimension:", vector.length);

console.log(vector.slice(0, 10));