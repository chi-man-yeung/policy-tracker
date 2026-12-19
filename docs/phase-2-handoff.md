# Phase 2 handoff

Branch `feature/phase-2` starts at `a5c6edc` on main. Read-only hosted history matched the five versions recorded in the Phase 1 handoff. PR #2 is for review. The hosted database is at 0007. Auth setup, invitations, publication, merge and deployment remain outside this approval.

## Approval boundary

Both migrations were approved at commit `714fb385df1091e0af7d7595508e7dd1c1e0a186` and applied only to Singapore project `aepuljaucjizxtsqkuyn`. Verify the reviewed checkout with `sha256sum supabase/migrations/000{6,7}_*.sql`.

| Migration | SHA-256 |
| --- | --- |
| [0006_editorial_audit.sql](../supabase/migrations/0006_editorial_audit.sql) | `07f6889b9f54705ab752dd1da324d99a92130b69675471c5490a038e97de3780` |
| [0007_identity_bound_desk.sql](../supabase/migrations/0007_identity_bound_desk.sql) | `f752b272c87f92d7d4ad4fba6b10604a3a323d9a25b45b1915c213c426c9ca0f` |

## Completed hosted steps 1–4

1. Preflight matched the five [Phase 1 versions](phase-1-handoff.md), names and exact SQL hashes. A clean PostgreSQL 17 replay with matching extension placement and search path produced matching catalogs for relations, columns, constraints, indexes, enums, views, triggers, policies, application routines and direct access. Public signup and anonymous sign-ins were disabled. Only public and graphql_public were exposed.
2. Transaction one recorded `0006_editorial_audit` as `20261219110403`. Precommit checks covered all existing reference rows, the three false defaults, five audit triggers, nullable accessed_on, RLS and direct privileges. Existing visibility was preserved for 19 jurisdictions, 45 authorities and 20 topics.
3. Transaction two recorded `0007_identity_bound_desk` as `20261219110425`. All seven function bodies, owners, paths and application permissions matched the local reference before commit. Each owner is postgres and each path is pg_catalog. The service role retained its existing two trigger ACLs and cannot execute the desk RPC or new helpers. The final catalog matched the replay. RLS covers all public tables, all four views are invoker views, and anon and authenticated have no sequence privileges. The public zero-row policy query returned 200. Anonymous editor_desk access returned 401 with 42501, confirming cache discovery without a manual refresh. Zero Auth users and zero role rows were present.
4. Regenerated public types from the target using the Supabase connector. The reviewed diff contains only the three is_published flags, nullable sources.accessed_on and editor_desk. Lint, typecheck, production build, all seven SQL files, signed PostgREST probes and 14 Playwright tests passed with isolated fixtures.

Each recorded SQL entry consists of the exact reviewed file followed by a read-only SELECT assertion that aborts the transaction on mismatch. For future reconciliation, check the SHA-256 of the indicated UTF-8 byte prefix against the file above and verify the complete recorded SQL separately. Never replay these versions based on filename or whole-entry checksum differences.

| Hosted version | Reviewed bytes | Whole recorded SQL SHA-256 |
| --- | ---: | --- |
| 20261219110403 | 2899 | `aae4bef1eb944c01b022e5ce5619efc16bd595d32d51685a635bb70d8094b968` |
| 20261219110425 | 20597 | `b406fefdc1fca8b735eb47d85e098b965d5df089622163c2fbc48e464fa34295` |

## Pending steps 5–6

5. With separate Auth and account approval, enable email/password and authenticator TOTP enrollment and verification while keeping both signup modes disabled. Verify the intended first admin independently, provision a confirmed Auth user and have a database administrator grant only that UUID the admin role in a reviewed transaction. No editor SQL login is needed. Use the protected local app against the approved project to sign in, confirm pre-MFA denial, enroll TOTP and verify an AAL2 session with a totp method. Keep tokens and enrollment data private. Only enable invitations after separate approval for the protected service key and code-based invite template.
6. Recheck RLS, invoker views, private schemas, trigger ACLs, anonymous reads and authenticated HTTP probes below. Use real sessions with known roles. POST `{"op":"access","payload":{}}` to `/rest/v1/rpc/editor_desk` with the publishable key and each user's bearer token. Expect anonymous 401, non-editor and AAL1 403, TOTP editor 200 with admin false and TOTP admin 200 with admin true. Confirm editor dashboard omits general audit data. Record only statuses and role outcomes. Defer unavailable sessions or draft assertions. No sample writes, invitations, publication, merge or deployment are part of this sequence.

## Edit and name-resolution protections

Published rows intentionally reject save, delete and review. Withdrawal is the only allowed direct editorial transition for a live record. Withdraw using the current revision, reload, edit the draft, review and explicitly republish. The row is absent from public results between withdrawal and republication. Every existing-row action locks the row and compares its xmin revision. Sources have no independent publication state. Since 0008, primary citations inherit parent publication. Publishing a development can still change the linked policy status through the existing history trigger.

Empty strings on save become SQL NULL before field casts. Required columns retain NOT NULL enforcement and whitespace-only values are rejected. Unspecified fields remain unchanged on update.

All seven functions defined or replaced by 0007 use pg_catalog alone. PostgreSQL implicitly searches the temporary namespace for relations and types even when omitted from search_path. Static relation and type references are qualified, dynamic targets use explicit schemas and quoted identifiers, and both inherited trigger bodies now resolve permanent objects explicitly. The disposable shadow test creates conflicting temporary names and checks the real audit and status history.

## Identity and grants

Next verifies the user with Auth, then forwards the same access token to PostgREST. The public index stays anonymous. There is no app SQL connection. Only Auth invitation delivery uses the service key. Assigning the invited user the editor role is a separate admin-JWT operation. No role or actor parameter controls who performs a write.

The only new grant is `GRANT EXECUTE ON FUNCTION public.editor_desk(text,jsonb) TO authenticated`. PUBLIC, anon, authenticated and service_role lose default execution of the four private helpers and the entry point before that grant. There are no new table, sequence or schema privileges. The definer has elevated database rights. Review the fixed search path, operation and column allowlists, bound values, locks and output projections as part of the authorization boundary. Keep public schema creation restricted and tracker_private unexposed.

PostgREST validates the signature. SQL requires session_user authenticator, active role authenticated, a non-anonymous unexpired JWT with sub matching auth.uid(), no legacy subject override, and a current editor or admin role locked through commit. Only the membership check for TOTP setup works before AAL2. Everything else requires AAL2 with totp in amr. The invite operation and general audit history require an admin. Import uses a catalog snapshot to detect intervening changes, a transaction lock, server-generated IDs and a forced draft state. Batch undo and audit evidence are atomic.

The gateway and database owners remain trusted. PostgreSQL settings alone cannot attest JWT signatures. A compromised authenticator login with arbitrary SQL, signing authority or database owner remains outside this guarantee. Never give the app that login or expose a setting-changing RPC. Confirm gateway identity and token format before hosted use. A stolen valid session can be replayed until expiry. Role removal takes effect on the next transaction. The service key still has inherent Supabase privileges even though app usage is confined to invitations.

Authorized JWT holders can invoke the RPC directly. Direct requests bypass the Next UI, including rich preview, client-side mapping choices and Next cache invalidation. SQL enforces permissions, allowed fields, draft import, transaction integrity and duplicate checks. URL normalization and preview-specific checks run in the server action. A direct publication can take the public cache revalidation interval to appear. Use the editorial UI for immediate invalidation. Catalog size and gateway request limits require monitoring.

## Evidence and reproduction

- Use Node 24, Docker, Python 3 and Chromium. Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build`, `bash supabase/tests/local/run.sh` and `bash supabase/tests/local/editor.sh`. CI runs both suites. Plain `npm test` skips database-dependent cases. The editor harness starts a fresh PostgreSQL 17 database with a real PostgREST gateway on loopback, ephemeral signed JWTs and a simulated Auth endpoint. It exercises the production Next server. No real codes, emails or sessions are used.
- Reference SQL tests use anon, authenticated non-editor and authenticated editor. They cover published policies with draft jurisdictions, authorities and topics. Existing invoker views, column grants, private routines, signed PostgREST requests and batch isolation are checked separately.
- Warm-cache acceptance uses the anonymous role and a counting fixture. Before each transition another request must return the expected content without a database read. The first anonymous request after publish and after withdrawal must immediately reflect the change. No post-change polling. The test uses a local synthetic record and destroys the whole database.
- The browser suite exercises role and MFA gates, an admin invitation stub, CSV and XLSX, formula rejection, mapping, invalid inputs, duplicates, re-import, blocked publication and selective undo. Desktop and mobile screenshots are under test-results. Review covered labels, native keyboard controls, focus indication, status messages and responsive layout.
- Hosted authenticated HTTP verification remains pending. No legitimate hosted sessions were supplied. On a protected runner independently confirm each user's role, inject a current user access JWT as `PT_ACCESS_TOKEN`, the approved anon key as `NEXT_PUBLIC_SUPABASE_ANON_KEY`, the verified role as `PT_ACCOUNT` (editor or non-editor) and a known existing unpublished slug as `PT_DRAFT_SLUG`. Run `node supabase/tests/hosted.mjs` once per role. Record status lines only. Expect four view reads and two empty draft reads at 200, 15 column denials at 403, four private routine and two trigram probes at 404, and two schema denials at 406. Do not create hosted fixtures for this test. If no draft exists, defer that assertion until one is available.

## Operational limits

- Sessions expire within an hour. Sign in again to renew. The Auth stub exercises the protocol boundary. Live enrollment, invitation delivery, recovery, gateway configuration and multi-instance cache propagation require protected verification.
- Import validates the complete file twice and serializes confirmations. The original filename, SHA-256, actor, time, raw rows, warnings, IDs and undo results live in audit_log. Original rows remain after undo. Deleting audit history would compromise undo safeguards. Do not purge it. The review queue and import history show up to 50 recent items each, activity up to 100. Table lists paginate.
- Use conventional XLSX worksheets with plain cells and the 1900 date system. Formulas are rejected in the selected sheet. CSV and research text are rendered as escaped text. No spreadsheet export or remote URL fetch exists. Non-policy annotations stay in provenance. Missing type or status requires an explicit mapping. Deduplication scans existing keys and may need indexing as volume grows.
- The in-repository documents did not include a standalone v3 specification. Verify parity before release. A protected preview, hosting, application of SQL and publication all remain separate decisions.
