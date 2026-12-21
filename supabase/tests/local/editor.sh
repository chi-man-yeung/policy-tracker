#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../../.."
net="pt-desk-$$"
docker network create "$net" >/dev/null
trap 'docker stop ${api:-} ${db:-} >/dev/null; docker network rm "$net" >/dev/null' EXIT
db=$(docker run --rm --network "$net" --network-alias db -d -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17-alpine)
until docker exec "$db" pg_isready -h localhost -U postgres >/dev/null; do sleep 1; done
export PT_LOCAL=1

{
  cat supabase/tests/local/bootstrap.sql
  echo 'create schema extensions;'
  cat supabase/migrations/*.sql
  cat supabase/tests/local/release-fixture.sql
  cat <<'SQL'
update jurisdiction_profiles set is_published=true,headline='[SAMPLE] Regulatory profile',last_reviewed_on='2025-03-01'
 where jurisdiction_id in (select id from jurisdictions where code in ('EU','HK','JP','SG','US'));
update jurisdiction_profiles set headline='[SAMPLE] Hidden profile' where not is_published;
insert into topics(slug,name) values ('fixture-hidden','[SAMPLE] Draft topic');
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002'),('00000000-0000-0000-0000-000000000003');
insert into auth.users values ('00000000-0000-0000-0000-000000000004'),('00000000-0000-0000-0000-000000000005');
update auth.users set invited_at=now() where right(id::text,1) in ('4','5');
insert into user_roles values ('00000000-0000-0000-0000-000000000002','editor'),('00000000-0000-0000-0000-000000000003','admin');
SQL
} | docker exec -i "$db" psql -XqAt -U postgres -v ON_ERROR_STOP=1
export PGRST_JWT_SECRET=$(openssl rand -hex 32)
api=$(docker run --network "$net" --rm -d -p 127.0.0.1::3000 -e PGRST_JWT_SECRET \
  -e PGRST_DB_URI=postgres://authenticator@db/postgres -e PGRST_DB_ANON_ROLE=anon postgrest/postgrest:v13.0.7)
export PT_PORT=$(docker port "$api" 3000/tcp | cut -d: -f2)
curl --silent --fail --retry 8 --retry-connrefused --retry-delay 1 "http://127.0.0.1:$PT_PORT/" >/dev/null
node tests/e2e/identity.mjs
npm test -- --reporter=line "$@"
