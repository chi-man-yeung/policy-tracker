# Phase 1 decisions

## Public site

- Use “Stablecoin & DeFi Oversight” with the subtitle “Policy and market developments” and a neutral editorial voice. Private Git metadata is allowed. Public output must contain no creator attribution or repository link.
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

## Phase 2 local proposal

- Branch from main at a5c6edc. Initial scope covered reversible local work. Preserve the public layout, signup setting and direct-access grants. The repository contains no standalone v3 specification. Use the supplied scope and database vocabulary.
- Use server-side Supabase Auth validation, a short-lived HTTP-only access cookie and a transaction-scoped role check. Require verified TOTP and AAL2 for content operations. Restrict editor invitations and recent activity to admins. The original shared SQL connection design was superseded by the JWT-bound RPC below.
- Reuse the existing audit log for immutable batch provenance, original cells, normalized outcomes and undo evidence. Protect independently changed rows through audit triggers, row locks and foreign-key checks. Retain the history after undo. An absent research access date stays null.
- Existing jurisdictions, authorities and topics keep their visibility. New entries start as drafts. Publication checks linked references. Hidden jurisdictions or lead authorities suppress policies through RLS. Hidden topics disappear from public associations. Changes invalidate public-policies after commit.
- Document publication dates belong on sources. English titles take precedence over originals when supplied. Missing language uses the undetermined code und. Preserve instructions, relationships and review annotations as research metadata. No automated updates, approval or fetching of links.

## Phase 2 authentication revision

Use the caller's Supabase JWT through PostgREST and one guarded security-definer RPC for reads and transactional mutations. Retire the dedicated SQL credential and its proposed grants. The database validates the gateway context, subject, live membership, AAL2 and TOTP. Membership alone can be tested during enrollment. Keep the service key confined to the Auth invitation call. See the Phase 2 handoff for the exact grant, trust assumptions and tests. Approval at 714fb38 covered hosted migrations 0006 and 0007, public type regeneration and verification only. Both committed separately with read-only precommit checks. The handoff records both versions and checksums. Account provisioning, Auth settings, secrets, invitations, merge and deployment remain pending.

## Phase 3 review

- Stack feature/phase-3 on feature/phase-2. Use anonymous published policy_overview metadata for the directory, detail lookup and up to three policy columns. Keep user search terms and selections out of shared cache keys. Tag bounded reads with public-policies.
- Approved 0008 exposes summary, provisions, published event text and inherited primary links through an anonymous slug lookup. Edits to linked primary citations are public while their parent is published. See [verification and resume steps](phase-3-handoff.md).

## Phase 4

- List only jurisdictions with published profiles. The map uses the same data, with ISO region IDs, existing marker coordinates and an equivalent text list.
- The document library groups primary citations by URL and links to published policies. Keep standalone jurisdiction material and secondary sources out of this projection. Source editors see a warning about inherited publication. See [test evidence and screenshots](phase-4-handoff.md).

## 0010 — research material

Use `research_only` for material that provides research context without asserting an operative legal status. This classification is independent of review and publication. Both policy status and the optional new status on a development use the same enum. Imports still create drafts only. No existing record is reclassified.

The importer validates against the enum labels returned by the database catalog. The editor also loads choices from PostgreSQL. Neither should offer a fallback value when a database is still on 0009. Use the existing explicit mapping control for alternative spellings after checking their meaning. No automatic alias for “Published research” is added.

[0010_research_only.sql](../supabase/migrations/0010_research_only.sql) was applied as hosted version `20261220132755` after verifying history through 0009. SHA-256 `8fb61d586150fa1e42c89a485b77122787f7e97659d0ba3a05ac53fe3e87f589`. The affected tables remained empty. Publication rules, access grants and anonymous HTTP results were unchanged. Regenerated types matched the repository. PostgreSQL has no direct DROP VALUE operation.

## Public reading and navigation

- Home leads with policy search, grouped jurisdiction counts, the five most recent dated events and a 90-day UTC effective-date window. Market data is an empty placeholder.
- Documents groups citations under their published parent. Search includes citation titles and URLs, summaries and requirements. The earliest dated safe primary citation determines publication date and year. Unknown dates stay unknown. Full sources remain on the reader. Related reading uses shared topic and exact jurisdiction only.
- The UAE directory groups four regimes for navigation. Filters and timelines retain their distinct codes. Overviews quote up to two published, cited summaries, preferring in-force documents. Fewer than two produces a coverage notice. The currency comparison quotes paired clauses from the same cited federal document. Never derive positions from absence of material.
- Timeline uses published events only and separates future dates. The existing anonymous overview and per-document RPC remain tagged for publication and withdrawal. Cold reads can require one detail call per document, limited to eight concurrent calls per page. No new database permissions.

## Policy briefing revision

- The three attention lists and their Documents links share the same predicates. Effective dates include all future calendar days (UTC) and retain the actual recorded status. “Consultations open” means the published status is in_consultation. The anonymous projection has no consultation deadline. A milestone or announcement is never substituted. Recent publication uses the earliest fully dated, safe primary citation per document, through today.
- Jurisdiction counts use the anonymous reference list, including rows with zero documents. Each regime has its own totals. The Euro area follows the EU in navigation but its documents stay separate. Below three documents the page displays a coverage warning. Status counts are descriptive and never infer a framework position.
- The former separate updates list is omitted to avoid duplicating recent publications. Timeline remains linked. There is no tracker-added date in the public projection.
- Daily news is optional and excluded from policy totals. INOREADER_FEED_URL is server-only. Use an HTTPS JSON Feed output URL on www.inoreader.com or inoreader.com with no redirects. Render only dated items with external HTTP(S) article URLs and titles. Source is identified by the original host. Cache the ten most recent distinct articles for 30 minutes. Missing, invalid or failed feeds yield no section.

### Publication precision

- Keep precision on each primary citation. Never infer a publication day from an announcement, file timestamp, deadline or storage anchor. Render month and year periods verbatim in lists, citations, summaries and timelines. Order the original ISO strings, with a coarser period after dated entries in that period when descending.
- 0013 was applied as version 20261222011348. The four legacy draft dates were cleared before the migration and restored with month precision. Its public detail projection suppresses normalized anchor dates. No public table access was added.
- Migration 0014 was applied as version 20261222023624. It carries precision through catalog, import and source editing under the existing identity and MFA checks. Keep its reviewed SQL unchanged in the runner. Never replay it on the hosted database.

## Framework review proposal

Keep framework assessments separate from policy statuses. A research snapshot or weekly search can supply an unverified proposal only. Require an administrator to verify primary evidence and then explicitly publish a reviewed revision. See [framework review](framework-review.md) for the separate migration, seed and activation gates.

## Master-file restructure in progress

The requested master file is the authority for framework classifications, comparison metrics, document nature, granular topics and consultation closing dates. No new values have been inferred. The frontend comparison controls are a scaffold with empty cells until the supplied file's actual format and publication workflow are implemented. Removing the application monitoring endpoint keeps the feature unscheduled. Taiwan deletion and deployment remain incomplete pending the master file and dependency-safe execution.


## Internal team tracker direction · December 2026

This section supersedes conflicting earlier design and workflow decisions. Earlier sections remain as a record of the decisions made at the time. The app remains Next.js 16 and Supabase with the existing migrations 0001–0015, RLS, security-invoker public views and server-only secrets.

- Retain the approved site name, neutral editorial tone, tabular numerals and the navy `#142B3D`, teal `#006B68`, slate `#485D6B` and line `#D6E0E4` palette. KPI summary bars, bordered cards, interactive Recharts charts and sortable comparison tables are approved design patterns. Routine UI components do not need a separate design-approval pause.
- Work through requested tasks on a feature branch, make routine field and UI choices without unnecessary pauses, and run lint, typecheck, build and relevant tests. Use Docker PostgreSQL/PostgREST suites for changes to migrations, RLS or auth RPCs. Targeted Playwright checks suffice for frontend, chart and UI work. Report hosted and deployment steps that require approval.
- Future migrations should favor maintainable schemas. Editors and admins may edit published policies in place with authenticated, MFA- and role-checked operations and audit logging. Retire the hardcoded batch 1259 and 293-row gates after the enriched dataset is imported.
- Installing Recharts with a React 19-compatible matching `react-is` is approved for the monthly stablecoin dashboard. Connecting the existing stablecoin latest and monthly views, reports, charts, FX rates, feature definitions and policy features is approved, subject to the actual grants and RLS design.
- The visual restructure was deployed after the earlier master-file checkpoint. Taiwan's jurisdiction, two authorities and framework assessment were removed, with audit history retained. Comparison cells and the enriched master-file import remain outstanding.

### Grant audit before migration 0016

At the hosted 0015 state, anonymous and authenticated roles can select `stablecoin_latest` and `stablecoin_monthly`, which both use `security_invoker=true`, and selected columns from their base tables. Neither role has any SELECT grant on `analysis_reports`, `charts`, `fx_rates`, `feature_definitions` or `policy_features`. The public-read policies on several of those tables still call `tracker_private.is_editor()`, which anon cannot execute. A later migration must make those policies and any column grants consistent, preserve publication boundaries and test anon and authenticated access. The existing monthly view aggregates daily points and does not include directly imported monthly points. This audit does not authorize or apply migration SQL.

The existing GitHub Actions workflow still starts Docker-backed database suites on every push and pull request. Aligning that workflow with the new proportional testing rule is a separate implementation task; this rules-and-audit change does not alter CI.

## Master classification v2.0.1 proposal

The workbook status mapping preserves the classifications in the existing database enum. `adopted_pending` maps to `adopted`, `closed_awaiting_final` to `consultation_closed`, and `informational` to `research_only`. Enrichment preserves the existing reviewed status and effective date. An application date before the citation's publication date is a preview warning.

Migration 0016 keeps the 0012 release RPC intact. Confirm whether batch 1259 is published before enriching it. The old release proof refuses to publish if its selected rows were edited after audit event 1259.

The local proposal retains MFA in the editorial desk. Automatic approval review blocked removing that gate.


### Hosted application of 0016

Supabase project `aepuljaucjizxtsqkuyn` recorded `0016_master_v4` as version `20261223164906`. Both the reviewed file and recorded SQL have SHA-256 `0dc75a3fdeb365b0b356a4ed78d4b885facefc9c23c0640d8eedcccef48992ee`. The anonymous view and private-column checks passed, and batch 1259 remained at 329 published records and 11 drafts. The public types were regenerated from the applied schema. See the [handoff](master-v4-handoff.md) for verification details.

### Hosted application of 0017

Supabase project `aepuljaucjizxtsqkuyn` recorded `0017_fast_master_enrich` as version `20261223175543`. The reviewed file SHA-256 is `0e4c8da6253fdcfbe1753b6fdecd5194926ae17fd1d63dde3a399e65d9858a63`. The private enrichment function now builds its lookup maps once per call. Its privilege checks and the anonymous REST checks passed. The policy counts remained 340 total, 329 published and 11 drafts, and regenerated public types matched the repository byte for byte. See the [handoff](master-v4-handoff.md) for verification details.

## Policy reader and jurisdiction comparison

- Format the workbook's seven inline UAE requirements fields as a definition list. Display the separately labelled onshore PTSR context below the list. For other requirements, use top-level semicolons or sentence boundaries in longer prose. Preserve source links and editorial text.
- Standardize primary-source URLs for display deduplication. Preserve the original navigable URL and distinct webpage and download citations.
- Redirect the legacy individual-policy comparison route to Jurisdictions. The jurisdiction matrix uses anonymous published assessments, document metadata and policy feature values. Document counts use exact jurisdiction codes and exclude superseded records by default. The matrix keeps published feature values tied to their source policies and dates.

## Jurisdictions map standardization

- Keep published framework assessments as the shared map and comparison source. Use a published profile headline and review date when available through the existing public view. Keep nested map controls conditional on published assessments.
- Limit the comparison entry point, selectors and URL selections to HK, SG, EU, UK, US, JP, CN, AE, AE-ADGM, AE-DIFC and AE-DUB. Other published assessments remain available on the map.
- Keep editorial rewrites in the [read-only audit](jurisdictions-framework-audit.md) for review. The hosted profile inventory was empty and the audit covers all 25 live framework assessments separately.
