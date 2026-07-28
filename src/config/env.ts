import { config } from "dotenv";
import { z } from "zod";

config();

const defaultEmbeddingProvider = process.env.EMBEDDING_PROVIDER ?? "local";
const defaultEmbeddingModel =
  defaultEmbeddingProvider === "gemini"
    ? "gemini-embedding-001"
    : "Xenova/all-MiniLM-L6-v2";
const defaultEmbeddingDimension =
  defaultEmbeddingProvider === "gemini" ? 3072 : 384;

const EnvSchema = z.object({
  // --- LLM provider (keyword extraction) ---
  GEMINI_API_KEY: z.string().default(""),
  INDIAN_KANOON_API_KEY: z.string().default(""),

  MODEL: z.string().default("gemini-2.5-flash"),

  // Which LLM provider performs the legal-keyword extraction.
  // "gemini"  -> Google Gemini via @google/genai
  // "sharedllm" -> OpenAI-compatible endpoint (SHAREDLLM_*)
  LLM_PROVIDER: z.enum(["gemini", "sharedllm"]).default("gemini"),

  // SharedLLM (OpenAI-compatible) config
  SHAREDLLM_KEY: z.string().default(""),
  SHAREDLLM_MODEL: z.string().default("qwen3-235b-a22b-instruct-2507"),
  SHAREDLLM_BASE_URL: z
    .string()
    .url()
    .default("https://api.sharedllm.com/openai/v1"),

  // --- Embeddings (for the vector cache) ---
  // "local"  -> @huggingface/transformers ONNX in-process (default; no network)
  // "gemini" -> Google Gemini embeddings API (recommended for Lambda)
  EMBEDDING_PROVIDER: z.enum(["local", "gemini"]).default("local"),

  // Model id used by the active embedding provider.
  // local: a HuggingFace ONNX model name (default all-MiniLM-L6-v2 -> 384 dims)
  // gemini: a Gemini embeddings model id (e.g. gemini-embedding-001 -> 3072 dims)
  EMBEDDING_MODEL: z
    .string()
    .min(1)
    .default(defaultEmbeddingModel),

  // The dimension MUST match the chosen embedding model + the Qdrant collection.
  // local HF model (all-MiniLM-L6-v2 etc.) = 384
  // Gemini gemini-embedding-001 = 3072
  EMBEDDING_DIMENSION: z.coerce.number().int().positive().default(defaultEmbeddingDimension),

  // --- Vector store (Qdrant) ---
  // Default to the local docker instance so importing env never crashes locally.
  QDRANT_URL: z.string().url().default("http://localhost:6333"),
  QDRANT_API_KEY: z.string().default(""),

  VECTOR_COLLECTION: z.string().min(1).default("legal_cases"),

  CACHE_SIMILARITY_THRESHOLD: z.coerce.number().min(0).max(1).default(0.85),

  // --- MCP transport ---
  // "stdio"       -> local MCP Inspector / stdio clients
  // "http"        -> local Bun.serve dev server
  // "aws-lambda"  -> AWS Lambda handler (no long-running server)
  MCP_TRANSPORT: z.enum(["stdio", "http", "aws-lambda"]).default("stdio"),

  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().default(3000),
});

export const env = EnvSchema.parse(process.env);