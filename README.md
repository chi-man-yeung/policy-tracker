# [SITE NAME]

Phase 1 is a server-rendered index of published stablecoin and DeFi policies. A successful empty query displays “No policies have been published yet.” A failed read offers a fresh request without exposing database details.

## Local setup

1. Install Node.js 24 and run `npm ci`.
2. Copy `.env.example` to `.env.local`. Set only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from the approved Supabase project's Connect panel. Use its publishable key or legacy anon key. Leave all other names blank. Never put privileged credentials in public variables.
3. Run `npm run dev -- -H 127.0.0.1` and visit http://127.0.0.1:3000.
4. For production-mode testing run `npm run build` and `npm start -- -H 127.0.0.1`.

The server uses no browser cookies or authenticated session. It selects four fields from policy_overview, sorted by unique slug, limited to eight. Successful reads use a 60-second revalidation interval. Future publishing and unpublishing operations must invalidate the public-policies cache tag immediately. No editorial operations exist in this phase. Fonts ship locally through next/font.

## Verification

Run `npm run lint`, `npm run typecheck`, `npm run build`, `npx playwright install --with-deps chromium` and `npm test`. Tests use isolated browser contexts, two production servers on loopback ports 3120 and 3121 and local fixtures on 4120 and 4121. The fixture rejects unexpected queries. Screenshots are in test-results. Never attach to a personal browser profile.

Run `bash supabase/tests/local/run.sh` with Docker, Bash, OpenSSL and Python 3 for a disposable database and signed JWT tests. This creates no hosted records. CI runs both checks on pushes and pull requests without hosted secrets.

## Database change control

Use a fresh dedicated Singapore project with public signup disabled. Review permissions and API exposure before migration. The approved hosted sequence is 0001_init, 0002_world_map, 0003_stablecoin_admin_ai 0004_public_access_hardening and 0005_relocate_pg_trgm. Never replay these against an existing installation. Match the hosted migration history by name and SQL before using the CLI. The management connector may assign timestamp versions. Do not run a blind database push.

0005 moved pg_trgm to extensions. Qualify search functions and operators when using restricted search paths. Keep extensions and tracker_private outside the Data API. After an approved change, verify grants, policies and REST access and regenerate types from the correct project with `supabase gen types typescript --project-id "$SUPABASE_PROJECT_ID" --schema public > src/types/database.ts` in an authenticated terminal. Review the diff. The current generated types reflect the hosted schema through 0005.

## Privacy and release

Keep the repository private and use a neutral Git author with a GitHub no-reply address. Use generic infrastructure names, domain privacy and no public author or repository attribution. Keep signup off. Store secrets only in protected settings. Never publish automated or sample content.

No deployment is configured. Before a separately approved preview, confirm Vercel access protection and prevent automatic production deployments. Use the two public settings in the preview environment only. Keep previews local if free protection is unavailable. The noindex header and metadata do not restrict access.
