# Semantic Search MCP Server

Semantic Search MCP Server is a Bun + TypeScript Model Context Protocol server
for semantic legal case search over Indian Kanoon.

It lets an MCP client ask legal questions in normal language, then uses an AI
semantic layer to convert the question into legal keywords, statutory sections,
doctrines, and an optimized Indian Kanoon search query. The server returns the
matching case-law results in a structured MCP tool response.

## What This Server Does

The main MCP tool is:

```text
search_legal_cases
```

Example user query:

```text
Someone forged my signature on property papers.
```

The server can infer legal concepts such as forgery, property fraud, relevant
IPC/BNS sections, and document fraud terms even when the user does not know the
legal wording.

The response includes:

- The original query
- AI-extracted legal keywords
- Optimized Indian Kanoon search query
- AI reasoning and confidence
- Matching Indian Kanoon documents
- Execution metadata

## Live Deployment

The deployed MCP endpoint is:

```text
https://jupikir4de.execute-api.ap-south-2.amazonaws.com/mcp
```

Health check:

```text
https://jupikir4de.execute-api.ap-south-2.amazonaws.com/health
```

Detailed instructions for testing the deployed URL are in:

```text
DEPLOYED_MCP_USAGE.md
```

## How It Works

```text
User natural-language legal query
        |
        v
MCP tool: search_legal_cases
        |
        v
LegalResearchService
        |
        +--> Vector cache lookup in Qdrant
        |
        +--> Gemini legal keyword extraction
        |
        +--> Indian Kanoon Search API
        |
        +--> Result mapping and response formatting
        |
        v
MCP response to client
```

## Semantic Cache With Qdrant

The deployed Lambda is configured to use Qdrant Cloud as the vector store.

When a query is processed, the server can store an embedding plus the response
payload in Qdrant. Later, similar legal queries can be matched against that
cache using cosine similarity. This helps reuse previous results for related
queries instead of always recomputing the full pipeline.

Important:

- The embedding dimension must match the configured embedding model.
- Qdrant collections cannot be resized in place.
- If the embedding model changes, recreate the collection with the matching
  dimension.

## Tech Stack

- Runtime: Bun
- Language: TypeScript
- Protocol: Model Context Protocol
- MCP SDK: `@modelcontextprotocol/sdk`
- LLM: Google Gemini or SharedLLM-compatible provider
- Legal search provider: Indian Kanoon Search API
- Vector store: Qdrant Cloud or local Qdrant
- Validation: Zod
- Logging: Pino
- Deployment: AWS Lambda container image behind API Gateway HTTP API

## Endpoints

### `GET /`

Basic root endpoint. Returns a plain text status message when the HTTP transport
is running.

### `GET /health`

Health endpoint for deployment checks.

Expected response:

```json
{
  "status": "ok",
  "service": "semantic-search-mcp"
}
```

### `POST /mcp`

The Streamable HTTP MCP endpoint. MCP clients, MCP Inspector, Postman, or curl
can use this endpoint with JSON-RPC MCP requests.

Use this URL:

```text
https://jupikir4de.execute-api.ap-south-2.amazonaws.com/mcp
```

## Local Development

Install dependencies:

```bash
bun install
```

Create `.env` from `.env.example` and set at least:

```env
GEMINI_API_KEY=your_gemini_api_key
INDIAN_KANOON_API_KEY=your_indian_kanoon_api_key
```

Run in local stdio mode:

```bash
bun run dev
```

Run in local HTTP mode:

```bash
MCP_TRANSPORT=http bun run dev
```

On Windows PowerShell:

```powershell
$env:MCP_TRANSPORT="http"
bun run dev
```

## Useful Scripts

```bash
bun run scripts/test-research.ts
bun run scripts/test-cache-flow.ts
bun run scripts/test-vector.ts
bun run scripts/init-qdrant.ts
```

## Deployment

The production deployment uses:

- AWS Lambda container image
- AWS Lambda Web Adapter
- Amazon ECR
- API Gateway HTTP API
- GitHub Actions deployment on push to `main`

When code is pushed to `main`, GitHub Actions builds the Lambda image, pushes it
to ECR, and updates the Lambda function. The public URL remains the same.

More detailed AWS setup notes are in:

```text
docs/lambda-deploy.md
```

## Adding New MCP Tools

To add a new tool:

1. Create the tool implementation under `src/tools`.
2. Register the tool with the MCP server.
3. Make sure it is imported during startup.
4. Run TypeScript validation.
5. Push to `main`.

After the GitHub Actions deployment succeeds, the new tool should appear from
the same deployed `/mcp` URL when calling `tools/list`.

## Security Note

The current deployed API Gateway endpoint is public. Anyone with the URL can
invoke the MCP tools and may consume configured Gemini, Indian Kanoon, and
Qdrant usage. Add authentication or an API Gateway authorizer before sharing it
widely.
