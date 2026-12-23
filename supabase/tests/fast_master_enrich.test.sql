begin;
set local statement_timeout = '8s';

insert into public.policies (slug, title, jurisdiction_id, instrument_type, official_url)
select 'bench-enrich-' || n, '[SAMPLE] Policy ' || n, j.id, 'report',
  'https://example.invalid/enrich/' || n
from generate_series(1,340) g(n)
cross join public.jurisdictions j where j.code = 'EU';

create temp table enrich_fixture on commit drop as
select p.id, p.jurisdiction_id, p.official_url, p.title,
  split_part(p.slug, '-', 3)::int as n,
  case split_part(p.slug, '-', 3)::int % 4
    when 0 then 'day' when 1 then 'unknown' when 2 then 'month' else 'year'
  end as precision
from public.policies p where p.slug like 'bench-enrich-%';

insert into public.sources (policy_id, url, archive_url, title, published_on, publication_date_precision)
select id, official_url || '?utm_source=source', official_url || '/archive',
  '[SAMPLE] Citation',
  case precision when 'day' then date '2025-01-07' when 'unknown' then null else date '2025-01-01' end,
  precision
from enrich_fixture
union all
select id, official_url || '/secondary',
  case when n in (2,3) then 'https://example.invalid/enrich/shared' end,
  '[SAMPLE] Secondary citation', null, 'unknown'
from enrich_fixture where n <= 178;

create temp table enrich_input on commit drop as
with filler as (
  select jsonb_object_agg('fixture_column_' || n, repeat('sample text ', 6)) as fields
  from generate_series(1, 57) g(n)
)
select id, n, jsonb_build_object(
  'title', title, 'jurisdiction', jurisdiction_id,
  'raw', filler.fields || jsonb_build_object(
    'doc_id', 'bench-doc-' || n, 'scope_tags', 'stablecoins',
    'source_url', case when n % 5 = 0 then 'https://example.invalid/unmatched' else official_url || '/?utm_source=input' end,
    'document_url', case when n % 5 <> 0 then official_url || '/archive' else '' end,
    'publication_date', case precision
      when 'day' then '2025-01-07' when 'month' then '2025-01'
      when 'year' then '2025' else '' end,
    'summary_ai', repeat('[SAMPLE] Summary text. ', 20), 'needs_review', 'true'
  )
) as item
from enrich_fixture cross join filler;

create temp table enrich_request on commit drop as
select jsonb_build_object('rows', jsonb_agg(item order by n desc)) as payload
from enrich_input;

create temp table enrich_preview (result jsonb) on commit drop;

do $$
declare
  request jsonb := (select payload from enrich_request);
  started timestamptz := clock_timestamp();
  result jsonb;
begin
  result := tracker_private.master_enrich(request);
  raise notice 'master_enrich preview: % ms', extract(epoch from (clock_timestamp() - started)) * 1000;
  insert into enrich_preview values (result);

  if (select count(*) from public.policies p join enrich_fixture f on f.id = p.id where p.external_doc_id is null) <> 340
    or (select count(*) from public.sources s join enrich_fixture f on f.id = s.policy_id) <> 518
  then raise exception 'Preview modified fixtures or fixture size is incorrect'; end if;
  if jsonb_array_length(result->'plan') is distinct from 340
    or exists (
      select 1
      from jsonb_array_elements(result->'plan') with ordinality r(entry, ord)
      join enrich_fixture f on f.n = 341 - r.ord
      join public.policies p on p.id = f.id
      where r.entry is distinct from jsonb_build_object('id', f.id::text, 'revision', p.xmin::text, 'errors', '[]'::jsonb)
    )
    or result->>'proof' is distinct from encode(sha256(convert_to(jsonb_build_array(request, result->'plan')::text, 'UTF8')), 'hex')
  then raise exception 'Wrong match, revision, input order or proof'; end if;
end $$;

savepoint rejected;
do $$
declare
  one_row jsonb := (select item from enrich_input where n = 1);
  blank_date jsonb := jsonb_set(one_row, '{raw}', one_row->'raw' || '{"source_url":"","document_url":""}');
  ambiguous jsonb := jsonb_set(one_row, '{raw}', one_row->'raw' || '{"source_url":"https://example.invalid/enrich/shared"}');
  no_match jsonb := jsonb_set(blank_date, '{jurisdiction}', '""');
  result jsonb;
begin
  blank_date := jsonb_set(blank_date, '{title}', '" [sample]   POLICY 1 "');
  result := tracker_private.master_enrich(jsonb_build_object(
    'rows', jsonb_build_array(blank_date, one_row, ambiguous, no_match)
  ));
  if result#>>'{plan,0,id}' is distinct from (select id::text from enrich_fixture where n = 1)
    or result#>>'{plan,1,errors,0}' is distinct from 'Multiple rows match this policy'
    or result#>>'{plan,2,errors,0}' is distinct from 'Ambiguous existing match'
    or result#>>'{plan,3,errors,0}' is distinct from 'No existing match'
  then raise exception 'Incorrect fallback, duplicate, ambiguous or missing match: %', result->'plan'; end if;

  result := tracker_private.master_enrich(
    (select payload from enrich_request) || jsonb_build_object('proof', repeat('0', 64))
  );
  if result is distinct from (select p.result from enrich_preview p)
    or exists (select 1 from public.policies p join enrich_fixture f on f.id = p.id where p.external_doc_id is not null)
  then raise exception 'Invalid proof modified policies or returned the wrong preview'; end if;
end $$;
rollback to savepoint rejected;

savepoint stale;
-- The update in this subtransaction acquires a new xmin without committing fixtures.
update public.policies set title = title where slug = 'bench-enrich-1';
do $$
declare
  previous jsonb := (select result from enrich_preview);
  result jsonb := tracker_private.master_enrich(
    (select payload from enrich_request) || jsonb_build_object('proof', previous->>'proof')
  );
begin
  if result ? 'count'
    or result#>>'{plan,339,revision}' is not distinct from previous#>>'{plan,339,revision}'
    or result->>'proof' is not distinct from previous->>'proof'
    or exists (select 1 from public.policies p join enrich_fixture f on f.id = p.id where p.external_doc_id is not null)
  then raise exception 'Stale proof accepted or revision did not change'; end if;
end $$;
rollback to savepoint stale;

savepoint precedence;
update public.policies set external_doc_id = 'bench-doc-1' where slug = 'bench-enrich-1';
do $$
declare
  row_one jsonb := (select item from enrich_input where n = 1);
  row_two jsonb := (select item from enrich_input where n = 2);
  tier_one jsonb := jsonb_set(row_two, '{raw,doc_id}', '"bench-doc-1"');
  tier_two jsonb := jsonb_set(
    jsonb_set(row_two, '{title}', '"[SAMPLE] Policy 3"'), '{raw,publication_date}', '"2025"'
  );
  excluded jsonb := jsonb_set(row_one, '{raw,doc_id}', '"missing-doc-id"');
  result jsonb;
begin
  result := tracker_private.master_enrich(jsonb_build_object('rows', jsonb_build_array(tier_one, tier_two, excluded)));
  if result#>>'{plan,0,id}' is distinct from (select id::text from enrich_fixture where n = 1)
    or result#>>'{plan,1,id}' is distinct from (select id::text from enrich_fixture where n = 2)
    or result#>>'{plan,2,errors,0}' is distinct from 'No existing match'
  then raise exception 'Incorrect precedence or assigned policies leaked into fallback maps'; end if;
end $$;
rollback to savepoint precedence;

do $$
declare
  request jsonb := (select payload from enrich_request) ||
    jsonb_build_object('proof', (select result->>'proof' from enrich_preview));
  started timestamptz := clock_timestamp();
  result jsonb;
begin
  result := tracker_private.master_enrich(request);
  raise notice 'master_enrich confirm: % ms', extract(epoch from (clock_timestamp() - started)) * 1000;
  if result is distinct from '{"count":340}'::jsonb
    or (select count(*) from public.policies p join enrich_fixture f on f.id = p.id
        where p.external_doc_id = 'bench-doc-' || f.n and p.scope_tags = array['stablecoins'] and p.needs_review) <> 340
  then raise exception 'Confirmation did not apply all 340 policies'; end if;
end $$;

rollback;
