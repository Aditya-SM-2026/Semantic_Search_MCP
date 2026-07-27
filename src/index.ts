import { env } from "./config/env";
import { startHttpTransport } from "./transports/http.transport";
import { logger } from "./utils/logger";

import { VectorCacheService } from "./services/vector-cache.service";

import { startStdioTransport } from "./transports/stdio.transport";

// Register tools
import "./tools/search-legal-cases.tool";

async function bootstrap() {
  logger.info("================================");
  logger.info("Semantic Search MCP");
  logger.info("================================");

  logger.info(`Model: ${env.MODEL}`);

  const isLambda = Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);

  // On Lambda we run the HTTP transport behind the AWS Lambda Web Adapter,
  // which bridges API Gateway events into localhost HTTP calls to this server.
  // (MCP_TRANSPORT=aws-lambda is accepted as an alias of http for the Lambda path.)
  const transport = isLambda
    ? "http"
    : env.MCP_TRANSPORT;

  const cache = new VectorCacheService();

  await cache.initialize();

  if (transport === "stdio") {
    await startStdioTransport();
  } else {
    await startHttpTransport();
  }

  logger.info("Waiting for MCP requests...");
}

bootstrap().catch((err) => {
  logger.error(err);
  process.exit(1);
});