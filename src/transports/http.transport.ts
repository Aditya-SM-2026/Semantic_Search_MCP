import { randomUUID } from "node:crypto";

import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";

import { env } from "../config/env";
import { logger } from "../utils/logger";
import { createMcpServer, mcpServer } from "../server/mcp.server";
import { registerSearchLegalCasesTool } from "../tools/search-legal-cases.tool";

export async function startHttpTransport() {
  // Lambda instances aren't sticky, so a session id generated on one
  // invocation won't be honored on the next -> run stateless there.
  // Locally (MCP Inspector etc.) keep stateful sessions.
  const isLambda = Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);

  const transport = isLambda
    ? null
    : new WebStandardStreamableHTTPServerTransport({
        sessionIdGenerator: () => randomUUID(),
      });

  if (transport) {
    await mcpServer.connect(transport);
  }

  Bun.serve({
    hostname: env.HOST,
    port: env.PORT,

    async fetch(request: Request): Promise<Response> {
      const url = new URL(request.url);

      // Health Check
      if (request.method === "GET" && url.pathname === "/health") {
        return Response.json({
          status: "ok",
          service: "semantic-search-mcp",
        });
      }

      // Root Endpoint
      if (request.method === "GET" && url.pathname === "/") {
        return new Response("Semantic Search MCP is Running , Embedding model changed ", {
          status: 200,
        });
      }

      // MCP Endpoint
      if (url.pathname === "/mcp") {
        if (isLambda) {
          const requestTransport = new WebStandardStreamableHTTPServerTransport({
            sessionIdGenerator: undefined,
          });
          const requestServer = createMcpServer();

          registerSearchLegalCasesTool(requestServer);
          await requestServer.connect(requestTransport);

          return requestTransport.handleRequest(request);
        }

        return transport!.handleRequest(request);
      }

      return new Response("Not Found", {
        status: 404,
      });
    },
  });

  logger.info(`HTTP Transport Started: http://${env.HOST}:${env.PORT}`);
}
