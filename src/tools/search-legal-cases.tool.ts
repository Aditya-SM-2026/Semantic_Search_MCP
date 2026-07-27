import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { mcpServer } from "../server/mcp.server";
import { LegalResearchService } from "../services/legal-research.service";
import { logger } from "../utils/logger";

const service = new LegalResearchService();

export function registerSearchLegalCasesTool(server: McpServer = mcpServer) {
  server.registerTool(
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
      logger.info(
        { service: "MCPTool", tool: "search_legal_cases", input: query },
        "MCPTool: received search_legal_cases invocation with user input",
      );

      const result = await service.research(query);

      logger.info(
        {
          service: "MCPTool",
          tool: "search_legal_cases",
          documentCount: result.results.documents.length,
          executionTimeMs: result.metadata.executionTimeMs,
        },
        "MCPTool: sending response back to MCP client",
      );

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
}

registerSearchLegalCasesTool();
