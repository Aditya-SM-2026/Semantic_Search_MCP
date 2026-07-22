import { IndianKanoonClient } from "../clients/indian-kanoon.client";
import { IndianKanoonMapper } from "../mapper/indian-kanoon.mapper";

export class IndianKanoonService {
  private client = new IndianKanoonClient();

  async search(query: string) {
    const raw = await this.client.search(query);

    const mapped = IndianKanoonMapper.map(raw);

    return mapped;
  }
}