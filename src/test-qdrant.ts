import { VectorCacheService } from "./services/vector-cache.service";


const cache = new VectorCacheService();
await cache.initialize();
console.log("Done.");
