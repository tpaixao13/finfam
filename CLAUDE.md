# CLAUDE.md

Guidance for Claude Code when working with this repository.

## Stack

- **Monorepo**: pnpm workspaces + Turborepo
- **Backend** (`apps/api`): NestJS 10, TypeORM, PostgreSQL 16, JWT auth
- **Frontend** (`apps/web`): React 18, Vite, TanStack Query v5, Tailwind CSS
- **Shared types** (`packages/shared`): TypeScript types consumed by both apps
- **Infrastructure**: Docker (PostgreSQL + Redis), nginx reverse proxy

## Running the project

```bash
# Start infrastructure (PostgreSQL + Redis)
docker compose -f docker/docker-compose.yml up -d

# Install all dependencies
pnpm install

# Start both apps in dev mode
pnpm dev
```

API runs on `http://localhost:4000/api/v1`  
Web runs on `http://localhost:5173`  
Swagger: `http://localhost:4000/api/docs`

## Environment

Copy `apps/api/.env.example` to `apps/api/.env` and fill in values.  
Root `.env` is for local overrides (not committed).

## Architecture

### Multi-tenancy
Row-Level Security via PostgreSQL `SET LOCAL app.current_tenant_id`.  
`RlsInterceptor` (`apps/api/src/common/interceptors/rls.interceptor.ts`) opens a `QueryRunner` per request, sets the config, and injects `req.queryRunner` so services operate within the tenant boundary.

### Auth
JWT access token (15 min, in-memory) + refresh token (30 d, httpOnly cookie).  
Refresh endpoint rotates tokens on every call.  
`JwtAuthGuard` is registered globally; mark public endpoints with `@Public()`.

### Modules
| Module | Path | Purpose |
|--------|------|---------|
| auth | `apps/api/src/auth` | Register, login, refresh, logout |
| tenants | `apps/api/src/tenants` | Tenant settings |
| users | `apps/api/src/users` | Members, profile, password |
| expenses | `apps/api/src/expenses` | CRUD + bank statement import |
| salaries | `apps/api/src/salaries` | Monthly income |
| investments | `apps/api/src/investments` | Portfolio entries |
| notifications | `apps/api/src/notifications` | Telegram daily digest |
| health | `apps/api/src/health` | `GET /health` (public) |

### Bank importers
`apps/api/src/expenses/importers/`  
Supported formats: Nubank CSV, OFX (SGML + XML), C6 Bank PDF.  
Flow: multipart upload → parse → preview JSON → user confirms → save with deduplication via `external_hash` (SHA-256 of date+description+amount).

## GitHub

Repository: **https://github.com/tpaixao13/controledegastos**

The `.claude/settings.json` hook auto-commits and pushes to GitHub after every file edit/create.
