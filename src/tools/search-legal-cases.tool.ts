import { z } from "zod";
import { mcpServer } from "../server/mcp.server";
import { LegalResearchService } from "../services/legal-research.service";

const service = new LegalResearchService();

mcpServer.registerTool(
  "search_legal_cases",
  {
    title: "Semantic Legal Case Search",
    description:
      "Performs semantic legal search using Gemini AI and Indian Kanoon.",

    inputSchema: {
      query: z.string().min(3),
    },
  },

  async ({ query }) => {
    console.log("QUERY VALUE:", query);
    console.log("QUERY TYPE:", typeof query);
    const result = await service.research(query);

    return {
      content: [
        {
          type: "text",
          text:
            `Found ${result.results.documents.length} matching legal cases.\n\n` +
            `Search Query: ${result.ai.searchQuery}\n` +
            `Confidence: ${result.ai.confidence}\n\n` +
            JSON.stringify(result, null, 2),
        },
      ],
    };
  },
);
