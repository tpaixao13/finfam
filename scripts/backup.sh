#!/usr/bin/env bash
# backup.sh — PostgreSQL backup with 7-day rotation.
#
# Usage (manual):
#   ./scripts/backup.sh
#
# Usage (cron — daily at 03:00):
#   0 3 * * * /opt/finfam/scripts/backup.sh >> /var/log/finfam/backup.log 2>&1

set -euo pipefail

# ── Config ───────────────────────────────────────────────────
BACKUP_DIR="${BACKUP_DIR:-/var/backups/finfam}"
CONTAINER="${POSTGRES_CONTAINER:-finfam_postgres}"
DB_NAME="${POSTGRES_DB:-finfam}"
DB_USER="${POSTGRES_USER:-finfam}"
RETENTION_DAYS=7

# ── Helpers ──────────────────────────────────────────────────
log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"; }

# ── Setup ────────────────────────────────────────────────────
mkdir -p "${BACKUP_DIR}"

TIMESTAMP=$(date '+%Y%m%d_%H%M%S')
FILENAME="${BACKUP_DIR}/finfam_${TIMESTAMP}.sql.gz"

log "Starting backup → ${FILENAME}"

# ── Dump ─────────────────────────────────────────────────────
docker exec "${CONTAINER}" \
  pg_dump -U "${DB_USER}" "${DB_NAME}" \
  | gzip > "${FILENAME}"

SIZE=$(du -sh "${FILENAME}" | cut -f1)
log "Backup complete — ${SIZE}"

# ── Rotation: delete files older than RETENTION_DAYS ─────────
log "Purging backups older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -name "finfam_*.sql.gz" \
  -mtime "+${RETENTION_DAYS}" -delete -print \
  | while read -r f; do log "  Deleted: ${f}"; done

REMAINING=$(find "${BACKUP_DIR}" -name "finfam_*.sql.gz" | wc -l | tr -d ' ')
log "Rotation done — ${REMAINING} backup(s) retained"
