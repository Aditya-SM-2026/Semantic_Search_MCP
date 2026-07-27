import { QdrantClient } from "@qdrant/js-client-rest";
import { env } from "../config/env";

export const qdrant = new QdrantClient({
  url: env.QDRANT_URL,
  // Qdrant Cloud (and any secured instance) requires an API key.
  // Empty locally where the docker instance has no auth.
  apiKey: env.QDRANT_API_KEY || undefined,
});