# Standing rules

Follow these rules in every session.

## Editorial standards

- Keep the creator's name, username, email address and background out of the public website and all public-facing artefacts. This includes the UI, About page, footer, metadata, Open Graph data, JSON-LD, RSS, sitemap, README, package.json and any publicly served code or comments.
- Never link the public website to this GitHub repository. Use a neutral editorial voice and the approved site name Stablecoin & DeFi Oversight.
- The creator's GitHub username may appear in this private repository and in the GitHub no-reply commit address. The public-facing restrictions above still apply to files stored here.
- Never publish automated output without human approval. Treat all AI output as a draft.
- Never invent laws, dates, regulators, licence statuses or numbers. Prefix sample records with [SAMPLE] and keep them unpublished.
- Always show the unit, source and “as of” date for money and supply figures. Never mix units on one chart axis.
- Use judgment for routine fields and UI decisions within the requested task. Ask when a material product decision is unclear.

## Data and security

- Load both supabase and supabase-postgres-best-practices before touching Postgres.
- Never edit migrations 0001–0015 or any other migration that has run. Use a new numbered migration instead. Keep future schemas straightforward and maintainable.
- Respect RLS and use explicit column lists rather than `SELECT *`. Use the anonymous key for public reads and verify identity, MFA and role server-side for privileged actions.
- Keep service-role and OpenAI keys server-only. Never commit them.
- Every view read by public pages must respect RLS through `security_invoker = true`. Test each view to prove anonymous visitors cannot see unpublished rows.

## Public page design

- Use the existing navy `#142B3D`, teal `#006B68`, slate `#485D6B` and line `#D6E0E4` palette, a clean neutral tone and tabular numerals. KPI bars, clean bordered cards, interactive Recharts charts and sortable comparison tables are approved without a separate design-approval pause for each component.
- The site supports an internal team policy tracker, comparisons and monthly stablecoin market data. Preserve the approved site name and established typography.

## Browser safety

- Keep `.playwright-cli/` and `auth.json` in `.gitignore`.
- Never attach the browser to a personal logged-in profile.

## Definition of done for each phase

- Run `npm run lint`, `npm run typecheck`, `npm run build` and relevant tests. Frontend, chart and UI work needs targeted Playwright checks. Run the Docker PostgreSQL/PostgREST suites when changing SQL migrations, RLS or auth RPCs.
- Review UI work for accessibility, and provide desktop and mobile screenshots when they help review the change.
- Work through the requested task on a feature branch and report remaining hosted or deployment steps and decisions concisely.

## Project memory and approvals

- At the start of each session read docs/decisions.md and docs/phase-1-handoff.md. Check the current branch, working tree and actual migration history before relying on the handoff. Keep the decision log and handoff current at phase boundaries. Never store credentials in either file.
- Proceed through the requested task without pausing for minor schema or UI decisions. Stop on a security failure and document the exposure and proposed correction.
- Obtain explicit approval before hosted changes, handling new secrets, paid services, deployment, publication, or major schema or product changes. Use protected settings for credentials. Migration approval is limited to the named target and reviewed SQL. Never replay timestamped migrations based on filename differences.
- Keep signup disabled and expose only public and graphql_public through the Data API. Keep tracker_private and extensions outside it. Run fixtures locally. Any approved hosted fixture must roll back and leave no records.
- Use a feature branch and a pull request against main. Verify neutral Git identity and GitHub no-reply email before committing. Do not merge or deploy without approval. Previews require access protection and noindex. Use local screenshots if free protection is unavailable.

## Editing and future scope

- For policy editing, implement in-place updates to published policies for editors and admins with identity, MFA, role checks and audit logging. Withdrawing first is not mandatory.
- Retire hardcoded batch 1259 and 293-row publication gates after the enriched dataset is imported. Until then preserve existing behavior.
- Installing `recharts` with a React 19-compatible matching `react-is` version and connecting the existing market-data, report, chart, FX and policy-feature tables is approved. Apply the existing RLS and least-privilege boundaries.
