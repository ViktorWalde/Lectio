#!/usr/bin/env bash
# Valida database/*.sql num PostgreSQL descartável (Docker): schema e seed aplicados
# duas vezes (idempotência), fixtures, e as 6 queries canônicas com asserções.
# Uso: npm run db:check   (LECTIO_PG_IMAGE=postgres:15-alpine para testar o mínimo suportado)
set -euo pipefail
cd "$(dirname "$0")/.."

IMAGE="${LECTIO_PG_IMAGE:-postgres:18-alpine}"
NAME="lectio-db-check-$$"
cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; }
trap cleanup EXIT

docker run -d --rm --name "$NAME" -e POSTGRES_PASSWORD=check -e POSTGRES_DB=lectio_check "$IMAGE" >/dev/null
# -h 127.0.0.1: o servidor temporário do initdb não escuta TCP, então só o servidor final responde.
for _ in $(seq 1 120); do
  docker exec "$NAME" pg_isready -h 127.0.0.1 -U postgres -d lectio_check >/dev/null 2>&1 && break
  sleep 0.5
done

run_psql() { docker exec -i -e PGOPTIONS="-c client_min_messages=warning" "$NAME" psql -h 127.0.0.1 -U postgres -d lectio_check -v ON_ERROR_STOP=1 -q "$@"; }

# Converte cada "-- QUERY N:" de 03-queries.sql em "PREPARE qN AS ...".
prepare_queries() {
  awk '/^-- QUERY [0-9]+:/ { match($0, /[0-9]+/); print "PREPARE q" substr($0, RSTART, RLENGTH) " AS"; on = 1; next }
       /^--/ { next }
       on { print }' 03-queries.sql
}

echo "• $IMAGE"
echo "• schema (2x)";  run_psql < 01-schema.sql; run_psql < 01-schema.sql
echo "• seed (2x)";    run_psql < 02-seed.sql;   run_psql < 02-seed.sql
echo "• queries + asserções"
{ cat tests/fixtures.sql; prepare_queries; cat tests/assertions.sql; } | run_psql >/dev/null
echo "✔ database OK"
