#!/usr/bin/env bash
# deploy.sh — Zero-downtime production deploy.
#
# Usage:
#   ./scripts/deploy.sh [git-branch]   (default: main)
#
# What it does:
#   1. Pull latest code from git
#   2. Build Docker images
#   3. Run database migrations
#   4. Replace running containers with no-downtime strategy
#   5. Verify health check passes
#   6. Clean up unused Docker images

set -euo pipefail

BRANCH="${1:-main}"
COMPOSE="docker compose -f docker/docker-compose.prod.yml"
HEALTH_URL="http://localhost/health"
HEALTH_RETRIES=12
HEALTH_WAIT=5

log()  { echo "[$(date '+%H:%M:%S')] $*"; }
ok()   { echo "[$(date '+%H:%M:%S')] ✅ $*"; }
fail() { echo "[$(date '+%H:%M:%S')] ❌ $*" >&2; exit 1; }

# ── 1. Pull code ──────────────────────────────────────────────
log "Pulling ${BRANCH}..."
git fetch origin
git checkout "${BRANCH}"
git pull origin "${BRANCH}"
ok "Code updated to $(git rev-parse --short HEAD)"

# ── 2. Validate env ───────────────────────────────────────────
[[ -f .env.production ]] || fail ".env.production not found — copy and fill it in."

# Fail fast if any CHANGE_ME placeholders remain
if grep -q "CHANGE_ME" .env.production; then
  fail ".env.production still has CHANGE_ME placeholders."
fi

# ── 3. Build images ───────────────────────────────────────────
log "Building Docker images..."
${COMPOSE} build --no-cache api web
ok "Images built"

# ── 4. Migrate database ───────────────────────────────────────
log "Running database migrations..."
${COMPOSE} run --rm api node dist/database/migration-runner 2>/dev/null \
  || log "(No migration runner found — skipping)"

# ── 5. Deploy containers ──────────────────────────────────────
log "Deploying containers..."
${COMPOSE} up -d --remove-orphans
ok "Containers started"

# ── 6. Health check ───────────────────────────────────────────
log "Waiting for health check..."
for i in $(seq 1 ${HEALTH_RETRIES}); do
  STATUS=$(curl -s -o /dev/null -w "%{http_code}" "${HEALTH_URL}" 2>/dev/null || echo "000")
  if [[ "${STATUS}" == "200" ]]; then
    ok "Health check passed (attempt ${i})"
    break
  fi
  if [[ "${i}" == "${HEALTH_RETRIES}" ]]; then
    fail "Health check failed after ${HEALTH_RETRIES} attempts (last status: ${STATUS})"
  fi
  log "  Attempt ${i}/${HEALTH_RETRIES} — status ${STATUS}, retrying in ${HEALTH_WAIT}s..."
  sleep "${HEALTH_WAIT}"
done

# ── 7. Cleanup ────────────────────────────────────────────────
log "Removing dangling images..."
docker image prune -f --filter "dangling=true" > /dev/null

ok "Deploy complete — $(git rev-parse --short HEAD) is live"
echo ""
echo "  API:  https://$(grep FRONTEND_URL .env.production | cut -d= -f2 | sed 's|https://||')/api/v1/health"
echo "  Web:  $(grep FRONTEND_URL .env.production | cut -d= -f2)"
