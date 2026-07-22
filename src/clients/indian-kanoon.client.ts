import { env } from "../config/env";

export class IndianKanoonClient {
  async search(query: string) {
    if (!env.INDIAN_KANOON_API_KEY) {
      throw new Error("INDIAN_KANOON_API_KEY is missing.");
    }

    const url =
      `https://api.indiankanoon.org/search/?formInput=${encodeURIComponent(
        query
      )}&pagenum=0`;

    const response = await fetch(url, {
      method: "POST",

      headers: {
        Authorization: `Token ${env.INDIAN_KANOON_API_KEY}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const body = await response.text();

      throw new Error(
        `Indian Kanoon Error ${response.status}\n${body}`
      );
    }

    return response.json();
  }
}