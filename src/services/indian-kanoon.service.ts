import { IndianKanoonClient } from "../clients/indian-kanoon.client";
import { IndianKanoonMapper } from "../mapper/indian-kanoon.mapper";
import { logger } from "../utils/logger";

export class IndianKanoonService {
  private client = new IndianKanoonClient();

  async search(query: string) {
    logger.info(
      { service: "IndianKanoonService", input: query },
      "→ IndianKanoonService: INPUT (search query, derived from Gemini output)"
    );

    const raw = await this.client.search(query);

    logger.info(
      { service: "IndianKanoonService", raw },
      "← IndianKanoonService: received raw response from Indian Kanoon API"
    );

    const mapped = IndianKanoonMapper.map(raw);

    logger.info(
      { service: "IndianKanoonService", documentCount: mapped.documents.length },
      "← IndianKanoonService: OUTPUT (mapped legal cases)"
    );

    return mapped;
  }
}