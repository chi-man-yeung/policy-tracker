# Phase 3 handoff

Base is feature/phase-2 at c270733. Keep this PR stacked on that branch. Hosted history through 0007 was verified, with no replay. No further hosted changes are approved.

## Checkpoint 1

Server-rendered /policies uses the anonymous invoker view, 200-row keyset reads, public-policies invalidation, keyword search, three filters, stable sorting and ten-row pages. The homepage links to the index. Search and sorting run in memory across published metadata. Revisit server-side search at higher volumes.


## Checkpoint 2

Detail pages resolve slugs against the same published catalog. Typecheck passed. The anonymous grants cover metadata and the latest development date only. Additional detail sections have empty states and an isolated loopback contract fixture. No hosted request for gated fields.

Review-only supabase/proposals/0008_policy_detail.sql SHA-256 58cf8b4c051db5e90c5cd279d49ab628b35c584ecba1f81e41b650dbadfb3b12. Outside migrations, never executed. Proposed single-slug anonymous RPC grants no table access. Decide whether primary links may inherit parent publication. Sources lack an independent publication flag and edits would become visible immediately. Excludes jurisdiction-level links and mismatched parents. Before enabling, review URLs for sensitive content, test SQL locally for all draft references and grants, obtain separate hosted approval and regenerate types. Replace loopback adapter with typed anonymous reads under public-policies.


## Checkpoint 3

/compare supports two or three distinct published policies, links from the directory and detail page, shareable GET selections and a keyboard-scrollable table with sticky row headings. No additional grants.


## Checkpoint 4

Playwright now exercises filters, pagination, details, safe citations, comparison and anonymous cache visibility across publication and withdrawal. Synthetic directory metadata is combined with disposable PostgREST responses in the fixture only. The mock detail response tests rendering, not the proposed SQL.


## Checkpoint 5

Review found narrow mobile row labels and an ambiguous link locator matching select options. Widened sticky headings, adjusted focus scrolling, targeted the link by role and corrected empty topic and singular result labels.

## Verification and resume

Local verification at cda3740 passed lint, typecheck, production build, all seven SQL tests, signed PostgREST probes and all 18 production Playwright tests. The first anonymous reads following publish and withdrawal reflect the change across home, directory, detail and comparison. Screenshots use synthetic data. The detail text, events and citation are a proposed response fixture only.

| View | Desktop | Mobile |
| --- | --- | --- |
| Index | [1440px](phase-3-screenshots/index-desktop.png) | [390px](phase-3-screenshots/index-mobile.png) |
| Detail | [1440px](phase-3-screenshots/detail-desktop.png) | [390px](phase-3-screenshots/detail-mobile.png) |
| Comparison | [1440px](phase-3-screenshots/compare-desktop.png) | [390px](phase-3-screenshots/compare-mobile.png) |

Resume PR #3 on Node 24 with Docker, Python 3 and Chromium available. Check the PR base is feature/phase-2. Do not replay any hosted migration.

```sh
git switch feature/phase-3
git pull --ff-only
sha256sum supabase/proposals/0008_policy_detail.sql
npm ci
npm run lint && npm run typecheck && npm run build
npx playwright install chromium
bash supabase/tests/local/run.sh
bash supabase/tests/local/editor.sh
gh pr checks 3
```

Next work requires review of the proposed disclosure boundary in checkpoint 2. Keep the proposal out of the migration runner until approval. If approved for local work, add denial and publication fixtures for every linked parent, exercise grants through PostgREST, verify ownership and fixed search path, and replace the loopback adapter. Repeat both suites and inspect the diff before any separate request for hosted application. Phase 2 authenticated hosted verification and Auth setup remain pending.
