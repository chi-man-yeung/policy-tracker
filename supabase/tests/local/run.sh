#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
net="pt-check-$$"
docker network create --internal "$net" >/dev/null
trap 'docker stop ${api:-} ${db:-} >/dev/null; docker network rm "$net" >/dev/null' EXIT
db=$(docker run --network "$net" --network-alias db --rm -d -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17-alpine)
until docker exec "$db" pg_isready -h localhost -U postgres >/dev/null; do sleep 1; done
sql(){ docker exec -i "$db" psql -XqAt -U postgres -v ON_ERROR_STOP=1 "$@"; }
docker cp tests/local/release-fixture.sql "$db":/tmp/release-fixture.sql
sql -c 'show server_version'
sql < tests/local/bootstrap.sql
for f in migrations/*.sql; do
 if [[ $f = migrations/0004* ]]; then
  sql -c "select proname,has_function_privilege('anon',oid,'EXECUTE'),has_function_privilege('authenticated',oid,'EXECUTE') from pg_proc where proname in ('is_admin','is_editor')"
 fi
 if [[ $f = migrations/0005* ]]; then
   { cat tests/local/trgm-before.sql "$f" tests/local/trgm-after.sql; } | sql
   echo "PASS $f"
   continue
 fi
 if [[ $f = migrations/0009_source_jurisdiction.sql ]]; then
   # Run the 0008 -> 0009 regression in a savepoint and roll back all fixtures
   # before applying the unchanged production migration below.
   { cat tests/local/citations-before.sql "$f" tests/local/citations-after.sql; } | sql -1
 fi
 sql -1 < "$f"; echo "PASS $f"
done
# Replay the draft proposal twice in an isolated transaction, never on the hosted runner.
{ echo "begin;"; for pass in 1 2; do sed "/^begin;$/d; /^commit;$/d" proposals/framework_seed.sql; done; cat tests/local/framework-seed.sql; } | sql
for f in tests/*.sql; do sql < "$f"; echo "PASS $f"; done
sql -c "select 'remaining points='||count(*) from stablecoin_data_points"
# Reuse only the fixture inserts for isolated HTTP tests in this throwaway DB.
sed '1,2d; /^do \$\$/,$d' tests/batch_access.test.sql | sql -1
sql <<'SQL'
create view public.test_identity with(security_invoker=true) as
 select auth.uid() as uid, tracker_private.is_editor() as editor;
grant select on public.test_identity to authenticated;
grant usage on schema auth to authenticated;
SQL
export PGRST_JWT_SECRET=$(openssl rand -hex 32)
api=$(docker run --network "$net" --network-alias api --rm -d -e PGRST_JWT_SECRET -e PGRST_DB_URI=postgres://authenticator@db/postgres -e PGRST_DB_ANON_ROLE=anon postgrest/postgrest:v13.0.7)
sleep 2
python3 tests/local/rest.py "$db"
