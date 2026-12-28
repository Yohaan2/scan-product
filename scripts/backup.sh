#!/bin/sh
# Saves a copy of the production database in `backups/` and deletes the ones older than a month.
# Usage: scripts/backup.sh
set -eu
cd "$(dirname "$0")/.."
umask 077

# The services have a different name in each compose file.
service() { docker compose --profile tools config --services | grep -E "(^|-)$1\$"; }
db=$(service db)

KEEP_DAYS=30
file="backups/product-scan-$(date +%Y%m%d-%H%M%S).dump"

mkdir -p backups
trap 'rm -f "$file.partial"' EXIT
docker compose exec -T "$db" \
  sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom' >"$file.partial"
# A cut copy would only be discovered on the day it is needed.
docker compose exec -T "$db" pg_restore --list <"$file.partial" >/dev/null
mv "$file.partial" "$file"

find backups -name 'product-scan-*.dump' -mtime "+$KEEP_DAYS" -delete
echo "$file"
