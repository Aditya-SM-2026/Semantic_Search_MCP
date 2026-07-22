import { EmbeddingService } from "../services/embedding.service";

const embedding = new EmbeddingService();

const vector = await embedding.embed(
  "Someone stabbed my brother during a fight."
);

console.log(vector.length);

console.log(vector.slice(0, 10));