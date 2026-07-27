# ⚖️ Semantic Legal Search MCP

An AI-powered **Model Context Protocol (MCP) Server** that enables **semantic legal case search** over the **Indian Kanoon** database.

Instead of relying solely on keyword matching, this MCP understands natural language legal statements using **Google Gemini**, extracts the relevant legal concepts, IPC/BNS sections, legal doctrines, and search terms, then queries the **Indian Kanoon Search API** to return the most relevant case laws.

---

## ✨ Features

- 🔍 Semantic legal search using natural language
- 🤖 AI-powered legal keyword extraction using Google Gemini
- ⚖️ Automatic identification of IPC/BNS sections and legal concepts
- 📚 Indian Kanoon Search API integration
- 🧹 Clean, structured search results
- 🚀 Built using Bun.js + TypeScript
- 🔌 Fully compatible with the Model Context Protocol (MCP)
- 🏗️ Clean service-based architecture

---

# Problem Statement

Indian Kanoon's Search API primarily performs **keyword-based search**.

For example:

> "I killed him while protecting myself."

A keyword search may fail to retrieve the most relevant judgments because terms like:

- Murder
- Right of Private Defence
- IPC Section 96
- IPC Section 100

are not explicitly present in the user's sentence.

This project bridges that gap by introducing an AI semantic layer before performing the search.

---

# How It Works

```text
Natural Language Query
          │
          ▼
Google Gemini
(Legal Intent Extraction)
          │
          ▼
Legal Keywords
+
Optimized Search Query
+
Reasoning
          │
          ▼
Indian Kanoon Search API
          │
          ▼
Mapped Results
          │
          ▼
MCP Response
```

---

# Example

### User Input

```text
Someone forged my signature on my property papers.
```

### AI Extracts

```json
{
  "keywords": [
    "forgery",
    "Section 467 IPC",
    "Section 471 IPC",
    "property fraud"
  ],
  "searchQuery": "\"forged signature\" AND (\"property\" OR \"sale deed\")",
  "confidence": 0.95
}
```

### Indian Kanoon

Returns the most relevant legal cases using the generated search query.

---

# Project Structure

```text
src
│
├── clients
│   ├── gemini.client.ts
│   └── indian-kanoon.client.ts
│
├── config
│   └── env.ts
│
├── constants
│   └── models.ts
│
├── mappers
│   └── indian-kanoon.mapper.ts
│
├── prompts
│   └── legal-keyword.prompt.ts
│
├── server
│   └── mcp.server.ts
│
├── services
│   ├── gemini.service.ts
│   ├── indian-kanoon.service.ts
│   └── legal-research.service.ts
│
├── tools
│   └── search-legal-cases.tool.ts
│
├── types
│   ├── indian-kanoon.ts
│   ├── legal-keyword.ts
│   └── legal-research.ts
│
├── utils
│   ├── json.ts
│   ├── logger.ts
│   └── text.ts
│
└── index.ts
```

---

# Tech Stack

- **Runtime:** Bun.js
- **Language:** TypeScript
- **Protocol:** Model Context Protocol (MCP)
- **LLM:** Google Gemini
- **Legal Search:** Indian Kanoon Search API
- **Validation:** Zod
- **Logging:** Pino

---

# Installation

Clone the repository.

```bash
git clone <repository-url>
```

```bash
cd semantic-search-mcp
```

Install dependencies.

```bash
bun install
```

---

# Environment Variables

Create a `.env` file.

```env
GEMINI_API_KEY=YOUR_GEMINI_API_KEY

INDIAN_KANOON_API_KEY=YOUR_INDIAN_KANOON_API_KEY

MODEL=gemini-3.5-flash
```

---

# Running the MCP Server

```bash
bun run dev
```

or

```bash
bun run start
```

Local helper scripts (moved out of `src/`):

```bash
bun run scripts/test-research.ts     # full pipeline end-to-end
bun run scripts/test-cache-flow.ts    # cache miss -> store -> hit
bun run scripts/test-vector.ts        # embedding dimension check
bun run scripts/init-qdrant.ts        # one-off Qdrant collection creation
```

---

# Deploying to AWS Lambda (auto-deploy on push)

This server runs on AWS Lambda as a **container image** behind an **API Gateway
HTTP API**, using **Qdrant Cloud** for the vector cache and **Gemini embeddings**
on Lambda (local dev keeps the in-process HuggingFace model). Every `git push`
to `main` rebuilds and redeploys the function via GitHub Actions + OIDC.

The app runs unchanged behind the **AWS Lambda Web Adapter** — it keeps using
the existing `Bun.serve()` HTTP transport; the adapter translates API Gateway
events into localhost HTTP calls.

```text
git push (main)
   │
   ▼
GitHub Actions (OIDC)
   │  docker build -f Dockerfile.lambda
   ▼
Amazon ECR  ──►  aws lambda update-function-code
                      │
                      ▼
            API Gateway HTTP API  ──►  /mcp  ──►  MCP clients
```

**Full step-by-step (Qdrant Cloud, ECR, Lambda, API Gateway, IAM OIDC role,
GitHub secrets):** see [`docs/lambda-deploy.md`](docs/lambda-deploy.md).

Key Lambda environment variables (see `.env.example` for the full list):

```env
MCP_TRANSPORT=http
PORT=8000
EMBEDDING_PROVIDER=gemini
EMBEDDING_MODEL=text-embedding-004
EMBEDDING_DIMENSION=768
QDRANT_URL=<Qdrant Cloud url>
QDRANT_API_KEY=<Qdrant Cloud key>
GEMINI_API_KEY=<key>
INDIAN_KANOON_API_KEY=<key>
```

> The `EMBEDDING_DIMENSION` must match the embedding model **and** the Qdrant
> collection. Recreate the collection (`bun run scripts/init-qdrant.ts`) if you
> switch embedding providers — Qdrant won't resize an existing collection.

Local dev is unaffected: defaults keep `EMBEDDING_PROVIDER=local`,
`MCP_TRANSPORT=stdio`, and `QDRANT_URL=http://localhost:6333`, so `bun run dev`
and the MCP Inspector work exactly as before with no new env vars.

---

# MCP Tool

## `search_legal_cases`

Performs semantic legal search using natural language.

### Input

```text
Someone stabbed my brother during a fight.
```

### Output

The MCP returns:

- Original user query
- AI extracted legal keywords
- Optimized search query
- AI reasoning
- Confidence score
- Matching Indian Kanoon cases
- Execution metadata

---

# Sample Response

```json
{
  "originalQuery": "Someone stabbed my brother during a fight.",
  "ai": {
    "keywords": [
      "stabbing",
      "dangerous weapon",
      "Section 324 IPC",
      "Section 326 IPC",
      "Section 307 IPC"
    ],
    "searchQuery": "stabbing \"dangerous weapon\" (\"Section 324\" OR \"Section 326\")",
    "reasoning": "...",
    "confidence": 0.95
  },
  "results": {
    "totalResults": "1 - 10 of 13",
    "documents": [
      {
        "id": 780595,
        "title": "Rajvir And Anr. vs State",
        "court": "Delhi High Court",
        "publishDate": "2005-01-04"
      }
    ]
  },
  "metadata": {
    "provider": "Indian Kanoon",
    "model": "gemini-3.5-flash",
    "executionTimeMs": 3021.12
  }
}
```

---

# Architecture

```text
                    MCP Tool
                        │
                        ▼
            LegalResearchService
              ┌─────────┴─────────┐
              ▼                   ▼
      GeminiService      IndianKanoonService
              │                   │
              ▼                   ▼
      Google Gemini      Indian Kanoon API
```

---

# Why Semantic Search?

Traditional keyword search requires users to know legal terminology.

For example:

```text
"I killed him while protecting myself."
```

A keyword search may miss relevant precedents because words like **Murder**, **Right of Private Defence**, or **IPC Section 100** are not explicitly mentioned.

This MCP first understands the legal intent using AI, then generates optimized legal search terms before querying Indian Kanoon, significantly improving the relevance of search results.

---

# License

This project is licensed under the **MIT License**.