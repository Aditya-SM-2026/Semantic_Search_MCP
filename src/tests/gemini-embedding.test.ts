import { describe, expect, test } from "bun:test";

import { resolveGeminiEmbeddingConfig } from "../services/embedding.service";

describe("resolveGeminiEmbeddingConfig", () => {
  test("maps the legacy embedding model to a supported Gemini model", () => {
    expect(resolveGeminiEmbeddingConfig("text-embedding-004", 768)).toEqual({
      model: "gemini-embedding-001",
      dimension: 3072,
    });
  });

  test("preserves a supported embedding model and its dimension", () => {
    expect(resolveGeminiEmbeddingConfig("gemini-embedding-001", 3072)).toEqual({
      model: "gemini-embedding-001",
      dimension: 3072,
    });
  });
});
