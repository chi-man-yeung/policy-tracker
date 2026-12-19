# Phase 1 handoff

PR #1 brings phase-1-foundations into main. Scope covers the homepage, public client, generated types, database boundaries, CI and isolated regression tests. No editor interface, authenticated client, ingestion workflow or deployment. Wait for “next” before starting another phase.

## Phase 2 acceptance items

- [ ] **Authenticated hosted HTTP verification.** Use legitimate non-editor and editor sessions with signup disabled. Verify allowed public reads, denial of unpublished rows and all 15 sensitive columns, and rejection of private helpers, private schemas and both trigram RPC formats listed below. Record status codes for each role without tokens or personal data.
- [ ] **Immediate cache invalidation.** Invalidate the `public-policies` cache tag on successful publication and withdrawal. With a warm cache and isolated fixtures, prove that the first anonymous request after each change reflects it immediately, without waiting for the 60-second revalidation interval.

## Hosted state

Only policy-tracker in Singapore (aepuljaucjizxtsqkuyn) is in scope. The management API assigned the following versions. Reconcile by name and SQL before using migration tooling. Do not replay.

| Migration | Hosted version |
| --- | --- |
| 0001_init | 20261219045850 |
| 0002_world_map | 20261219045857 |
| 0003_stablecoin_admin_ai | 20261219045901 |
| 0004_public_access_hardening | 20261219045906 |
| 0005_relocate_pg_trgm | 20261219052154 |

Approved 0005 SHA-256 is `3373de295b6c1682c012e4fc07cfb8f946721139c86b7404a00d886ea8fdd072`. Regenerated src/types/database.ts after relocation.

## Post-migration evidence

- Hosted SQL confirmed pg_trgm in extensions, policies_title_trgm_idx valid and ready, identical-string similarity 1 and qualified match true. Four invoker views and RLS on all public tables.
- Exact application EXECUTE grants in public and tracker_private are tracker_private.batch_published(bigint) for both roles plus tracker_private.is_editor() for authenticated only. No public application routines, writes or sequence privileges for either role. Column grants match.
- Hosted anonymous GET /rest/v1/rpc/show_limit and POST /rest/v1/rpc/show_trgm with text/plain body policy both returned 404 (42883). Four private helper routes returned 404. Both private schema selections returned 406. Four public views returned 200 and 15 sensitive reads returned 401 (42501).
- A rolled-back hosted transaction exercised anon and authenticated with non-editor and editor subjects. All denied 15 sensitive columns and resolved neither public trigram signature. Qualified SQL search worked. Editor checks returned false and true respectively. Zero users and role records remained. No hosted authenticated HTTP session was available. Repeat gateway checks with a legitimate session when one exists.
- Signup and anonymous sign-ins disabled. Storage catalog showed zero objects. sources is public. ingestion-uploads is private, PDF only, 25 MiB maximum. Two authenticated object policies enforce editor membership and bucket identity for both existing and new rows. No live uploads were attempted.

## Reproduction and review

Follow README.md for setup. Local lint, typecheck, production build and six Playwright tests passed. Test screenshots are test-results/desktop.png and test-results/mobile.png. CI runs the application and database jobs independently. Check live PR status before any future merge.

Run `bash supabase/tests/local/run.sh` with Docker. The disposable database passed all five migrations, index and query tests, grants, RLS, batch transitions and deletion guards. Local PostgREST returned 404 for both trigram requests as anon and with signed non-editor and editor JWTs. Sensitive requests returned 401 or 403. Never install the test identity view on hosted Supabase.

Before a future release confirm protected preview availability, site naming, cache invalidation for changes to publication status and a separate deployment decision. Keep secrets out of chat and version control.
