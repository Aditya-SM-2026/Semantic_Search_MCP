import pino from "pino";

// pino-pretty spawns a worker thread and prints colorful dev logs — great for
// local dev, but undesirable on Lambda (slower cold start, and CloudWatch wants
// plain JSON). Detect the Lambda runtime and fall back to vanilla JSON pino.
const isLambda = Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);

export const logger = isLambda
  ? pino({ level: process.env.LOG_LEVEL ?? "info" })
  : pino({
      transport: {
        target: "pino-pretty",
        options: {
          // MCP stdio transport reserves stdout for JSON-RPC messages.
          // Any other output (logs) corrupts the stream, so write to stderr.
          destination: 2,
        },
      },
    });