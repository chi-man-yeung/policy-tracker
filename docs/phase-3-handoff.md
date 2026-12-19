# Phase 3 handoff

Base is feature/phase-2 at c270733. Keep this PR stacked on that branch. Hosted history through 0007 was verified, with no replay. No further hosted changes are approved.

## Checkpoint 1

Server-rendered /policies uses the anonymous invoker view, 200-row keyset reads, public-policies invalidation, keyword search, three filters, stable sorting and ten-row pages. The homepage links to the index. Search and sorting run in memory across published metadata. Revisit server-side search at higher volumes.

Resume with git switch feature/phase-3, git pull --ff-only and npm ci. Next add detail routes, review the public field grants, then implement comparison and fixture coverage. Run npm run lint, npm run typecheck, npm run build, bash supabase/tests/local/run.sh and bash supabase/tests/local/editor.sh. Never load fixtures into hosted Supabase.
