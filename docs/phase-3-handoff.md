# Phase 3 handoff

Base is feature/phase-2 at c270733. Keep this PR stacked on that branch. Hosted history through 0007 matched by name, version and SQL. All ten catalog fingerprints matched. No replay.

## Checkpoint 1

Server-rendered /policies uses the anonymous invoker view, 200-row keyset reads, public-policies invalidation, keyword search, three filters, stable sorting and ten-row pages. The homepage links to the index. Search and sorting run in memory across published metadata. Revisit server-side search at higher volumes.


## Checkpoint 2

Detail pages resolve slugs against the same published catalog. Typecheck passed. The anonymous grants cover metadata and the latest development date only. The approved migration supabase/migrations/0008_policy_detail.sql was promoted unchanged and recorded on aepuljaucjizxtsqkuyn as 20261219153409. SHA-256 58cf8b4c051db5e90c5cd279d49ab628b35c584ecba1f81e41b650dbadfb3b12 matches hosted SQL. The initial review comment is retained to preserve the bytes.

Hosted checks confirmed owner postgres, pg_catalog search path, anonymous execution, missing slug NULL, denial to authenticated and service_role and no visible hidden policies. Local rollback tests cover drafts, hidden references, primary sources, mixed parents and published developments. Primary citations inherit parent publication, so edits can become visible immediately. No table grants changed. Generated types gained just the RPC. The server uses the anonymous client and public-policies cache tag.

## Checkpoint 3

/compare supports two or three distinct published policies, links from the directory and detail page, shareable GET selections and a keyboard-scrollable table with sticky row headings. No additional grants.


## Checkpoint 4

Playwright now exercises filters, pagination, details, safe citations, comparison and anonymous cache visibility across publication and withdrawal. Synthetic directory metadata is combined with disposable PostgREST responses in the fixture only. The editor browser test also checks a real disposable PostgREST citation.


## Checkpoint 5

Review found narrow mobile row labels and an ambiguous link locator matching select options. Widened sticky headings, adjusted focus scrolling, targeted the link by role and corrected empty topic and singular result labels.

## Verification and resume

Local verification at cda3740 passed lint, typecheck, production build, all seven SQL tests, signed PostgREST probes and all 18 production Playwright tests. The first anonymous reads following publish and withdrawal reflect the change across home, directory, detail and comparison. Screenshots use synthetic data. The detail text, events and citation are a synthetic response fixture only.

| View | Desktop | Mobile |
| --- | --- | --- |
| Index | [1440px](phase-3-screenshots/index-desktop.png) | [390px](phase-3-screenshots/index-mobile.png) |
| Detail | [1440px](phase-3-screenshots/detail-desktop.png) | [390px](phase-3-screenshots/detail-mobile.png) |
| Comparison | [1440px](phase-3-screenshots/compare-desktop.png) | [390px](phase-3-screenshots/compare-mobile.png) |

Resume PR #3 on Node 24 with Docker, Python 3 and Chromium available. Check the PR base is feature/phase-2. Do not replay any hosted migration.

```sh
git switch feature/phase-3
git pull --ff-only
sha256sum supabase/migrations/0008_policy_detail.sql
npm ci
npm run lint && npm run typecheck && npm run build
npx playwright install chromium
bash supabase/tests/local/run.sh
bash supabase/tests/local/editor.sh
gh pr checks 3
```
