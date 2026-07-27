// Local dev script: exercise the SharedLLM provider directly.
//
//   LLM_PROVIDER=sharedllm bun run scripts/test-sharedllm.ts
//
import { SharedLLMService } from "../src/services/sharedllm.service";

const service = new SharedLLMService();

const result = await service.extractLegalKeywords(
  "Someone stabbed my brother during a fight.",
);

console.log(JSON.stringify(result, null, 2));