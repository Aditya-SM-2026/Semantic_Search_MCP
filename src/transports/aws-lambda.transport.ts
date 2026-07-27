import { randomUUID } from "node:crypto";

import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";

import { mcpServer } from "../server/mcp.server";
import { VectorCacheService } from "../services/vector-cache.service";
import { logger } from "../utils/logger";

/**
 * AWS Lambda transport for the MCP server.
 *
 * MCP's Streamable HTTP transport is normally a long-running HTTP server that
 * keeps sessions alive and may stream SSE. Lambda is the opposite: one handler
 * call per request, no sticky sockets. So we run the transport in STATELESS mode
 * (no session id) and bridge each API Gateway HTTP API v2 event into a single
 * Request -> Response round trip.
 *
 * The MCP server is connected to a single transport instance at module scope so
 * warm Lambda containers reuse it across invocations.
 */

// Statelessness: Lambda invocations are independent, so we don't mint session ids.
const transport = new WebStandardStreamableHTTPServerTransport({
  sessionIdGenerator: undefined,
});

let connected = false;
const cache = new VectorCacheService();

async function ensureReady() {
  if (!connected) {
    await mcpServer.connect(transport);
    connected = true;
  }

  // Lazy, failure-tolerant collection init (see VectorCacheService).
  await cache.initialize();
}

/** API Gateway HTTP API v2 event shape (only the fields we touch). */
interface APIGatewayV2Event {
  requestContext?: {
    http?: { method?: string; path?: string };
  };
  rawPath?: string;
  httpMethod?: string;
  headers?: Record<string, string>;
  body?: string;
  isBase64Encoded?: boolean;
}

/** API Gateway HTTP API v2 response shape. */
interface APIGatewayV2Response {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
  isBase64Encoded: boolean;
}

function toWebRequest(event: APIGatewayV2Event): Request {
  const method =
    event.requestContext?.http?.method ?? event.httpMethod ?? "POST";

  // API Gateway HTTP API exposes the full path in rawPath; fall back to /mcp.
  const path = event.requestContext?.http?.path ?? event.rawPath ?? "/mcp";

  const headers = new Headers();
  for (const [key, value] of Object.entries(event.headers ?? {})) {
    if (value != null) {
      headers.set(key, value);
    }
  }

  const body = event.body ?? "";

  // Re-encode base64 bodies to bytes, else pass through as text.
  const init: RequestInit = { method, headers };

  if (body) {
    init.body = event.isBase64Encoded
      ? Buffer.from(body, "base64")
      : body;
  }

  // The host is irrelevant to routing; use a placeholder so URL parses cleanly.
  return new Request(`https://lambda.local${path}`, init);
}

async function toAPIGatewayResponse(
  response: Response,
): Promise<APIGatewayV2Response> {
  const headers: Record<string, string> = {};
  response.headers.forEach((value, key) => {
    headers[key] = value;
  });

  const contentType = response.headers.get("content-type") ?? "";

  // Drain the (possibly streaming) body into a single buffer Lambda can return.
  const buffer = Buffer.from(await response.arrayBuffer());

  // Keep JSON/text as a UTF-8 string; base64 anything else (e.g. SSE bytes).
  const isText =
    contentType.includes("json") ||
    contentType.includes("text") ||
    contentType.includes("event-stream");

  if (isText) {
    return {
      statusCode: response.status,
      headers,
      body: buffer.toString("utf8"),
      isBase64Encoded: false,
    };
  }

  return {
    statusCode: response.status,
    headers,
    body: buffer.toString("base64"),
    isBase64Encoded: true,
  };
}

/**
 * Lambda handler. Wired as the function's handler entry point.
 * Receives API Gateway HTTP API v2 events; returns v2-shaped responses.
 */
export async function handler(
  event: APIGatewayV2Event,
  // context is unused but kept for signature compatibility with the runtime.
  _context: unknown,
): Promise<APIGatewayV2Response> {
  try {
    await ensureReady();

    const request = toWebRequest(event);

    const response = await transport.handleRequest(request);

    return await toAPIGatewayResponse(response);
  } catch (error) {
    logger.error(
      { err: (error as Error).message, stack: (error as Error).stack },
      "Lambda handler error",
    );

    return {
      statusCode: 500,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        error: {
          code: -32603,
          message: "Internal error",
        },
        id: randomUUID(),
      }),
      isBase64Encoded: false,
    };
  }
}