#!/bin/sh
# Saves a copy of the production database in `backups/` and deletes the ones older than a month.
# Usage: scripts/backup.sh
set -eu
cd "$(dirname "$0")/.."
umask 077

KEEP_DAYS=30
file="backups/product-scan-$(date +%Y%m%d-%H%M%S).dump"

mkdir -p backups
trap 'rm -f "$file.partial"' EXIT
docker compose exec -T db pg_dump -U product_scan -d product_scan --format=custom >"$file.partial"
# A cut copy would only be discovered on the day it is needed.
docker compose exec -T db pg_restore --list <"$file.partial" >/dev/null
mv "$file.partial" "$file"

find backups -name 'product-scan-*.dump' -mtime "+$KEEP_DAYS" -delete
echo "$file"
