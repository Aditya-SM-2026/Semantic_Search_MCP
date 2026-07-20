import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { env } from "./config/env";
import { logger } from "./utils/logger";
import { mcpServer } from "./server/mcp.server";

// Register all tools
import "./tools/search-legal-cases.tool";

async function bootstrap() {
  logger.info("================================");
  logger.info("Semantic Search MCP");
  logger.info("================================");

  logger.info(`Model: ${env.MODEL}`);

  const transport = new StdioServerTransport();

  await mcpServer.connect(transport);

  logger.info("MCP Server Connected");
  logger.info("Waiting for MCP requests...");
}

bootstrap().catch((err) => {
  logger.error(err);
  process.exit(1);
});