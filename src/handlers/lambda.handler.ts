/**
 * AWS Lambda entry point — NOTE on the chosen deployment model.
 *
 * This project deploys to Lambda using the AWS Lambda Web Adapter, which runs
 * the existing Bun.serve() HTTP transport (src/index.ts) unchanged and bridges
 * API Gateway HTTP events into localhost HTTP requests automatically.
 *
 * With the Web Adapter, Lambda simply runs `bun run src/index.ts` (http transport,
 * stateless sessions) — no per-invocation handler function is required, and this
 * file is therefore not the runtime entry point. It is retained as an alternative
 * hand-rolled bridge (see src/transports/aws-lambda.transport.ts) should you ever
 * want to avoid the Web Adapter.
 */
export { handler } from "../transports/aws-lambda.transport";