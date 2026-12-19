# Phase 1 decisions

## Public site

- Keep [SITE NAME] and an editorial voice until naming is approved. Private Git metadata is allowed. Public output must contain no creator attribution or repository link.
- Use the approved single-column policy index with rules between entries, white paper, navy ink (#142B3D), teal (#006B68), slate (#485D6B) and light rules (#D6E0E4). Self-host Source Serif 4 and Source Sans 3 via next/font/local. Use tabular figures.
- Render on the server with only the public anonymous client. Require only NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY. Keep future settings empty. Do not forward sessions.
- Read slug, title, jurisdiction_name and status from policy_overview. Ascending unique slug and an eight-row limit give stable bounded results without implying chronology. Distinguish an empty publication from a failed request. Revalidate successful reads after 60 seconds. Invalidate public-policies on publication changes before introducing editorial writes.

## Database boundaries

The supplied SQL defines the data model. Migrations 0001–0005 have run. Use a separately reviewed forward migration for any further change.

- Use invoker views and RLS for publication checks and explicit column grants for confidentiality. An authenticated user, including an editor, receives the same direct content access as an anonymous reader.
- A published point requires a published token and either no batch or a published batch. A fixed-path private definer helper checks batch state without granting batch reads. Prevent linked batch deletion and reassignment or unlinking of observations.
- Keep editor actions for a later phase. Verify identity, MFA and role per operation, validate inputs, restrict returned columns and audit writes. Never grant broad authenticated table access. Storage management already requires an editor and matching bucket. Public source files are readable by URL. Keep private material in private storage.
- Moving pg_trgm out of public removes Data API routes while preserving SQL search and the existing GIN index. SQL EXECUTE on extension routines remains possible. Keep extensions and tracker_private unexposed. Qualify extensions.similarity and OPERATOR(extensions.%) in restricted search paths.
- Keep signup disabled. Human approval is required to publish. Automated material remains draft. Use isolated local fixtures for tests. Approval to merge Phase 1 PR #1 covers only the merge into main. Deployment, public launch and Phase 2 remain separate decisions.
