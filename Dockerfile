# syntax=docker/dockerfile:1

# Bun runs TypeScript natively (tsconfig has noEmit), so there is no
# separate build stage — the source is run directly in the final image.

FROM oven/bun:1.2 AS base

WORKDIR /app

# Install dependencies first so this layer is cached across source changes.
# Only the lockfile + manifests are copied here.
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# Copy the application source.
COPY tsconfig.json ./
COPY src ./src

# Drop privileges. The bun image ships a non-root "bun" user (uid 1000).
USER bun

# MCP stdio server — keep stdin open so the client can pipe JSON-RPC.
# Env vars (GEMINI_API_KEY, INDIAN_KANOON_API_KEY, MODEL) are supplied at
# `docker run -e ...` time, never baked into the image.
CMD ["bun", "run", "src/index.ts"]