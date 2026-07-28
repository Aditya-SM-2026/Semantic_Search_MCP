// One-off provisioning script: ensures the Qdrant collection exists with the
// correct vector dimension for the active embedding provider.
//
// Run this once (and whenever you switch EMBEDDING_PROVIDER/EMBEDDING_DIMENSION)
// BEFORE pointing Lambda at the cache. Lambda never calls createCollection.
//
//   bun run scripts/init-qdrant.ts
//
// If the collection already exists with the wrong dimension, add --force to
// delete and recreate it (useful when AWS Lambda env vars are the source of
// truth and the collection was previously created with the wrong size):
//
//   bun run scripts/init-qdrant.ts --force
//
import { env } from "../src/config/env";
import { qdrant } from "../src/clients/qdrant.client";

const collection = env.VECTOR_COLLECTION;
const forceRecreate = process.argv.includes("--force");

console.log(`Qdrant URL: ${env.QDRANT_URL}`);
console.log(`Collection: ${collection}`);
console.log(`Embedding provider: ${env.EMBEDDING_PROVIDER}`);
console.log(`Vector dimension: ${env.EMBEDDING_DIMENSION}`);
console.log(`Force recreate: ${forceRecreate}`);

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
        `AWS Lambda env vars are the source of truth for this project.`,
    );

    if (forceRecreate) {
      console.warn(
        `Deleting collection "${collection}" so it can be recreated at dimension ${env.EMBEDDING_DIMENSION}...`,
      );
      await qdrant.deleteCollection(collection);
      console.log(`Collection "${collection}" deleted.`);
    } else {
      console.log(
        `Run with --force to recreate the collection at dimension ${env.EMBEDDING_DIMENSION}.`,
      );
      process.exit(1);
    }
  } else {
    console.log(`Collection already exists (dimension ${size}). Nothing to do.`);
    process.exit(0);
  }
}

await qdrant.createCollection(collection, {
  vectors: {
    size: env.EMBEDDING_DIMENSION,
    distance: "Cosine",
  },
});

console.log(`\nCollection "${collection}" created at dimension ${env.EMBEDDING_DIMENSION}.`);
process.exit(0);
