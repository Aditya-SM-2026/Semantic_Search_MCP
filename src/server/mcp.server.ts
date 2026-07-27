import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

export function createMcpServer() {
  return new McpServer({
    name: "semantic-search-mcp",
    version: "1.0.0",
  });
}

export const mcpServer = createMcpServer();
