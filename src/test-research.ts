import { LegalResearchService } from "./services/legal-research.service";

const service = new LegalResearchService();

const result = await service.research(
  "Someone forged my signature and sold my land without my knowledge:"
);

console.log(JSON.stringify(result, null, 2));