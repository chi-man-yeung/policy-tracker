#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../../.."
export PT_PASSWORD=$(openssl rand -hex 24)
db=$(docker run --rm -d -e POSTGRES_PASSWORD="$PT_PASSWORD" -p 127.0.0.1::5432 postgres:17-alpine)
trap 'docker stop "$db" >/dev/null' EXIT
until docker exec "$db" pg_isready -h localhost -U postgres >/dev/null; do sleep 1; done
export PT_LOCAL=1
export PT_PORT=$(docker port "$db" 5432/tcp | cut -d: -f2)
{
  cat supabase/tests/local/bootstrap.sql
  echo 'create schema extensions;'
  cat supabase/migrations/*.sql
  cat <<'SQL'
insert into topics(slug,name) values ('fixture-hidden','[SAMPLE] Draft topic');
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002'),('00000000-0000-0000-0000-000000000003');
insert into auth.users values ('00000000-0000-0000-0000-000000000004'),('00000000-0000-0000-0000-000000000005');
insert into user_roles values ('00000000-0000-0000-0000-000000000002','editor'),('00000000-0000-0000-0000-000000000003','admin');
SQL
} | docker exec -i "$db" psql -XqAt -U postgres -v ON_ERROR_STOP=1
npm test -- --reporter=line "$@"
