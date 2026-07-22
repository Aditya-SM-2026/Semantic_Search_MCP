import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { env } from "./config/env";
import { logger } from "./utils/logger";
import { mcpServer } from "./server/mcp.server";
import { VectorCacheService } from "./services/vector-cache.service";

// Register all tools
import "./tools/search-legal-cases.tool";

async function bootstrap() {
  logger.info("================================");
  logger.info("Semantic Search MCP");
  logger.info("================================");

  logger.info(`Model: ${env.MODEL}`);

  // Initialize Vector Cache
  const cache = new VectorCacheService();

  await cache.initialize();

  logger.info("Vector Cache Initialized");

  // Start MCP Server
  const transport = new StdioServerTransport();

  await mcpServer.connect(transport);

  logger.info("MCP Server Connected");
  logger.info("Waiting for MCP requests...");
}

bootstrap().catch((err) => {
  logger.error(err);
  process.exit(1);
});