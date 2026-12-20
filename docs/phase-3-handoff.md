# Phase 3 handoff

Originally stacked on feature/phase-2 at c270733. PR #3 was retargeted to main after PR #2 merged at 3979521. Hosted history through 0007 matched by name, version and SQL. All ten catalog fingerprints matched. No replay.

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

Resume PR #3 on Node 24 with Docker, Python 3 and Chromium available. Do not replay any hosted migration.

```sh
git switch feature/phase-3
git pull --ff-only
sha256sum supabase/migrations/0008_policy_detail.sql
sha256sum supabase/migrations/0009_source_jurisdiction.sql
npm ci
npm run lint && npm run typecheck && npm run build
npx playwright install chromium
bash supabase/tests/local/run.sh
bash supabase/tests/local/editor.sh
gh pr checks 3
```

## 0009 citation visibility

Hosted version `20261220034343` on `aepuljaucjizxtsqkuyn` matches [0009_source_jurisdiction.sql](../supabase/migrations/0009_source_jurisdiction.sql), SHA-256 `ec63a969b4252dab27009962956ea35a3a53742c08a69adde3bb28aac9c9aa9a`. Fresh history through 0008 matched the reviewed SQL and recorded verification statements. The RPC signature, grants, postgres owner and pg_catalog path are unchanged. Anonymous execution succeeded. Authenticated and service_role calls both failed with 42501.

Imports leave source jurisdiction_id null. An editor may supply a jurisdiction. It must match every linked parent for a primary citation to appear. A development-only link follows the visible development's jurisdiction. Standalone jurisdiction sources remain excluded. No records were rewritten. There were no affected hosted rows.

The local database runner exercises the real import and revision-checked save RPCs with simulated gateway claims. It reproduces the loss on 0008, verifies both citations on 0009, checks mismatches, draft parents, secondary and standalone sources, then rolls back the isolated fixture. The live function definition matched the local replay. No hosted fixtures were created.
