# Build context: monorepo root (docker-compose sets context: ..)
# Stage names: base → installer → builder → deployer → runner

# ── Base ─────────────────────────────────────────────────────
FROM node:20-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.12.0 --activate
WORKDIR /app

# ── Installer: resolve and cache the full workspace dep tree ──
FROM base AS installer
# Copy only the files needed for dependency resolution
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json          ./apps/api/package.json
COPY packages/shared/package.json   ./packages/shared/package.json
RUN pnpm install --frozen-lockfile

# ── Builder: compile TypeScript ──────────────────────────────
FROM installer AS builder
COPY apps/api/src           ./apps/api/src
COPY apps/api/tsconfig.json ./apps/api/tsconfig.json
COPY apps/api/nest-cli.json ./apps/api/nest-cli.json
COPY packages/shared/src    ./packages/shared/src
RUN pnpm --filter @finfam/api run build

# ── Deployer: flatten prod deps (no pnpm symlinks) ───────────
FROM installer AS deployer
# pnpm deploy creates a self-contained dir with real node_modules
RUN pnpm deploy --filter @finfam/api --prod /deploy

# ── Runner: minimal production image ─────────────────────────
FROM node:20-alpine AS runner

# dumb-init: proper signal handling (PID 1)
# wget: used by Docker health check
RUN apk add --no-cache dumb-init wget

WORKDIR /app
ENV NODE_ENV=production

# Flat node_modules from pnpm deploy (no symlinks)
COPY --from=deployer /deploy/node_modules ./node_modules

# Compiled NestJS application
COPY --from=builder /app/apps/api/dist ./dist

# package.json required by Node.js for module resolution
COPY apps/api/package.json ./package.json

EXPOSE 4000

# Run as non-root
USER node

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/main"]
