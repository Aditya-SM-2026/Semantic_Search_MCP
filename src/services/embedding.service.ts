import { env as transformersEnv, pipeline } from "@huggingface/transformers";

import { geminiClient } from "../clients/gemini.client";
import { env } from "../config/env";
import { logger } from "../utils/logger";

if (process.env.AWS_LAMBDA_FUNCTION_NAME) {
  transformersEnv.cacheDir = "/tmp/huggingface-transformers-cache";
}

// The pipeline() union return type is not directly callable across all members;
// narrow to just the feature-extraction call signature we use.
type FeatureExtractionFn = (
  text: string,
  options: { pooling: "mean"; normalize: boolean },
) => Promise<{ data: unknown }>;

export type GeminiEmbeddingResolution = {
  model: string;
  dimension: number;
};

export function resolveGeminiEmbeddingConfig(
  configuredModel: string,
  configuredDimension: number,
): GeminiEmbeddingResolution {
  if (configuredModel === "text-embedding-004") {
    return {
      model: "gemini-embedding-001",
      dimension: 3072,
    };
  }

  return {
    model: configuredModel,
    dimension: configuredDimension,
  };
}

/**
 * Produces a normalized embedding vector for a piece of text.
 *
 * The active provider is chosen via `EMBEDDING_PROVIDER`:
 *   - "local"  : runs a HuggingFace ONNX feature-extraction pipeline in-process.
 *                Default for local dev (no network, 384 dims with all-MiniLM-L6-v2).
 *   - "gemini" : calls Google Gemini's embeddings API. Recommended for Lambda
 *                (small package, fast cold start, 3072 dims with gemini-embedding-001).
 *
 * The vector dimension MUST match the Qdrant collection size (EMBEDDING_DIMENSION).
 */
export class EmbeddingService {
  // Lazy-init local ONNX pipeline (only created when actually used).
  private localPipelinePromise: Promise<FeatureExtractionFn> | null = null;

  async embed(text: string): Promise<number[]> {
    if (env.EMBEDDING_PROVIDER === "gemini") {
      return this.embedWithGemini(text);
    }

    return this.embedWithLocal(text);
  }

  private async embedWithLocal(text: string): Promise<number[]> {
    if (!this.localPipelinePromise) {
      logger.debug(
        { model: env.EMBEDDING_MODEL },
        "Initializing local embedding pipeline",
      );
      this.localPipelinePromise = pipeline(
        "feature-extraction",
        env.EMBEDDING_MODEL,
      ) as Promise<FeatureExtractionFn>;
    }

    const extractor = await this.localPipelinePromise;

    const output = await extractor(text, {
      pooling: "mean",
      normalize: true,
    });

    return Array.from(output.data as Float32Array);
  }

  private async embedWithGemini(text: string): Promise<number[]> {
    if (!geminiClient) {
      throw new Error("Gemini client is unavailable because GEMINI_API_KEY is missing.");
    }

    const { model, dimension } = resolveGeminiEmbeddingConfig(
      env.EMBEDDING_MODEL,
      env.EMBEDDING_DIMENSION,
    );

    const response = await geminiClient.models.embedContent({
      model,
      contents: text,
      config: {
        taskType: "RETRIEVAL_QUERY",
        outputDimensionality: dimension,
      },
    });

    const values = response.embeddings?.[0]?.values;

    if (!values || values.length === 0) {
      throw new Error("Gemini embeddings returned an empty vector.");
    }

    return values;
  }
}
