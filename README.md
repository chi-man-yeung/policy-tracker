# Stablecoin & DeFi Oversight

Policy and market developments

The public site is a server-rendered index of published stablecoin and DeFi policies. A successful empty query displays “No policies have been published yet.” A failed read offers a fresh request without exposing database details.

## Local setup

1. Install Node.js 24 and run `npm ci`.
2. Copy `.env.example` to `.env.local`. Set only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from the approved Supabase project's Connect panel. Use its publishable key or legacy anon key. Leave all other names blank. Never put privileged credentials in public variables.
3. Run `npm run dev -- -H 127.0.0.1` and visit http://127.0.0.1:3000.
4. For production-mode testing run `npm run build` and `npm start -- -H 127.0.0.1`.

The homepage uses no browser cookies or authenticated session. It selects four fields from policy_overview, sorted by unique slug, limited to eight. Successful reads use a 60-second revalidation interval. Editorial actions invalidate the public-policies cache tag after commit. Fonts ship locally through next/font.

Browse published policies at /policies and compare them at /compare. The anonymous policy_detail lookup supplies summaries, provisions, developments and primary citations. /documents groups these citations by URL. /jurisdictions and /map show published profiles through the jurisdiction_map invoker view.

## Editorial workspace

The editorial server forwards the signed-in user’s JWT to a guarded PostgREST RPC. No editor database login is needed. Only the Auth invitation call uses a server-only service key. Hosted migrations through 0010 are complete.

Open /admin directly. Public pages contain no sign-in link. Editors need a provisioned role, password login and an authenticator code. Admins can also invite editors and inspect recent activity. Use the review queue and named sections to preview, save drafts, publish or withdraw. Withdraw before editing published records. Primary citations inherit publication from linked policies or developments. A supplied source jurisdiction must match every linked parent. Saving or deleting one can change public pages immediately. Numeric foreign keys correspond to the IDs shown in each section.

The import form accepts a UTF-8 CSV or an XLSX Documents sheet, up to 750,000 bytes, 500 rows and 64 columns. Use ISO dates, plain values and comma, semicolon or pipe separated topics. Map headers and resolve unfamiliar values with the JSON mapping box, for example `{"topic:Alternate spelling":"existing-slug"}`. Create new reference drafts separately. Resolve every error and review warnings before confirming the entire batch. Import history allows selective undo.

See [Phase 2 handoff](docs/phase-2-handoff.md) for setup gates. For a disposable end-to-end test after building, run `bash supabase/tests/local/editor.sh` with Docker, OpenSSL, Python 3 and Playwright Chromium. No hosted configuration is needed.

## Verification

Run `npm run lint`, `npm run typecheck`, `npm run build`, `npx playwright install --with-deps chromium` and `npm test`. Tests use isolated browser contexts, two production servers on loopback ports 3120 and 3121 and local fixtures on 4120 and 4121. The fixture rejects unexpected queries. Screenshots are in test-results. Never attach to a personal browser profile.

Run `bash supabase/tests/local/run.sh` with Docker, Bash, OpenSSL and Python 3 for a disposable database and signed JWT tests. This creates no hosted records. CI runs both checks on pushes and pull requests without hosted secrets.

## Database change control

Use a fresh dedicated Singapore project with public signup disabled. Review permissions and API exposure before migration. The approved hosted sequence is 0001_init, 0002_world_map, 0003_stablecoin_admin_ai, 0004_public_access_hardening, 0005_relocate_pg_trgm, 0006_editorial_audit, 0007_identity_bound_desk, 0008_policy_detail, 0009_source_jurisdiction and 0010_research_only. Never replay these against an existing installation. Match the hosted migration history by name and SQL before using the CLI. The management connector may assign timestamp versions. Do not run a blind database push.

0005 moved pg_trgm to extensions. Qualify search functions and operators when using restricted search paths. Keep extensions and tracker_private outside the Data API. After an approved change, verify grants, policies and REST access and regenerate types from the correct project with `supabase gen types typescript --project-id "$SUPABASE_PROJECT_ID" --schema public > src/types/database.ts` in an authenticated terminal. Review the diff. The importer and status menu read the `research_only` status from the database catalog after 0010 commits.

## Privacy and release

Keep the repository private and use a neutral Git author with a GitHub no-reply address. Use generic infrastructure names, domain privacy and no public author or repository attribution. Keep signup off. Store secrets only in protected settings. Never publish automated or sample content.

No deployment is configured. Before a separately approved preview, confirm Vercel access protection and prevent automatic production deployments. Use the two public settings in the preview environment only. Keep previews local if free protection is unavailable. The noindex header and metadata do not restrict access.

### Optional daily news

Set `INOREADER_FEED_URL` in the intended Vercel environment as a server-only sensitive variable before building that environment. Use the direct HTTPS JSON Feed output of the curated Inoreader tag. Keep the URL out of version control, client variables and logs. Leave unset to hide Daily news. The site reads the feed server-side about every 30 minutes and shows publication times in UTC. This feed never writes to the policy database.

### Publication dates

CSV and XLSX support an optional `publication_date_precision` column. Use text
cells for partial dates. Supply `YYYY-MM-DD` for day, `YYYY-MM` for month,
`YYYY` for year and a blank date for unknown. An empty precision is inferred
from the value. Conflicting precision and date values block confirmation.
Effective and access dates still require full days.

Migration 0013 exposes partial periods through the anonymous detail RPC and
leaves the exact date null for legacy readers. Importing partial dates and
editing sources with this client require the separately reviewed 0014 RPC
proposal. Until that is installed partial dates are blocked in preview and
the source form is withheld. Do not use older source editors for partial dates.
