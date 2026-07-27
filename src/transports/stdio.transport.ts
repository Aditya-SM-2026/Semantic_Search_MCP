import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { logger } from "../utils/logger";
import { mcpServer } from "../server/mcp.server";

export async function startStdioTransport() {
  const transport = new StdioServerTransport();

  await mcpServer.connect(transport);

  logger.info("STDIO Transport Started");
}