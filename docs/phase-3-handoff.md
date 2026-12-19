# Phase 3 handoff

Base is feature/phase-2 at c270733. Keep this PR stacked on that branch. Hosted history through 0007 was verified, with no replay. No further hosted changes are approved.

## Checkpoint 1

Server-rendered /policies uses the anonymous invoker view, 200-row keyset reads, public-policies invalidation, keyword search, three filters, stable sorting and ten-row pages. The homepage links to the index. Search and sorting run in memory across published metadata. Revisit server-side search at higher volumes.

Resume with git switch feature/phase-3, git pull --ff-only and npm ci. Next add detail routes, review the public field grants, then implement comparison and fixture coverage. Run npm run lint, npm run typecheck, npm run build, bash supabase/tests/local/run.sh and bash supabase/tests/local/editor.sh. Never load fixtures into hosted Supabase.

## Checkpoint 2

Detail pages resolve slugs against the same published catalog. Typecheck passed. The anonymous grants cover metadata and the latest development date only. Additional detail sections have empty states and an isolated loopback contract fixture. No hosted request for gated fields.

Review-only supabase/proposals/0008_policy_detail.sql SHA-256 58cf8b4c051db5e90c5cd279d49ab628b35c584ecba1f81e41b650dbadfb3b12. Outside migrations, never executed. Proposed single-slug anonymous RPC grants no table access. Decide whether primary links may inherit parent publication. Sources lack an independent publication flag and edits would become visible immediately. Excludes jurisdiction-level links and mismatched parents. Before enabling, review URLs for sensitive content, test SQL locally for all draft references and grants, obtain separate hosted approval and regenerate types. Replace loopback adapter with typed anonymous reads under public-policies.

Resume with git switch feature/phase-3 && git pull --ff-only. Next implement /compare, then test all three routes and capture screenshots. Leave the SQL slice paused.

## Checkpoint 3

/compare supports two or three distinct published policies, links from the directory and detail page, shareable GET selections and a keyboard-scrollable table with sticky row headings. No additional grants.

Resume with git switch feature/phase-3 && git pull --ff-only. Next add Playwright fixtures, verify withdrawal across routes, inspect mobile and desktop screenshots and run both local suites as above.

## Checkpoint 4

Playwright now exercises filters, pagination, details, safe citations, comparison and anonymous cache visibility across publication and withdrawal. Synthetic directory metadata is combined with disposable PostgREST responses in the fixture only. The mock detail response tests rendering, not the proposed SQL.

Resume with git switch feature/phase-3 && git pull --ff-only && npm ci. Run npm run lint && npm run typecheck && npm run build, bash supabase/tests/local/run.sh and bash supabase/tests/local/editor.sh with Chromium installed. Inspect test-results/*.png and confirm PR checks.

## Checkpoint 5

Review found narrow mobile row labels and an ambiguous link locator matching select options. Widened sticky headings, adjusted focus scrolling, targeted the link by role and corrected empty topic and singular result labels. Repeat checkpoint 4 verification and record final screenshots.
