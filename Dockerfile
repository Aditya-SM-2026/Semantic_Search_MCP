# syntax=docker/dockerfile:1

FROM oven/bun:1.2

WORKDIR /app

# Install dependencies (cached layer)
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# Copy application source
COPY tsconfig.json ./
COPY src ./src

# Default network configuration
# (Can be overridden by Docker or ECS environment variables)
ENV HOST=0.0.0.0
ENV PORT=3000

# Expose MCP HTTP port
EXPOSE 3000

# Run as non-root user
USER bun

# Start the application
CMD ["bun", "run", "src/index.ts"]