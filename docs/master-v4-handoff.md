# Master classification v4 handoff

## Hosted migration record

The approved `0016_master_v4.sql` was applied atomically to Supabase project `aepuljaucjizxtsqkuyn` as hosted version `20261223164906`. The recorded SQL SHA-256 is `0dc75a3fdeb365b0b356a4ed78d4b885facefc9c23c0640d8eedcccef48992ee`. The reviewed file and hosted entry match. Do not replay it.

- Preflight reconciled migrations 0001–0015, including the documented verification statements appended to 0006 and 0007. Public signup was disabled. The three new URL and chart constraints each had zero existing violations.
- Anonymous REST reads of `policy_overview` and `stablecoin_monthly.source_granularity` returned HTTP 200. The monthly view returned zero rows. Anonymous reads of all 13 private policy QA and cost fields returned HTTP 401 with PostgreSQL code `42501`.
- Before and after migration, both the full policy table and batch 1259 contained 340 records, with 329 published and 11 drafts.
- Regenerated `src/types/database.ts` from the hosted `public` schema. Merge, deployment and enrichment remain separate operations.

## Before confirming enrichment

Run the read-only batch check in the SQL Editor.

```sql
select entry->'raw'->>'review_status' as original_review_status,
       p.is_published,
       count(*) as documents
from public.audit_log a
cross join lateral jsonb_array_elements(a.new_data->'imported') entry
left join public.policies p on p.id = (entry->>'id')::bigint
where a.id = 1259
  and a.table_name = 'document_import'
  and a.action = 'IMPORT'
group by 1, 2
order by 1, 2;
```

A null publication flag means a record listed in that batch is missing. Confirm the batch's publication state before enrichment. The existing 0012 release proof can reject a later initial publication after edits to the selected policies following audit event 1259.

Run `npm ci` and `npm run dev` on the reviewed branch with the two approved public Supabase variables in `.env.local`. Open `http://localhost:3000/admin`, sign in with the existing authenticator step and open Import. For existing rows choose **Enrich existing policies**. Select the workbook, choose **Read columns**, review mappings, then choose **Validate and preview**. Resolve any blocked or ambiguous matches before confirming. Review the proposed classification and summary updates, which take effect immediately on matching published policies after confirmation. Select **Confirm enrichment** only when the entire result is approved.

For a clean catalog or an add-on batch, choose **Create new drafts** and follow the same mapping and preview workflow. Select **Confirm draft import** only for new records. An optional classifier JSON must match the workbook on unique `doc_id` values. Imported records stay draft until a separate publication action.

The local contract-only dry run is available with `node scripts/verify-v4-batch.mjs /path/to/master-classified-v4.xlsx`. Catalog mapping and database matching are checked separately in the admin preview.

The attached workbook has 11 blank publication dates accompanied by a month or year precision marker. The preview warns on these rows. Draft import stores an unknown date and retains the supplied marker in provenance. Enrichment preserves the existing citations.
