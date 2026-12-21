# Standing rules

Follow these rules in every session.

## Editorial standards

- Keep the creator's name, username, email address and background out of the public website and all public-facing artefacts. This includes the UI, About page, footer, metadata, Open Graph data, JSON-LD, RSS, sitemap, README, package.json and any publicly served code or comments.
- Never link the public website to this GitHub repository. Use a neutral editorial voice and the approved site name Stablecoin & DeFi Oversight.
- The creator's GitHub username may appear in this private repository and in the GitHub no-reply commit address. The public-facing restrictions above still apply to files stored here.
- Never publish automated output without human approval. Treat all AI output as a draft.
- Never invent laws, dates, regulators, licence statuses or numbers. Prefix sample records with [SAMPLE] and keep them unpublished.
- Always show the unit, source and “as of” date for money and supply figures. Never mix units on one chart axis.
- Ask the user before inventing a database field, a jurisdiction or a design direction.

## Data and security

- Load both supabase and supabase-postgres-best-practices before touching Postgres.
- Never edit a migration that has run. Propose a new numbered migration instead.
- Public pages may read published content only. Use explicit column lists, never `SELECT *`, and only the anon key.
- Keep service-role and OpenAI keys server-only. Never commit them.
- Every view read by public pages must respect RLS through `security_invoker = true`. Test each view to prove anonymous visitors cannot see unpublished rows.

## Public page design

- Use frontend-design before building or restyling any public page. Present a design plan naming colours, typefaces and layout. Get the user's approval before implementing it.
- Design for an editorial data publication. Avoid SaaS dashboard styling. Never use gradients, glassmorphism or grids of identical rounded cards. Use tabular numerals for every figure.

## Browser safety

- Keep `.playwright-cli/` and `auth.json` in `.gitignore`.
- Never attach the browser to a personal logged-in profile.

## Definition of done for each phase

- Pass lint, type-check and build.
- Review against web-design-guidelines and address the findings.
- Commit a passing Playwright smoke test.
- Show the user desktop and mobile screenshots.
- List all decisions the user needs to make.

Then stop and wait for the user to say “next”.

## Project memory and approvals

- At the start of each session read docs/decisions.md and docs/phase-1-handoff.md. Check the current branch, working tree and actual migration history before relying on the handoff. Keep the decision log and handoff current at phase boundaries. Never store credentials in either file.
- Proceed with reversible local work within the approved phase. Report phase, security and design results. Stop on a security failure and document the exposure and proposed correction.
- Obtain explicit approval before hosted changes, handling new secrets, paid services, deployment, publication, or major schema or product changes. Use protected settings for credentials. Migration approval is limited to the named target and reviewed SQL. Never replay timestamped migrations based on filename differences.
- Keep signup disabled and expose only public and graphql_public through the Data API. Keep tracker_private and extensions outside it. Run fixtures locally. Any approved hosted fixture must roll back and leave no records.
- Use a feature branch and a pull request against main. Verify neutral Git identity and GitHub no-reply email before committing. Do not merge or deploy without approval. Previews require access protection and noindex. Use local screenshots if free protection is unavailable.
