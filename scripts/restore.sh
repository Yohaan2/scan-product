#!/bin/sh
# Replaces the production database with a copy made by `backup.sh`.
# Usage: scripts/restore.sh backups/product-scan-20261228-030000.dump
set -eu
file=$(realpath "${1:?Usage: scripts/restore.sh <file.dump>}")
cd "$(dirname "$0")/.."
umask 077

# The services have a different name in each compose file.
service() { docker compose --profile tools config --services | grep -E "(^|-)$1\$"; }
db=$(service db)
api=$(service api)
migrate=$(service migrate)

docker compose up -d --wait "$db"
echo 'Saving the current data first:'
scripts/backup.sh

# Everything is prepared in a file before touching the database: with a pipe, a copy that could
# not be read to the end would be restored halfway.
sql=$(mktemp)
trap 'rm -f "$sql"' EXIT
docker compose exec -T "$db" pg_restore --clean --if-exists --no-owner --file=- <"$file" >"$sql"

# Phones only ask for versions above the last one they saw, and they may have seen more than the
# copy has. The time in milliseconds is always above any version given out before.
cat >>"$sql" <<'SQL'
select setval('public.product_version_seq',
  greatest((select last_value from public.product_version_seq),
           (extract(epoch from clock_timestamp()) * 1000)::bigint));
update public.products set version = nextval('public.product_version_seq');
SQL

docker compose stop "$api"
docker compose exec -T "$db" sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  --quiet --output=/dev/null --set=ON_ERROR_STOP=1 --single-transaction' <"$sql"

# The copy may be older than the last migration.
docker compose run --rm "$migrate"
docker compose up -d --wait
echo "Restored from $file"
