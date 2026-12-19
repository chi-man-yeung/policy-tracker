# Phase 4 handoff

Stack feature/phase-4 on feature/phase-3 at ca9a846. Hosted history is through 0008. No more hosted changes, publication, deployment or merge.

## Checkpoint 1

/jurisdictions and /jurisdictions/[code] use the anonymous jurisdiction_map invoker view. Require a public profile and public jurisdiction. Editorial headline, stance, review date and lead policy use existing grants. Public policies use the shared catalog. Both reads use public-policies invalidation.

Resume with git switch feature/phase-4 && git pull --ff-only && npm ci. Next build /documents from 0008 primary links, /map from ISO regions and marker coordinates, then add synthetic tests and screenshots. Run npm run lint, npm run typecheck, npm run build, bash supabase/tests/local/run.sh and bash supabase/tests/local/editor.sh.

## Checkpoint 2

/documents lists published primary citations, grouped by safe URL with policy backlinks, jurisdiction and text filters. Excludes standalone jurisdiction sources, secondary sources and storage paths. No document is fetched. At most six simultaneous 0008 reads per request. Cold loads scale with policy count, so reassess batching as coverage grows.

Resume with git switch feature/phase-4 && git pull --ff-only. Next implement /map using published map_ids and marker positions. Then add database and browser coverage, capture screenshots and run the checkpoint 1 commands.

## Checkpoint 3

/map renders published ISO N3 coverage and show_marker coordinates, plus the same links as a keyboard-accessible list. Unmapped profiles stay in the list. Land paths are derived from public-domain [Natural Earth 1:110m](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson), grouped by ISO_N3_EH. Coordinates are equirectangular with x = 3 × (180 + longitude), y = 3 × (90 − latitude), rounded to one decimal. Generalised shapes can omit small territories. No remote tiles or public attribution metadata.

Resume with git switch feature/phase-4 && git pull --ff-only. Next cover anonymous publication boundaries, navigation and filters with isolated tests, run both suites and inspect desktop/mobile captures.

## Checkpoint 4

Added isolated profile RLS tests and desktop/mobile navigation, map, document filtering, deduplication, withdrawal and privacy assertions. Profile tests use disposable PostgREST and synthetic profile text. Policy examples are synthetic.

Resume with git switch feature/phase-4 && git pull --ff-only && npm ci. Run the checkpoint 1 commands using Node 24, Docker, Python 3 and Chromium. Review test-results/*.png for all four routes and confirm both runs on the latest SHA with gh run list --branch feature/phase-4.

## Checkpoint 5

Nine SQL tests passed. Initial browser pass found a wrong expected longitude in the marker test. The fixture uses 114.17° E, so the projected x is 882.51. Corrected the assertion and adjusted mobile navigation wrapping. Resume with checkpoint 4 verification and inspect map focus and links.

## Checkpoint 6

All 24 browser tests passed. Visual review found the self-hosted font lacked an external link arrow. Switched to an inline SVG. Resume with the final verification commands above and save the resulting screenshots.
