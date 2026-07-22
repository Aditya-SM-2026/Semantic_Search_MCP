import { config } from "dotenv";
import { z } from "zod";

config();

const EnvSchema = z.object({
  GEMINI_API_KEY: z.string().default(""),
  INDIAN_KANOON_API_KEY: z.string().default(""),
  MODEL: z.string().default("gemini-2.5-flash"),
  QDRANT_URL: z.string().url(),
  VECTOR_COLLECTION: z.string().min(1),
  EMBEDDING_MODEL: z.string().min(1),
  CACHE_SIMILARITY_THRESHOLD: z.coerce.number().min(0).max(1),
});

export const env = EnvSchema.parse(process.env);
