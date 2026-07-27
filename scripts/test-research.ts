// Local dev script: run a full legal-research pipeline end to end.
//
//   bun run scripts/test-research.ts
//
import { LegalResearchService } from "../src/services/legal-research.service";

const service = new LegalResearchService();

const result = await service.research(
  "Someone forged my signature and sold my land without my knowledge:",
);

console.log(JSON.stringify(result, null, 2));