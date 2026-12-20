# Phase 4 handoff

Originally stacked on feature/phase-3 at ca9a846. Retargeted to main after PR #3 merged at b74c7ba. Hosted history is through 0009. Publication and deployment remain separate gates.

## Checkpoint 1

/jurisdictions and /jurisdictions/[code] use the anonymous jurisdiction_map invoker view. Require a public profile and public jurisdiction. Editorial headline, stance, review date and lead policy use existing grants. Public policies use the shared catalog. Both reads use public-policies invalidation.


## Checkpoint 2

/documents lists published primary citations, grouped by safe URL with policy backlinks, jurisdiction and text filters. Excludes standalone jurisdiction sources, secondary sources and storage paths. No document is fetched. At most six simultaneous 0008 reads per request. Cold loads scale with policy count, so reassess batching as coverage grows.


## Checkpoint 3

/map renders published ISO N3 coverage and show_marker coordinates, plus the same links as a keyboard-accessible list. Unmapped profiles stay in the list. Land paths are derived from public-domain [Natural Earth 1:110m](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson), grouped by ISO_N3_EH. Coordinates are equirectangular with x = 3 × (180 + longitude), y = 3 × (90 − latitude), rounded to one decimal. Generalised shapes can omit small territories. No remote tiles or public attribution metadata.


## Checkpoint 4

Added isolated profile RLS tests and desktop/mobile navigation, map, document filtering, deduplication, withdrawal and privacy assertions. Profile tests use disposable PostgREST and synthetic profile text. Policy examples are synthetic.


## Checkpoint 5

Nine SQL tests passed. Initial browser pass found a wrong expected longitude in the marker test. The fixture uses 114.17° E, so the projected x is 882.51. Corrected the assertion and adjusted mobile navigation wrapping.

## Checkpoint 6

All 24 browser tests passed. Visual review found the self-hosted font lacked an external link arrow. Switched to an inline SVG.

## Checkpoint 7 and resume

Source editing now warns about inherited publication. Keep this warning in the release containing 0008. Migration 0009 requires a supplied citation jurisdiction to match every linked parent. No additional hosted setup was performed. Hosted authenticated HTTP probes, first administrator, Auth settings and release are separate gates.

The public route build at 315f3f0 passed lint, typecheck, production build, all nine SQL tests, signed PostgREST and 24 production Playwright tests. The captures below use synthetic editorial content with seed geography. Review covered labelled controls, keyboard map and list navigation, visible focus, status text, safe external links, draft exclusion and narrow screens.

| Route | Desktop | Mobile |
| --- | --- | --- |
| Jurisdiction index | [1440px](phase-4-screenshots/jurisdictions-desktop.png) | [390px](phase-4-screenshots/jurisdictions-mobile.png) |
| Profile | [1440px](phase-4-screenshots/profile-desktop.png) | [390px](phase-4-screenshots/profile-mobile.png) |
| Library | [1440px](phase-4-screenshots/documents-desktop.png) | [390px](phase-4-screenshots/documents-mobile.png) |
| Map | [1440px](phase-4-screenshots/map-desktop.png) | [390px](phase-4-screenshots/map-mobile.png) |

Resume PR #4 on Node 24 with Docker, Python 3, OpenSSL and Chromium. The final base is main. Run the following to reproduce the final checks. Keep fixtures local. Review CI for the current commit before any release decision.

```sh
git switch feature/phase-4
git pull --ff-only
npm ci
npm run lint && npm run typecheck && npm run build
npx playwright install chromium
bash supabase/tests/local/run.sh
bash supabase/tests/local/editor.sh
gh pr checks 4
```
