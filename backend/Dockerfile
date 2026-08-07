# syntax=docker/dockerfile:1.7

# ─── Stage 1: dependencias de producción ──────────────────────────────────────
FROM node:24-alpine AS deps
WORKDIR /app

COPY package.json package-lock.json* ./
# Sin npm ci: los lockfiles no se versionan en este repo (ver .gitignore),
# así que en un checkout limpio (CI, clon nuevo) no hay package-lock.json.
RUN npm install --omit=dev && npm cache clean --force

# ─── Stage 2: runtime ─────────────────────────────────────────────────────────
FROM node:24-alpine AS runtime
WORKDIR /app

# tini = PID 1 propio que maneja SIGTERM/SIGINT y reapea zombies.
# Node 24 puede hacerlo solo, pero tini cuesta ~200KB y es la práctica estándar.
RUN apk add --no-cache tini

ENV NODE_ENV=production \
    PORT=3000

COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node package.json ./
COPY --chown=node:node src ./src
COPY --chown=node:node scripts ./scripts

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node scripts/healthcheck.js

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "src/index.js"]
