# syntax=docker/dockerfile:1

# Stage 1: Build React + Vite frontend
FROM node:24-alpine AS frontend-builder
WORKDIR /build/pro

ARG VITE_API_URL=""
ENV VITE_API_URL=${VITE_API_URL}

COPY pro/package.json pro/package-lock.json ./
RUN npm ci

COPY pro/ ./
RUN npm run build

# Stage 2: Install production API dependencies
FROM node:24-alpine AS api-deps
WORKDIR /build/api

COPY api/package.json api/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Stage 3: Minimal production runtime
FROM node:24-alpine AS production
WORKDIR /app

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=4000

COPY --from=api-deps /build/api/node_modules ./node_modules
COPY api/ ./
COPY --from=frontend-builder /build/pro/dist ./public

RUN chown -R node:node /app
USER node

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/health" >/dev/null 2>&1 || exit 1

CMD ["node", "index.js"]
