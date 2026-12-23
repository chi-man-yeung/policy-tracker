# Master classification v4 handoff

Migration 0016 is a local proposal. The installed public app requires the current hosted schema. Apply the migration and deploy the matching app only after separate approval.

## Approved migration procedure

Use an authenticated Supabase CLI session configured for the project owner. Obtain the approved migration checksum from the review. Verify the reviewed file with `sha256sum supabase/migrations/0016_master_v4.sql`.

Stage the migration in a temporary CLI project. Hosted history uses timestamps, while the repository's reviewed migration files are numbered. Fetch and reconcile the actual hosted history before adding the reviewed file.

```bash
migration_file="$(pwd)/supabase/migrations/0016_master_v4.sql"
migration_stage="$(mktemp -d)"
(
  cd "$migration_stage" || exit
  npx supabase init
  npx supabase link --project-ref aepuljaucjizxtsqkuyn
  npx supabase migration list --linked
  npx supabase migration fetch --linked
)
```

Compare the fetched migration names, versions and SQL to the approved history and repository migrations 0001–0015. Stop on any mismatch, unexpected entry, missing statement or already applied 0016. Check existing chart configs and source URLs against the new constraints before applying them. Confirm the constraints accept existing data. After reconciliation, stage the one approved file and check the CLI plan.

```bash
(
  cd "$migration_stage" || exit
  npx supabase migration new master_v4
  migration_target="$(find supabase/migrations -maxdepth 1 -name '*_master_v4.sql' -print)"
  test -f "$migration_file" && test -f "$migration_target" || exit 1
  cp "$migration_file" "$migration_target" || exit
  sha256sum "$migration_target"
  npx supabase db push --linked --dry-run
)
```

Continue only when the dry run lists exactly the reviewed new migration. Run these commands after approval.

```bash
(
  cd "$migration_stage" || exit
  npx supabase db push --linked
  npx supabase migration list --linked
)
types_file="$(mktemp)"
npx supabase gen types typescript --project-id aepuljaucjizxtsqkuyn --schema public > "$types_file" &&
  cp "$types_file" src/types/database.ts
git diff -- src/types/database.ts
npm run typecheck
```

Record the hosted version and check anonymous public reads and QA-field denial before deploying. Review the generated types and rerun the verification suite on the reviewed branch.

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
