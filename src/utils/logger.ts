import pino from "pino";

export const logger = pino({
  transport: {
    target: "pino-pretty",
    options: {
      // MCP stdio transport reserves stdout for JSON-RPC messages.
      // Any other output (logs) corrupts the stream, so write to stderr.
      destination: 2,
    },
  },
});