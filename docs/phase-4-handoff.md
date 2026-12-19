# Phase 4 handoff

Stack feature/phase-4 on feature/phase-3 at ca9a846. Hosted history is through 0008. No more hosted changes, publication, deployment or merge.

## Checkpoint 1

/jurisdictions and /jurisdictions/[code] use the anonymous jurisdiction_map invoker view. Require a public profile and public jurisdiction. Editorial headline, stance, review date and lead policy use existing grants. Public policies use the shared catalog. Both reads use public-policies invalidation.

Resume with git switch feature/phase-4 && git pull --ff-only && npm ci. Next build /documents from 0008 primary links, /map from ISO regions and marker coordinates, then add synthetic tests and screenshots. Run npm run lint, npm run typecheck, npm run build, bash supabase/tests/local/run.sh and bash supabase/tests/local/editor.sh.

## Checkpoint 2

/documents lists published primary citations, grouped by safe URL with policy backlinks, jurisdiction and text filters. Excludes standalone jurisdiction sources, secondary sources and storage paths. No document is fetched. At most six simultaneous 0008 reads per request. Cold loads scale with policy count, so reassess batching as coverage grows.

Resume with git switch feature/phase-4 && git pull --ff-only. Next implement /map using published map_ids and marker positions. Then add database and browser coverage, capture screenshots and run the checkpoint 1 commands.
