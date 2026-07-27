# Deployed MCP Usage Guide

This guide explains how another user can test the deployed Semantic Search MCP
server from their own machine.

## Base URL

```text
https://jupikir4de.execute-api.ap-south-2.amazonaws.com
```

## Available Endpoints

### `GET /`

Root status endpoint.

URL:

```text
https://jupikir4de.execute-api.ap-south-2.amazonaws.com/
```

Expected result:

```text
Semantic Search MCP is Running
```

### `GET /health`

Health check endpoint.

URL:

```text
https://jupikir4de.execute-api.ap-south-2.amazonaws.com/health
```

Expected result:

```json
{
  "status": "ok",
  "service": "semantic-search-mcp"
}
```

### `POST /mcp`

Main MCP endpoint.

URL:

```text
https://jupikir4de.execute-api.ap-south-2.amazonaws.com/mcp
```

This is not a normal REST search endpoint. It is a Model Context Protocol
Streamable HTTP endpoint. Tools are called using JSON-RPC MCP requests.

## Testing With MCP Inspector

Use this if the tester already uses MCP Inspector.

1. Open MCP Inspector.
2. Select HTTP or Streamable HTTP transport.
3. Enter this URL:

   ```text
   https://jupikir4de.execute-api.ap-south-2.amazonaws.com/mcp
   ```

4. Connect.
5. List tools.
6. The tool `search_legal_cases` should appear.
7. Call the tool with input like:

   ```json
   {
     "query": "Someone forged my signature on property documents"
   }
   ```

## Testing With curl

Use these headers for `/mcp`:

```text
Content-Type: application/json
Accept: application/json, text/event-stream
```

### Initialize MCP Session

```bash
curl -X POST "https://jupikir4de.execute-api.ap-south-2.amazonaws.com/mcp" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "initialize",
    "params": {
      "protocolVersion": "2025-06-18",
      "capabilities": {},
      "clientInfo": {
        "name": "manual-test-client",
        "version": "1.0.0"
      }
    }
  }'
```

Expected response includes:

```json
{
  "serverInfo": {
    "name": "semantic-search-mcp",
    "version": "1.0.0"
  }
}
```

### List Available Tools

```bash
curl -X POST "https://jupikir4de.execute-api.ap-south-2.amazonaws.com/mcp" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 2,
    "method": "tools/list",
    "params": {}
  }'
```

Expected tool:

```text
search_legal_cases
```

### Call `search_legal_cases`

```bash
curl -X POST "https://jupikir4de.execute-api.ap-south-2.amazonaws.com/mcp" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 3,
    "method": "tools/call",
    "params": {
      "name": "search_legal_cases",
      "arguments": {
        "query": "I killed someone while protecting myself"
      }
    }
  }'
```

The response is sent as a server-sent event message, so it may look like:

```text
event: message
data: { ...json response... }
```

## Testing With PowerShell

### Health Check

```powershell
Invoke-WebRequest `
  -Uri "https://jupikir4de.execute-api.ap-south-2.amazonaws.com/health" `
  -UseBasicParsing
```

### List Tools

```powershell
$body = @{
  jsonrpc = "2.0"
  id = 1
  method = "tools/list"
  params = @{}
} | ConvertTo-Json -Depth 10

Invoke-WebRequest `
  -Uri "https://jupikir4de.execute-api.ap-south-2.amazonaws.com/mcp" `
  -Method POST `
  -ContentType "application/json" `
  -Headers @{ Accept = "application/json, text/event-stream" } `
  -Body $body `
  -UseBasicParsing
```

### Call The Tool

```powershell
$body = @{
  jsonrpc = "2.0"
  id = 2
  method = "tools/call"
  params = @{
    name = "search_legal_cases"
    arguments = @{
      query = "Someone forged my signature on property documents"
    }
  }
} | ConvertTo-Json -Depth 10

Invoke-WebRequest `
  -Uri "https://jupikir4de.execute-api.ap-south-2.amazonaws.com/mcp" `
  -Method POST `
  -ContentType "application/json" `
  -Headers @{ Accept = "application/json, text/event-stream" } `
  -Body $body `
  -UseBasicParsing
```

## What The Tool Does Internally

When `search_legal_cases` is called:

1. The user query is received through MCP.
2. The server checks Qdrant for semantically similar cached searches.
3. If a strong cache match exists, the cached response can be reused.
4. If not, Gemini extracts legal keywords, sections, and an optimized search
   query.
5. The server calls Indian Kanoon Search API.
6. Results are mapped into a clean MCP response.
7. The response can be stored in Qdrant with an embedding for future similar
   searches.

## Qdrant Cloud Cache

Yes, the deployed server is configured to use Qdrant Cloud.

Qdrant stores vector embeddings and response payloads for semantic cache reuse.
This means future similar queries can be matched against previous searches.

## Important Notes

- The endpoint is public right now. Anyone with the link can use the tool.
- Tool calls may consume Gemini, Indian Kanoon, and Qdrant usage.
- `/mcp` must be called as an MCP JSON-RPC endpoint, not as a plain REST API.
- The same deployed URL stays active after future successful deployments.
