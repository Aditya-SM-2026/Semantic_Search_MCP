import { LegalResearchService } from "./services/legal-research.service";

const service = new LegalResearchService();

const result = await service.research(
  "Someone stabbed my brother during a fight.  "
);

console.log(JSON.stringify(result, null, 2));