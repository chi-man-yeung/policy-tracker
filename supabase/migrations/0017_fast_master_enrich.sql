create or replace function tracker_private.master_enrich(payload jsonb) returns jsonb
language plpgsql set search_path = pg_catalog as $$
declare
  item record;
  application jsonb;
  targets bigint[];
  chosen bigint;
  plan jsonb := '[]';
  seen bigint[] := '{}';
  proof text;
  problems boolean := false;
begin
  if coalesce(jsonb_array_length(payload->'rows'),0) not between 1 and 500 or octet_length(payload::text)>16000000
    then raise exception 'Invalid master batch'; end if;

  -- Keep resolution and policy revisions stable until the confirmed writes finish.
  if nullif(payload->>'proof','') is not null then
    lock table public.policies, public.sources in share row exclusive mode;
  end if;

  for item in
    with policies as materialized (
      select p.id, p.external_doc_id, p.official_url, p.jurisdiction_id, p.title, p.xmin::text as revision
      from public.policies p
    ), legacy as materialized (
      select id, official_url, jurisdiction_id,
        lower(regexp_replace(trim(title), '[[:space:]]+', ' ', 'g')) as title_key
      from policies where external_doc_id is null
    ), citations as materialized (
      select s.policy_id, s.url, s.archive_url,
        case s.publication_date_precision
          when 'day' then to_char(s.published_on, 'YYYY-MM-DD')
          when 'month' then to_char(s.published_on, 'YYYY-MM')
          when 'year' then to_char(s.published_on, 'YYYY')
        end as pub_period
      from public.sources s join legacy p on p.id = s.policy_id
    ), doc_ids as (
      select external_doc_id, array_agg(id order by id) as ids
      from policies where external_doc_id is not null group by external_doc_id
    ), normalized_urls as materialized (
      select id as pid, tracker_private.master_url(official_url) as url_key from legacy
      union all
      select s.policy_id, tracker_private.master_url(link.url)
      from citations s cross join lateral (values (s.url), (s.archive_url)) link(url)
    ), urls as materialized (
      select url_key, array_agg(distinct pid order by pid) as ids
      from normalized_urls where url_key is not null group by url_key
    ), fallbacks as (
      select p.jurisdiction_id, p.title_key, coalesce(s.pub_period, '') as pub_period,
        array_agg(distinct p.id order by p.id) as ids
      from legacy p join citations s on s.policy_id = p.id
      group by p.jurisdiction_id, p.title_key, coalesce(s.pub_period, '')
    ), input as materialized (
      select ord, nullif(value#>>'{raw,doc_id}', '') as doc_id,
        tracker_private.master_url(nullif(value#>>'{raw,source_url}', '')) as source_url,
        tracker_private.master_url(nullif(value#>>'{raw,document_url}', '')) as document_url,
        nullif(value->>'jurisdiction', '')::bigint as jurisdiction_id,
        lower(regexp_replace(trim(value->>'title'), '[[:space:]]+', ' ', 'g')) as title_key,
        coalesce(value#>>'{raw,publication_date}', '') as pub_period
      from jsonb_array_elements(payload->'rows') with ordinality r(value, ord)
    ), matches as (
      select i.ord, coalesce(d.ids, u.ids, f.ids) as ids
      from input i
      left join doc_ids d on d.external_doc_id = i.doc_id
      left join urls su on d.ids is null and su.url_key = i.source_url
      left join urls du on d.ids is null and du.url_key = i.document_url
      left join lateral (
        select array_agg(distinct pid order by pid) as ids
        from unnest(su.ids || du.ids) as matched(pid)
      ) u on true
      left join fallbacks f on d.ids is null and u.ids is null
        and f.jurisdiction_id = i.jurisdiction_id and f.title_key = i.title_key
        and f.pub_period = i.pub_period
    )
    select m.ids, p.revision
    from matches m left join policies p on p.id = m.ids[1]
    order by m.ord
  loop
    targets := item.ids;
    chosen := targets[1];
    if coalesce(cardinality(targets),0)<>1 or chosen=any(seen) then
      problems := true;
      plan := plan || jsonb_build_object('errors',jsonb_build_array(
        case when targets is null then 'No existing match' when cardinality(targets)>1 then 'Ambiguous existing match' else 'Multiple rows match this policy' end));
    else
      plan := plan || jsonb_build_object('id',chosen::text,'revision',item.revision,'errors','[]'::jsonb);
      seen := array_append(seen,chosen);
    end if;
  end loop;

  proof := encode(sha256(convert_to(jsonb_build_array(payload-'proof', plan)::text,'UTF8')),'hex');
  if problems or payload->>'proof' is distinct from proof then
    return jsonb_build_object('proof',proof,'plan',plan);
  end if;
  for application in
    select jsonb_build_object('row',r.value,'target',p.value)
    from jsonb_array_elements(payload->'rows') with ordinality r(value,ord)
    join jsonb_array_elements(plan) with ordinality p(value,ord) using(ord)
    order by ord
  loop
    perform tracker_private.master_apply((application#>>'{target,id}')::bigint,application#>'{row,raw}');
  end loop;
  return jsonb_build_object('count',cardinality(seen));
end $$;

revoke all on function tracker_private.master_enrich(jsonb)
from public, anon, authenticated, service_role;
