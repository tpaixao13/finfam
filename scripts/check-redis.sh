#!/bin/bash
set -euo pipefail

REDIS_URL="${REDIS_URL:-redis://localhost:6379}"
HOST=$(echo "$REDIS_URL" | sed -E 's|redis://([^:]+):.*|\1|')
PORT=$(echo "$REDIS_URL" | sed -E 's|redis://[^:]+:([0-9]+).*|\1|')

echo "Checking Redis at $HOST:$PORT..."

if redis-cli -h "$HOST" -p "$PORT" ping | grep -q PONG; then
  echo "✅ Redis OK"
  exit 0
else
  echo "❌ Redis not responding"
  exit 1
fi
