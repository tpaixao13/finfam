# Build context: monorepo root

# ── Builder: Vite production build ───────────────────────────
FROM node:20-alpine AS builder
RUN corepack enable && corepack prepare pnpm@9.12.0 --activate
WORKDIR /app

# Install deps (only web + shared)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json          ./apps/web/package.json
COPY packages/shared/package.json   ./packages/shared/package.json
RUN pnpm install --frozen-lockfile --filter @finfam/web

# Copy source and build
COPY apps/web/src                 ./apps/web/src
COPY apps/web/index.html          ./apps/web/index.html
COPY apps/web/vite.config.ts      ./apps/web/vite.config.ts
COPY apps/web/tsconfig.json       ./apps/web/tsconfig.json
COPY apps/web/tailwind.config.ts  ./apps/web/tailwind.config.ts
COPY apps/web/postcss.config.js   ./apps/web/postcss.config.js
COPY packages/shared/src          ./packages/shared/src

RUN pnpm --filter @finfam/web run build

# ── Runner: nginx serving static files ───────────────────────
FROM nginx:1.27-alpine AS runner

COPY --from=builder /app/apps/web/dist /usr/share/nginx/html
# SPA config: try_files → index.html, cache headers, gzip
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
    CMD wget -qO- http://localhost/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
