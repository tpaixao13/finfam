#!/usr/bin/env bash
# init-ssl.sh — Obtain the first Let's Encrypt certificate.
#
# Run ONCE before starting the full production stack:
#   chmod +x scripts/init-ssl.sh
#   ./scripts/init-ssl.sh your-domain.com admin@your-domain.com
#
# After this runs successfully:
#   docker compose -f docker/docker-compose.prod.yml up -d

set -euo pipefail

DOMAIN="${1:?Usage: $0 <domain> <email>}"
EMAIL="${2:?Usage: $0 <domain> <email>}"
CERTBOT_DIR="docker/nginx/certbot"

echo "▶ Creating certbot directories..."
mkdir -p "${CERTBOT_DIR}/conf"
mkdir -p "${CERTBOT_DIR}/www"

echo "▶ Starting temporary HTTP server for ACME challenge..."
# Minimal nginx just to serve the challenge — no HTTPS yet
docker run -d --rm \
  --name finfam_certbot_init \
  -p 80:80 \
  -v "$(pwd)/${CERTBOT_DIR}/www:/var/www/certbot:ro" \
  nginx:1.27-alpine \
  sh -c 'cat > /etc/nginx/conf.d/default.conf << EOF
server {
  listen 80;
  location /.well-known/acme-challenge/ { root /var/www/certbot; }
  location / { return 200 "ok"; }
}
EOF
nginx -g "daemon off;"'

sleep 3

echo "▶ Obtaining certificate for ${DOMAIN}..."
docker run --rm \
  -v "$(pwd)/${CERTBOT_DIR}/conf:/etc/letsencrypt" \
  -v "$(pwd)/${CERTBOT_DIR}/www:/var/www/certbot" \
  certbot/certbot certonly \
    --webroot \
    --webroot-path /var/www/certbot \
    --email "${EMAIL}" \
    --agree-tos \
    --no-eff-email \
    -d "${DOMAIN}"

docker stop finfam_certbot_init 2>/dev/null || true

echo ""
echo "✅ Certificate obtained for ${DOMAIN}"
echo ""
echo "Next steps:"
echo "  1. Edit docker/nginx/nginx.prod.conf — replace YOUR_DOMAIN with ${DOMAIN}"
echo "  2. Edit .env.production — fill in all secrets"
echo "  3. docker compose -f docker/docker-compose.prod.yml up -d"
