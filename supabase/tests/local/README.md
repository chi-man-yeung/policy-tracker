# Local permission checks through 0007

Run with Bash, Docker, Python 3 and OpenSSL from the repository root.

    bash supabase/tests/local/run.sh

The script creates a disposable internal Docker network without published ports, uses PostgreSQL 17 and PostgREST 13.0.7, and removes both containers on exit. Never load bootstrap.sql or the test identity view into a hosted project. The bootstrap simulates Auth and Storage and deliberately starts with broad grants. JWTs are signed with a random per-run key. The test-only identity view verifies the subject and role through auth.uid(). Direct PostgREST paths omit the Supabase gateway prefix /rest/v1.

## Later editor workflow

The authenticated database role has the same direct content permissions as anon. Application editors retain role membership only. Server operations must verify the user, MFA assurance and the required role for each action. Use narrow, audited operations with explicit input checks, output columns and per-table privileges. Check tracker_private.is_editor() or tracker_private.is_admin() in a trusted context using the verified caller identity. The admin check currently has no application EXECUTE grant. Never grant broad authenticated access or assume service_role has table privileges. Keep role checks and privileged logic out of exposed schemas. Review Storage policies separately. No editor workflow exists in this migration.

## Limits

This migration assumes a fresh dedicated project. Check ownership, existing column grants, extensions, exposed schemas, default privileges and hosted JWT behaviour before rollout. Schema-wide revocations affect existing public objects. Future migrations must check their own ACLs. The batch helper is callable by roles with direct SQL access, but is outside PostgREST. Linked points cannot be reassigned even for corrections.

## 0005 regression checks

The harness grants EXECUTE on pg_trgm functions before 0005 to reproduce the observed effective ACLs. It runs the move as a local owner. It does not simulate Supabase's privileged extension hook. The index OID and operator class must survive, ILIKE must use the existing GIN index with sequential scans disabled, and both qualified and search-path-resolved similarity operations must work. Keep extensions out of the exposed schemas. Use extensions.similarity and OPERATOR(extensions.%) for SQL with restricted search paths. SQL execution in extensions remains available. This change removes public REST routes, not extension functionality.
