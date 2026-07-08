# ── Stage 1: Build native deps ───────────────────────────────────────
FROM node:20-slim AS builder

# Build tools for better-sqlite3 native compilation
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 make g++ curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY src/ ./src/

# ── Stage 2: Production image ────────────────────────────────────────
FROM node:20-slim AS production

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy compiled node_modules (includes native better-sqlite3 binary)
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/src ./src
COPY --from=builder /app/package.json ./

# Persistent data directory
RUN mkdir -p /data/faces && chown -R node:node /data

ENV NODE_ENV=production
ENV PORT=5000
ENV DB_PATH=/data/attendance.db
ENV FACES_PATH=/data/faces

USER node

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=3 \
  CMD curl -f http://localhost:5000/health || exit 1

CMD ["node", "src/server.js"]
