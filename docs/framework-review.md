# Framework assessments · local proposal

## Review workflow

The document statuses and the assessment of a legal framework are independent. Migration 0015 has no content. The separately reviewable seed in `supabase/proposals/framework_seed.sql` contains the supplied 23 December 2026 snapshot. It creates missing references as drafts and never overwrites existing references. It can also fill the three UAE child codes and EA on a fresh local database where the editorial catalog is absent.

All 26 assessments start unverified. The input has 11 active, 5 adopted, 6 developing, 2 without a dedicated regime and 2 restrictive. These are research classifications, including partial frameworks. They are not publication decisions. The August 2025 FSB snapshot contains no complete set of individual scores. Do not infer them. EA has no independent assessment. Separate federal UAE, ADGM, DIFC and Dubai excluding DIFC. Preserve restrictions on use of dirham and foreign payment tokens.

Admin → Framework review shows the previous assessment, proposed assessment, evidence URLs and warnings. Check primary texts and remove unresolved statements, secondary-only claims and internal notes from all fields. Replace secondary links with official evidence. Confirm all claims and save a verified draft. Review that snapshot before explicitly publishing it. This stamps the verification date on save, never on import or search. Effective dates and developments are text so partial dates, multiple stages, uncertain dates and proposed commencement remain qualified. An assessment and its jurisdiction and parent must be published to appear anonymously.

The authenticated review function calls the existing JWT, TOTP and admin check. Revision checks reject stale decisions. The previous live row is archived in the same transaction as approval. The audit trigger captures changes and the actor. To correct a published assessment, draft a revision, verify it and approve the replacement. No document statuses are touched.

## Optional weekly monitor

No active schedule is included. After separate approval and a controlled test, the proposed Vercel cron configuration in `supabase/proposals/vercel-cron.json` would call GET /api/framework-check on Mondays around 01:00 UTC. Check Hobby timing and function duration before activation. Use three distinct sensitive Production values, never a NEXT_PUBLIC_ variable.

- OPENAI_API_KEY is a dedicated OpenAI project key, restricted to the Responses API. Configure spending alerts.
- CRON_SECRET is a random bearer token for Vercel Cron. Generate at least 32 random bytes and encode as hex.
- FRAMEWORK_QUEUE_SECRET is an independent random 32-byte value encoded as hex. Provision only the SHA-256 digest of the exact UTF-8 hex string in tracker_private.framework_monitor.digest via a protected parameterized owner connection. The singleton is initially empty. Rotate the digest and Vercel secret together. Never log arguments or request bodies.

The anon RPC for suggestions checks this separate capability. It can claim a weekly run or submit an unverified draft against a published revision. It cannot approve, verify or edit any assessment. There are no direct grants on private tables. Disable by removing the schedule and clearing the capability. No service-role credential is used.

Only published assessments go to OpenAI. The request uses gpt-6.1-terra, web search restricted to the reviewed source hosts, structured output, store disabled, two tool calls and 1,000 output tokens at most per assessment. Search evidence must include each proposed URL on a reviewed host. A URL match does not verify a claim. Reviewers must check the underlying source. The search can miss changes on other hosts. A new regulator may require a manual revision first.

At USD 1 per million input tokens, USD 5 per million output tokens and USD 10 per thousand search calls, 26 checks with 16,000 input tokens, 1,000 output tokens and two searches each are approximately USD 1.07 weekly or USD 4.62 per average month. This is an estimate, not a billing cap. Recheck [OpenAI pricing](https://developers.openai.com/api/docs/pricing/) and model availability before enabling.

The job claims one run per UTC week before paid requests, with at most six concurrent requests. It refuses more than 26 published assessments. Each assessment may have only one pending proposal. A failed check returns an aggregate error count with HTTP 502. A failed or interrupted run does not automatically retry paid work that week. Inspect the response and check missing regimes manually. Neither the baseline nor failure to find a change advances verification.

The application monitoring endpoint has been removed in the master-file restructure. The older monitoring section above describes an inactive historical proposal, not an available endpoint or active schedule.
