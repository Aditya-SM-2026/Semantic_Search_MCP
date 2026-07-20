import { env } from "../config/env";
import { logger } from "../utils/logger";

export class IndianKanoonClient {
  async search(query: string) {
    if (!env.INDIAN_KANOON_API_KEY) {
      throw new Error("INDIAN_KANOON_API_KEY is missing.");
    }

    const url =
      `https://api.indiankanoon.org/search/?formInput=${encodeURIComponent(
        query
      )}&pagenum=0`;

    logger.info(
      { service: "IndianKanoonClient", method: "POST", url },
      "→ IndianKanoonClient: sending POST request to Indian Kanoon Search API"
    );

    const response = await fetch(url, {
      method: "POST",

      headers: {
        Authorization: `Token ${env.INDIAN_KANOON_API_KEY}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
    });

    logger.info(
      {
        service: "IndianKanoonClient",
        status: response.status,
        statusText: response.statusText,
      },
      "← IndianKanoonClient: received HTTP response from Indian Kanoon"
    );

    if (!response.ok) {
      const body = await response.text();

      logger.error(
        { service: "IndianKanoonClient", status: response.status, body },
        "✗ IndianKanoonClient: non-OK response from Indian Kanoon"
      );

      throw new Error(
        `Indian Kanoon Error ${response.status}\n${body}`
      );
    }

    return response.json();
  }
}