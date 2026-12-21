# Verified publication for import 1259

Local proposal only. Migration 0012 requires separate approval and an atomic migration transaction. It adds two functions, no tables, no data changes and no new application credentials. Regenerate database types after approved application. Use the matching app revision. No review flag in a spreadsheet initiates publication.

## Selection and confirmation

In the admin dashboard choose **Preview verified batch**. Check the breakdown and the exact references. This step makes no content changes. Only after publication approval choose **Confirm publication of 293 Verified documents** once.

The database reads import audit event 1259 and matches its original raw review_status to saved policy IDs. Confidence is retained for provenance only. All workbook types are stored as policies. Developments will not appear as timeline events by virtue of this operation. The UI displays workbook types separately. Primary citations inherit policy visibility. Profiles remain unchanged.

The RPC checks the existing editor desk gateway, token, MFA and admin membership on every call. Only authenticated callers have the new RPC grant. The revision helper has no application grants. No IDs, dependency lists or review labels come from the browser. The confirmation binds the admin, phase, previous release event, document IDs, citations, relationships and reference revisions to the preview. Triggers audit each row and a verified_release event records the previous operation and exact changes. Confirmation serializes with editor writes and fails quickly on competing table writers. A repeated success with the same proof has no additional effects.

The gate requires 340 distinct original records, exactly 293 Verified and 47 Needs review. It rejects missing publication dates, missing leads or topics, wrong jurisdictions, unpublished parents, selected record edits since import, unexpected publication states and conflicting public dependencies. A single transaction publishes only needed jurisdictions, authorities and topics, verifies the links, then publishes the 293 policies. Any failure rolls back the entire transaction. The admin action expires the public-policies cache tag. Direct RPC clients cannot invalidate application caches.

## Reversal

Run the preview again. **Confirm withdrawal of 293 documents** returns the documents to draft first, then restores only the references changed by that release. It never deletes drafts or sources. Independently edited releases and shared public dependencies block automatic reversal. Resolve conflicts with editorial review. The import history control for deleting untouched drafts is unrelated and must not be used for withdrawal.

## Local verification

Use the disposable PostgreSQL and PostgREST suites in supabase/tests/local/run.sh and editor.sh. The synthetic import uses an isolated database and a reserved fixture event ID. Tests check the count, exclusions, dates, access, public visibility, retry, rollback, conflicts and withdrawal. No workbook data is required.
