// One-off provisioning script: ensures the Qdrant collection exists with the
// correct vector dimension for the active embedding provider.
//
// Run this once (and whenever you switch EMBEDDING_PROVIDER/EMBEDDING_DIMENSION)
// BEFORE pointing Lambda at the cache. Lambda never calls createCollection.
//
//   bun run scripts/init-qdrant.ts
//
import { env } from "../src/config/env";
import { qdrant } from "../src/clients/qdrant.client";

const collection = env.VECTOR_COLLECTION;

console.log(`Qdrant URL: ${env.QDRANT_URL}`);
console.log(`Collection: ${collection}`);
console.log(`Embedding provider: ${env.EMBEDDING_PROVIDER}`);
console.log(`Vector dimension: ${env.EMBEDDING_DIMENSION}`);

const collections = await qdrant.getCollections();

const exists = collections.collections.some((c) => c.name === collection);

if (exists) {
  const info = await qdrant.getCollection(collection);

  const size = (info as { vectors?: { size?: number; config?: unknown } })
    ?.vectors?.size;

  if (size && size !== env.EMBEDDING_DIMENSION) {
    console.warn(
      `\nWARNING: existing collection has dimension ${size} but ` +
        `EMBEDDING_DIMENSION=${env.EMBEDDING_DIMENSION}. ` +
        `Recreate the collection if you switched embedding providers.\n`,
    );
  } else {
    console.log(`Collection already exists (dimension ${size}). Nothing to do.`);
  }
} else {
  await qdrant.createCollection(collection, {
    vectors: {
      size: env.EMBEDDING_DIMENSION,
      distance: "Cosine",
    },
  });

  console.log(`\nCollection "${collection}" created.`);
}

process.exit(0);