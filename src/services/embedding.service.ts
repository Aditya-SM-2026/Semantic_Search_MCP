import { pipeline } from "@huggingface/transformers";
import { env } from "../config/env";

export class EmbeddingService {
  private extractorPromise = pipeline(
    "feature-extraction",
    env.EMBEDDING_MODEL,
  );

  async embed(text: string): Promise<number[]> {
    const extractor = await this.extractorPromise;

    const output = await extractor(text, {
      pooling: "mean",
      normalize: true,
    });

    return Array.from(output.data as Float32Array);
  }
}