-- Contract constraints reflect src/lib/policy-contract.json v2.0.1.

alter table public.policies
  add column external_doc_id text unique,
  add column scope_tags text[] not null default '{}',
  add column primary_topic text,
  add column nature text,
  add column instrument_subtype text,
  add column source_tier text,
  add column attribution_caveat boolean not null default false,
  add column superseded_reason text,
  add column is_deregulatory_or_withdrawal boolean not null default false,
  add column reference_currency text,
  add column regulated_activity text[] not null default '{}',
  add column issuer_incorporation_req text,
  add column regime_scope text,
  add column co_authorities_text text,
  add column relevance text,
  add column tracker_record_type text,
  add column known_id_or_source_id text,
  add column parent_or_related_text text,
  add column supersedes_text text,
  add column has_dangling_ref boolean not null default false,
  add column application_date date,
  add column summary_ai text,
  add column ai_summary_source text,
  add column key_points text[] not null default '{}',
  add column needs_review boolean,
  add column review_reason text,
  add column suggested_status text,
  add column suggested_effective_date date,
  add column classified_layer text,
  add column fetch_status text,
  add column text_truncated boolean,
  add column classified_model text,
  add column input_tokens bigint check (input_tokens >= 0),
  add column cached_input_tokens bigint check (cached_input_tokens >= 0),
  add column output_tokens bigint check (output_tokens >= 0),
  add column estimated_cost_usd numeric check (estimated_cost_usd >= 0),
  add column classified_at timestamptz;

alter table public.policies
  add constraint policy_v4_primary_topic check (primary_topic = any(array['reserve_redemption','licensing','disclosure','defi_treatment','market_integrity','payments','aml_cft','consumer_protection','prudential','governance_risk','cross_border','tokenisation','cbdc_adjacent','market_adoption','tax_accounting'])),
  add constraint policy_v4_nature check (nature = any(array['primary_framework','guidance','supervisory_enforcement','consultation','consultation_conclusion','soft_policy','regulatory_research','market_report'])),
  add constraint policy_v4_source_tier check (source_tier = any(array['official_regulator','international_body','market_intelligence'])),
  add constraint policy_v4_superseded_reason check (superseded_reason = any(array['replaced','withdrawn','repealed','enacted_into_final'])),
  add constraint policy_v4_reference_currency check (reference_currency = any(array['aed_only','foreign_currency_only','aed_and_foreign_split','single_fiat','multi_fiat','asset_referenced','unspecified'])),
  add constraint policy_v4_issuer_incorporation_req check (issuer_incorporation_req = any(array['local_entity_required','foreign_permitted_with_recognition','distinguishes_domestic_foreign','unspecified'])),
  add constraint policy_v4_ai_summary_source check (ai_summary_source = any(array['fulltext','metadata_only','fallback_metadata'])),
  add constraint policy_v4_scope_tags check (scope_tags <@ array['stablecoins','defi','tokenized_deposits','virtual_assets_general','payments_general'] and array_position(scope_tags,null) is null and cardinality(scope_tags) <= 4),
  add constraint policy_v4_regulated_activity check (array_position(regulated_activity,null) is null and cardinality(regulated_activity) <= 5),
  add constraint policy_v4_key_points check (array_position(key_points,null) is null and cardinality(key_points) <= 5);

create index policies_nature_idx on public.policies (nature);

create index policies_source_tier_idx on public.policies (source_tier);

create index policies_primary_topic_idx on public.policies (primary_topic);

create index policies_regime_scope_idx on public.policies (regime_scope);

create index policies_consultation_closes_on_idx on public.policies (consultation_closes_on);

create index policies_application_date_idx on public.policies (application_date);

create index policies_scope_tags_idx on public.policies using gin (scope_tags);

create index policies_regulated_activity_idx on public.policies using gin (regulated_activity);

grant select (external_doc_id,scope_tags,primary_topic,nature,instrument_subtype,source_tier,attribution_caveat,superseded_reason,is_deregulatory_or_withdrawal,reference_currency,regulated_activity,issuer_incorporation_req,regime_scope,co_authorities_text,relevance,tracker_record_type,known_id_or_source_id,parent_or_related_text,supersedes_text,has_dangling_ref,application_date,summary_ai,ai_summary_source,key_points,summary,key_provisions,consultation_closes_on) on public.policies to anon,authenticated;

drop policy "editors write" on public.analysis_reports;

alter policy "public read published" on public.analysis_reports using (is_published);

drop policy "editors write" on public.charts;

alter policy "public read published" on public.charts using (is_published and (report_id is null or exists(select 1 from public.analysis_reports r where r.id=charts.report_id)));

drop policy "editors write" on public.fx_rates;

alter policy "public read" on public.fx_rates using (true);

drop policy "editors write" on public.feature_definitions;

alter policy "public read" on public.feature_definitions using (is_active);

drop policy "editors write" on public.policy_features;

alter policy "public read published" on public.policy_features using (exists(select 1 from public.policies p where p.id=policy_features.policy_id) and exists(select 1 from public.feature_definitions f where f.id=policy_features.feature_id));

drop policy "editors write" on public.stablecoin_deployments;

alter policy "public read published" on public.stablecoin_deployments using (exists(select 1 from public.stablecoins s where s.id=stablecoin_deployments.stablecoin_id));

drop policy "editors write" on public.stablecoin_jurisdiction_nexus;

alter policy "public read verified" on public.stablecoin_jurisdiction_nexus using (is_verified and exists(select 1 from public.stablecoins s where s.id=stablecoin_jurisdiction_nexus.stablecoin_id) and exists(select 1 from public.jurisdictions j where j.id=stablecoin_jurisdiction_nexus.jurisdiction_id));

grant select (id,slug,title,report_month,summary,body_md,is_published,published_at) on public.analysis_reports to anon,authenticated;

grant select (id,report_id,title,caption,chart_type,config,show_on_stablecoin_page,sort_order,is_published) on public.charts to anon,authenticated;

grant select (as_of,currency,usd_per_unit,source) on public.fx_rates to anon,authenticated;

grant select (id,slug,name,description,value_type,group_name,display_order,is_active) on public.feature_definitions to anon,authenticated;

grant select (policy_id,feature_id,value_bool,value_text,value_number,source_url,as_of) on public.policy_features to anon,authenticated;

grant select (name,symbol,peg_currency,issuer_name,backing) on public.stablecoins to anon,authenticated;

grant select (name,kind) on public.blockchains to anon,authenticated;

grant select (description,group_name,decimals,source_note,display_order) on public.stablecoin_metric_defs to anon,authenticated;

grant select (source_url) on public.stablecoin_data_points to anon,authenticated;

-- RLS on the underlying points filters drafts, batches, tokens and metrics before precedence.
create or replace view public.stablecoin_monthly with (security_invoker=true) as
with points as (
  select dp.metric_id,coalesce(dp.stablecoin_id,0) as token_id,
    coalesce(dp.blockchain_id,0) as chain_id,coalesce(dp.segment,'') as segment,
    date_trunc('month',dp.period_start)::date as month,
    dp.period_start,dp.granularity,dp.value
  from public.stablecoin_data_points dp
  where dp.is_published and dp.granularity in ('monthly','daily')
), grouped as (
  select metric_id,token_id,chain_id,segment,month,
    (array_agg(value order by period_start desc) filter(where granularity='monthly'))[1] as supplied,
    sum(value) filter(where granularity='daily') as total,
    avg(value) filter(where granularity='daily') as average,
    min(value) filter(where granularity='daily') as minimum,
    max(value) filter(where granularity='daily') as maximum,
    (array_agg(value order by period_start desc) filter(where granularity='daily'))[1] as last_daily,
    count(*) filter(where granularity='daily') as days
  from points group by metric_id,token_id,chain_id,segment,month
)
select m.slug as metric_slug,m.unit,s.slug as stablecoin_slug,b.slug as blockchain_slug,
  nullif(g.segment,'') as segment,g.month,
  coalesce(g.supplied,case m.aggregation when 'sum' then g.total when 'avg' then g.average
    when 'min' then g.minimum when 'max' then g.maximum else g.last_daily end) as value,
  case when g.supplied is null then g.days end as days_with_data,
  case when g.supplied is null then 'daily' else 'monthly' end as source_granularity
from grouped g join public.stablecoin_metric_defs m on m.id=g.metric_id and m.is_active and m.is_public
left join public.stablecoins s on s.id=g.token_id
left join public.blockchains b on b.id=g.chain_id;

-- Validate public URLs before granting direct column access.
alter table public.stablecoin_data_points add constraint point_public_source_url
  check (source_url is null or source_url ~* '^https?://[a-z0-9.-]+(:[0-9]+)?([/?#][^[:space:]]*)?$');
alter table public.policy_features add constraint feature_public_source_url
  check (source_url is null or source_url ~* '^https?://[a-z0-9.-]+(:[0-9]+)?([/?#][^[:space:]]*)?$');
alter table public.charts add constraint chart_public_config check (
  jsonb_typeof(config)='object'
  and config - array['metrics','stablecoins','chains','from','to','as_of','group_by','stacked','share']='{}'
  and not jsonb_path_exists(config,'$.* ? (@.type() == "object")')
  and not jsonb_path_exists(config,'$.*[*] ? (@.type() == "object" || @.type() == "array")')
);

drop policy "editors write" on public.sources;
alter policy "public read published" on public.sources using (
  is_primary and policy_id is not null and development_id is null
  and url ~* '^https?://[a-z0-9.-]+(:[0-9]+)?([/?#][^[:space:]]*)?$'
  and exists(select 1 from public.policies p where p.id=sources.policy_id
    and (sources.jurisdiction_id is null or sources.jurisdiction_id=p.jurisdiction_id))
);
grant select(id,policy_id,title,url,published_on,publication_date_precision)
  on public.sources to anon,authenticated;

alter policy "public read published" on public.developments using (
  review_status='published'
  and exists(select 1 from public.jurisdictions j where j.id=developments.jurisdiction_id)
  and (policy_id is null or exists(select 1 from public.policies p where p.id=developments.policy_id))
  and (authority_id is null or exists(select 1 from public.authorities a where a.id=developments.authority_id))
);
grant select(id,title,summary) on public.developments to anon,authenticated;

create or replace view public.policy_overview with (security_invoker = true) as
select
  p.id,
  p.slug,
  p.title,
  p.short_title,
  p.status,
  p.instrument_type,
  j.code       as jurisdiction_code,
  j.name       as jurisdiction_name,
  j.region,
  a.short_name as lead_authority,
  p.announced_on,
  p.effective_on,
  p.next_milestone,
  p.next_milestone_on,
  (select array_agg(t.slug order by t.slug)
     from policy_topics pt join topics t on t.id = pt.topic_id
    where pt.policy_id = p.id)                         as topics,
  (select max(d.occurred_on)
     from developments d
    where d.policy_id = p.id and d.review_status = 'published') as last_development_on,
  p.updated_at,
  p.external_doc_id,
  p.scope_tags,
  p.primary_topic,
  p.nature,
  p.instrument_subtype,
  p.source_tier,
  p.attribution_caveat,
  p.superseded_reason,
  p.is_deregulatory_or_withdrawal,
  p.reference_currency,
  p.regulated_activity,
  p.issuer_incorporation_req,
  p.regime_scope,
  p.co_authorities_text,
  p.relevance,
  p.tracker_record_type,
  p.known_id_or_source_id,
  p.parent_or_related_text,
  p.supersedes_text,
  p.has_dangling_ref,
  p.application_date,
  p.summary_ai,
  p.ai_summary_source,
  p.key_points,
  p.summary,
  p.key_provisions,
  p.consultation_closes_on,
  citation.title as citation_title,citation.url as citation_url,
  citation.publication_period,citation.publication_date_precision,
  coalesce((select jsonb_agg(jsonb_build_object('title',d.title,'occurred_on',d.occurred_on,'summary',d.summary)
    order by d.occurred_on desc,d.id desc) from public.developments d where d.policy_id=p.id),'[]') as public_developments
from policies p
join jurisdictions j on j.id = p.jurisdiction_id
left join authorities a on a.id = p.lead_authority_id
left join lateral (
  select s.title,s.url,s.publication_date_precision,
    case s.publication_date_precision when 'day' then s.published_on::text
      when 'month' then to_char(s.published_on,'YYYY-MM')
      when 'year' then to_char(s.published_on,'YYYY') end as publication_period
  from public.sources s where s.policy_id=p.id
  order by s.published_on nulls last,s.id limit 1
) citation on true;

create function tracker_private.master_url(link text) returns text
language sql immutable strict set search_path=pg_catalog as $$
  select lower(split_part(base,'/',1)) ||
    substr(base,length(split_part(base,'/',1))+1) ||
    coalesce((select '?'||string_agg(piece,'&' order by split_part(piece,'=',1),ord)
      from regexp_split_to_table(split_part(clean,'?',2),'&') with ordinality q(piece,ord)
      where piece<>'' and piece !~* '^(utm_|fbclid=|gclid=)'), '')
  from (select regexp_replace(split_part(clean,'?',1),'/+$','') as base,clean
    from (select regexp_replace(split_part(trim(link),'#',1),'^https?://','','i') as clean) u) v
$$;

create function tracker_private.master_patch(raw jsonb) returns jsonb
language sql immutable strict set search_path=pg_catalog as $$
  select coalesce(jsonb_object_agg(field, value),'{}') from (
    select key as field,case
      when key in ('scope_tags','regulated_activity','key_points') then
        (select coalesce(jsonb_agg(trim(part) order by ord),'[]') from
          string_to_table(value,case when key='key_points' then ' | ' else ';' end)
          with ordinality a(part,ord) where trim(part)<>'')
      when key in ('attribution_caveat','is_deregulatory_or_withdrawal','has_dangling_ref') then
        to_jsonb(coalesce(nullif(value,'')::boolean,false))
      else coalesce(to_jsonb(nullif(value,'')),'null')
      end as value
    from jsonb_each_text(raw) where key=any(string_to_array('scope_tags,primary_topic,nature,instrument_subtype,source_tier,attribution_caveat,superseded_reason,is_deregulatory_or_withdrawal,reference_currency,regulated_activity,issuer_incorporation_req,regime_scope,relevance,tracker_record_type,known_id_or_source_id,has_dangling_ref,application_date,summary_ai,ai_summary_source,key_points,needs_review,review_reason,suggested_status,suggested_effective_date,classified_layer,fetch_status,text_truncated,classified_model,input_tokens,cached_input_tokens,output_tokens,estimated_cost_usd,classified_at',','))
    union all
    select target,coalesce(to_jsonb(nullif(raw->>source,'')),'null')
    from (values ('external_doc_id','doc_id'),('co_authorities_text','co_authorities'),
      ('parent_or_related_text','parent_or_related_document'),('supersedes_text','supersedes_or_superseded_by'),
      ('consultation_closes_on','consultation_closing_date')) m(target,source) where raw ? source
  ) picked
$$;

create function tracker_private.master_apply(pid bigint, raw jsonb) returns void
language plpgsql set search_path=pg_catalog as $$
declare patch jsonb := tracker_private.master_patch(raw); assigns text;
begin
  if nullif(raw->>'doc_id','') is null or cardinality(array(select value from jsonb_array_elements_text(patch->'scope_tags'))) not between 1 and 4
    or (patch->>'source_tier'='market_intelligence' and
      (patch->>'nature' is distinct from 'market_report' or patch->>'application_date' is not null
       or patch->>'consultation_closes_on' is not null or nullif(raw->>'effective_date','') is not null))
  then raise exception 'Invalid master classification'; end if;
  if patch->>'reference_currency' like 'aed\_%' escape '\' and not exists (
    select 1 from public.policies p join public.jurisdictions j on j.id=p.jurisdiction_id
    where p.id=pid and (j.code='AE' or j.code like 'AE-%'))
  then raise exception 'AED scope requires a UAE jurisdiction';end if;
  select string_agg(format('%1$I=r.%1$I',field),',' order by field) into assigns from jsonb_object_keys(patch) x(field);
  execute format('update public.policies p set %s from jsonb_populate_record(null::public.policies,$1) r where p.id=$2',assigns)
    using patch,pid;
end $$;

create function tracker_private.master_enrich(payload jsonb) returns jsonb
language plpgsql set search_path=pg_catalog as $$
declare item jsonb; raw jsonb; targets bigint[]; chosen bigint; rev text; plan jsonb:='[]';
  seen bigint[]:='{}'; proof text; problems boolean:=false;
begin
  if coalesce(jsonb_array_length(payload->'rows'),0) not between 1 and 500 or octet_length(payload::text)>16000000
    then raise exception 'Invalid master batch'; end if;
  -- Keep the resolution and revisions stable while checking a confirmed plan.
  if nullif(payload->>'proof','') is not null then
    lock table public.policies,public.sources in share row exclusive mode;
  end if;
  for item in select value from jsonb_array_elements(payload->'rows') loop
    raw:=item->'raw';
    select array_agg(p.id order by p.id) into targets
    from public.policies p where p.external_doc_id=nullif(raw->>'doc_id','');
    if targets is null then
      select array_agg(p.id order by p.id) into targets
      from public.policies p where p.external_doc_id is null and (
        tracker_private.master_url(p.official_url) in (
          tracker_private.master_url(nullif(raw->>'source_url','')),tracker_private.master_url(nullif(raw->>'document_url','')))
        or exists(select 1 from public.sources s where s.policy_id=p.id and
          (tracker_private.master_url(s.url) in (tracker_private.master_url(nullif(raw->>'source_url','')),tracker_private.master_url(nullif(raw->>'document_url','')))
           or tracker_private.master_url(s.archive_url) in (tracker_private.master_url(nullif(raw->>'source_url','')),tracker_private.master_url(nullif(raw->>'document_url','')))))
      );
    end if;
    if targets is null then
      select array_agg(p.id order by p.id) into targets from public.policies p
      where p.external_doc_id is null and p.jurisdiction_id=(item->>'jurisdiction')::bigint
        and lower(regexp_replace(trim(p.title),'[[:space:]]+',' ','g'))=lower(regexp_replace(trim(item->>'title'),'[[:space:]]+',' ','g'))
        and exists(select 1 from public.sources s where s.policy_id=p.id and
          nullif(raw->>'publication_date','') is not distinct from
          case s.publication_date_precision when 'day' then s.published_on::text when 'month' then to_char(s.published_on,'YYYY-MM') when 'year' then to_char(s.published_on,'YYYY') end);
    end if;
    chosen:=targets[1];
    if coalesce(cardinality(targets),0)<>1 or chosen=any(seen) then
      problems:=true;
      plan:=plan||jsonb_build_object('errors',jsonb_build_array(
        case when targets is null then 'No existing match' when cardinality(targets)>1 then 'Ambiguous existing match' else 'Multiple rows match this policy' end));
    else
      select xmin::text into rev from public.policies where id=chosen;
      plan:=plan||jsonb_build_object('id',chosen::text,'revision',rev,'errors','[]'::jsonb);
      seen:=array_append(seen,chosen);
    end if;
  end loop;
  proof:=encode(sha256(convert_to(jsonb_build_array(payload-'proof',plan)::text,'UTF8')),'hex');
  if problems or payload->>'proof' is distinct from proof then
    return jsonb_build_object('proof',proof,'plan',plan);
  end if;
  for item in select jsonb_build_object('row',r.value,'target',p.value) from
    jsonb_array_elements(payload->'rows') with ordinality r(value,ord)
    join jsonb_array_elements(plan) with ordinality p(value,ord) using(ord)
  loop
    perform tracker_private.master_apply((item#>>'{target,id}')::bigint,item#>'{row,raw}');
  end loop;
  return jsonb_build_object('count',cardinality(seen));
end $$;

revoke all on function tracker_private.master_url(text),tracker_private.master_patch(jsonb),
  tracker_private.master_apply(bigint,jsonb),tracker_private.master_enrich(jsonb)
  from public,anon,authenticated,service_role;

create or replace function tracker_private.desk_import(payload pg_catalog.jsonb) returns pg_catalog.int4
language plpgsql set search_path=pg_catalog as $$
declare x pg_catalog.jsonb; r pg_catalog.jsonb; pid pg_catalog.int8; sid pg_catalog.int8; src pg_catalog.text; ids pg_catalog.int8[]; result pg_catalog.jsonb:='[]';
  digest pg_catalog.text:=payload->>'digest'; catalog pg_catalog.jsonb;
  precision_key text; period_value text; publication date;
begin
  catalog:=tracker_private.desk_catalog(digest);
  if digest is null or digest !~ '^[a-f0-9]{64}$' or (catalog->>'prior')::pg_catalog.bool
    or payload->>'snapshot' is distinct from md5(catalog::pg_catalog.text)
    or coalesce(length(payload->>'filename'),0) not between 1 and 200
    or coalesce(jsonb_array_length(payload->'rows'),0) not between 1 and 500
    or octet_length(payload::pg_catalog.text)>16000000 then raise exception 'Invalid or stale batch'; end if;
  for x in select value from jsonb_array_elements(payload->'rows') loop
    r:=x->'r';
    period_value:=nullif(r->>'publication_date','');
    precision_key:=coalesce(r->>'publication_date_precision',case when period_value is null then 'unknown' else 'day' end);
    if (case precision_key
        when 'unknown' then period_value is null
        when 'year' then period_value ~ '^[0-9]{4}$'
        when 'month' then period_value ~ '^[0-9]{4}-[0-9]{2}$'
        when 'day' then period_value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        else false end) is not true then raise exception 'Invalid date precision'; end if;
    publication:=(period_value||case precision_key when 'year' then '-01-01' when 'month' then '-01' else '' end)::date;
    if jsonb_typeof(x) is distinct from 'object' or x->'errors' is distinct from '[]'::pg_catalog.jsonb
      or nullif(trim(x->>'title'),'') is null or r->>'source_url' is null
      or (x->>'authority' is not null and not exists(select 1 from public.authorities where id=(x->>'authority')::pg_catalog.int8
        and jurisdiction_id=(x->>'jurisdiction')::pg_catalog.int8))
      or exists(select 1 from public.policies p left join public.sources s on s.policy_id=p.id
        where p.jurisdiction_id=(x->>'jurisdiction')::pg_catalog.int8 and lower(trim(p.title))=lower(trim(x->>'title'))
        and coalesce(s.published_on,p.announced_on) is not distinct from publication
        and (s.published_on is null or s.publication_date_precision=precision_key))
      then raise exception 'Invalid or duplicate document'; end if;
    insert into public.policies(slug,title,jurisdiction_id,lead_authority_id,instrument_type,status,summary,key_provisions,effective_on,official_url,created_by,is_published)
      values(gen_random_uuid()::pg_catalog.text,x->>'title',(x->>'jurisdiction')::pg_catalog.int8,(x->>'authority')::pg_catalog.int8,
        (x->>'type')::public.instrument_type,(x->>'status')::public.policy_status,nullif(r->>'summary_2_to_3_sentences',''),
        nullif(r->>'key_requirements_or_findings',''),nullif(r->>'effective_date','')::pg_catalog.date,r->>'source_url',auth.uid(),false)
      returning id into pid;
    if nullif(x#>>'{raw,doc_id}','') is not null then
      perform tracker_private.master_apply(pid,x->'raw');
    end if;
    insert into public.policy_topics(policy_id,topic_id) select pid,value::pg_catalog.int8 from jsonb_array_elements_text(x->'tags');
    ids:='{}';
    for src in select distinct value from unnest(array[r->>'source_url',nullif(r->>'document_url','')]) value where value is not null loop
      if src !~* '^https?://[^/@[:space:]]+(/[^[:space:]]*)?$'
        or exists(select 1 from public.sources where tracker_private.master_url(src) in (tracker_private.master_url(url),tracker_private.master_url(archive_url)) and policy_id is distinct from pid)
        or exists(select 1 from public.policies where tracker_private.master_url(official_url)=tracker_private.master_url(src) and id<>pid)
        then raise exception 'Invalid or duplicate URL'; end if;
      insert into public.sources(policy_id,url,title,language,published_on,publication_date_precision,accessed_on)
        values(pid,src,x->>'title',coalesce(nullif(r->>'language',''),'und'),publication,precision_key,
          nullif(r->>'accessed_date','')::pg_catalog.date) returning id into sid;
      ids:=ids||sid;
    end loop;
    result:=result||jsonb_build_object('id',pid::pg_catalog.text,'sources',ids,'title',x->>'title','raw',x->'raw',
      'line',jsonb_array_length(result)+2,'warnings',x->'warnings');
  end loop;
  insert into public.audit_log(table_name,action,row_id,changed_by,new_data) values('document_import','IMPORT',digest,auth.uid(),
    jsonb_build_object('filename',payload->>'filename','digest',digest,'count',jsonb_array_length(result),'imported',result));
  return jsonb_array_length(result);
end $$;

create or replace function public.editor_desk(op pg_catalog.text, payload pg_catalog.jsonb) returns pg_catalog.jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
  claims pg_catalog.jsonb:=current_setting('request.jwt.claims',true)::pg_catalog.jsonb;
  actor pg_catalog.uuid:=auth.uid(); membership public.app_role; admin pg_catalog.bool;
  t pg_catalog.text:=payload->>'table'; rid pg_catalog.int8; cols pg_catalog.text; pk pg_catalog.text; state pg_catalog.text;
  data pg_catalog.jsonb:=payload->'data'; k pg_catalog.text; v pg_catalog.text; names pg_catalog.text; vals pg_catalog.text; assigns pg_catalog.text;
  live pg_catalog.bool; rev pg_catalog.text; output pg_catalog.jsonb; opts pg_catalog.jsonb; catalog pg_catalog.jsonb;
begin
  if session_user <> 'authenticator' or current_setting('role') <> 'authenticated'
    or claims->>'role' is distinct from 'authenticated' or actor is null
    or claims->>'sub' is distinct from actor::pg_catalog.text
    or nullif(current_setting('request.jwt.claim.sub',true),'') is not null
    or claims->'is_anonymous' is distinct from 'false'::jsonb
    or coalesce((claims->>'exp')::pg_catalog.numeric,0)<=extract(epoch from clock_timestamp())
  then raise insufficient_privilege; end if;
  select role into membership from public.user_roles where user_id=actor for share;
  if membership is null or membership not in ('admin','editor') then raise insufficient_privilege; end if;
  -- A password session can learn only its own enrollment eligibility.
  if op='member' then return 'true'::pg_catalog.jsonb; end if;
  if claims->>'aal' is distinct from 'aal2'
    or not coalesce(claims->'amr' @> '[{"method":"totp"}]'::pg_catalog.jsonb,false)
    then raise insufficient_privilege; end if;
  admin:=membership='admin';
  if op='access' then return jsonb_build_object('admin',admin); end if;
  if op='invite' then
    if not admin then raise insufficient_privilege; end if;
    insert into public.user_roles(user_id,role) select id,'editor' from auth.users
      where id=(payload->>'invited')::pg_catalog.uuid and invited_at is not null and id<>actor;
    if not found then raise exception 'Invalid invitation'; end if;
    return to_jsonb('Invitation sent.'::pg_catalog.text);
  end if;
  if op='catalog' then
    catalog:=tracker_private.desk_catalog(payload->>'digest');
    return catalog||jsonb_build_object('snapshot',md5(catalog::pg_catalog.text));
  end if;
  if op='dashboard' then
    return jsonb_build_object('admin',admin,'queue',coalesce((select jsonb_agg(q) from (
      select 'policies' as kind,id,title from public.policies where not is_published
      union all select 'developments',id,title from public.developments where review_status!='published'
      union all select 'jurisdiction_profiles',jp.jurisdiction_id,coalesce(jp.headline,j.name)
        from public.jurisdiction_profiles jp join public.jurisdictions j on jp.jurisdiction_id=j.id where not jp.is_published
      union all select 'jurisdictions',id,name from public.jurisdictions where not is_published
      union all select 'topics',id,name from public.topics where not is_published
      union all select 'authorities',id,name from public.authorities where not is_published order by id desc limit 50
    ) q),'[]'),'batches',coalesce((select jsonb_agg(b) from (
      select id::pg_catalog.text,changed_at,changed_by,row_id,new_data->>'filename' as filename,new_data->>'count' as count
      from public.audit_log where table_name='document_import' and action='IMPORT' order by audit_log.id desc limit 50
    ) b),'[]'),'history',(select new_data->'imported' from public.audit_log where table_name='document_import'
      and action='IMPORT' and id=(payload->>'batch')::pg_catalog.int8),
    'audit',case when admin then coalesce((select jsonb_agg(a) from
      (select changed_at,changed_by,table_name,row_id,action from public.audit_log order by id desc limit 100) a),'[]') else '[]'::pg_catalog.jsonb end);
  end if;
  if op is distinct from 'list' then perform pg_advisory_xact_lock(612008); end if;
  if op='enrich' then return tracker_private.master_enrich(payload); end if;
  if op='import' then return to_jsonb(tracker_private.desk_import(payload)); end if;
  rid:=nullif(payload->>'id','')::pg_catalog.int8;
  if op='undo' then return to_jsonb(tracker_private.desk_undo(rid)); end if;
  -- Literal allowlist shared by list, insert and update. Never project private payloads.
  cols:=case t
    when 'policies' then 'slug,title,short_title,jurisdiction_id,lead_authority_id,instrument_type,status,summary,key_provisions,announced_on,consultation_closes_on,adopted_on,effective_on,next_milestone,next_milestone_on,official_url,superseded_by_id'
    when 'developments' then 'policy_id,jurisdiction_id,authority_id,type,title,summary,why_it_matters,occurred_on,significance,new_status'
    when 'sources' then 'policy_id,development_id,jurisdiction_id,url,title,publisher,document_type,language,published_on,publication_date_precision,accessed_on,archive_url,is_primary'
    when 'jurisdictions' then 'code,name,kind,region,subregion,parent_id,lng,lat,show_marker'
    when 'jurisdiction_profiles' then 'jurisdiction_id,stance,headline,overview,approach,lead_policy_id,last_reviewed_on'
    when 'topics' then 'slug,name,parent_id,description,tier,sort_order'
    when 'authorities' then 'jurisdiction_id,name,short_name,kind,website'
    else null end;
  if cols is null then raise exception 'Unknown section'; end if;
  pk:=case when t='jurisdiction_profiles' then 'jurisdiction_id' else 'id' end;
  state:=case t when 'developments' then 'review_status=''published''' when 'sources' then 'false' else 'is_published' end;
  if op='list' then
    if t='policies' then cols:=cols||',external_doc_id,scope_tags,primary_topic,nature,instrument_subtype,source_tier,attribution_caveat,superseded_reason,is_deregulatory_or_withdrawal,reference_currency,regulated_activity,issuer_incorporation_req,regime_scope,co_authorities_text,relevance,tracker_record_type,known_id_or_source_id,parent_or_related_text,supersedes_text,has_dangling_ref,application_date,summary_ai,ai_summary_source,key_points,needs_review,review_reason,suggested_status,suggested_effective_date,classified_layer,fetch_status,text_truncated,classified_model,input_tokens,cached_input_tokens,output_tokens,estimated_cost_usd,classified_at';end if;
    select jsonb_object_agg(name,choices) into opts from
      (select a.attname as name,jsonb_agg(e.enumlabel order by e.enumsortorder) choices
       from pg_catalog.pg_attribute a join pg_catalog.pg_enum e on e.enumtypid=a.atttypid
       where a.attrelid=('public.'||t)::pg_catalog.regclass and a.attname=any(string_to_array(cols,',')) group by a.attname) enum_values;
    execute format('select jsonb_agg(r) from (select xmin::pg_catalog.text as revision,%1$I::pg_catalog.text as record_id,%2$s as live,%3$s
      from public.%4$I where ($1 is null or %1$I=$1) order by %1$I desc limit 51 offset $2) r',pk,state,cols,t)
      into output using rid,least(5000000,greatest(0,(payload->>'offset')::pg_catalog.int4));
    if t='sources' then
      opts:=coalesce(opts,'{}')||jsonb_build_object('publication_date_precision',array['day','month','year','unknown']);
      select jsonb_agg(case row_item->>'publication_date_precision'
        when 'month' then jsonb_set(row_item,'{published_on}',to_jsonb(left(row_item->>'published_on',7)))
        when 'year' then jsonb_set(row_item,'{published_on}',to_jsonb(left(row_item->>'published_on',4)))
        else row_item end order by ord) into output
        from jsonb_array_elements(output) with ordinality item(row_item,ord);
    end if;
    return jsonb_build_object('rows',coalesce(output,'[]'),'options',coalesce(opts,'{}'));
  end if;
  if rid is not null then
    execute format('select xmin::pg_catalog.text,%s from public.%I where %I=$1 for update',state,t,pk)
      into strict rev,live using rid;
    -- Published policies can be saved against the current revision.
    if rev is distinct from payload->>'revision' or (live is distinct from (op='withdraw') and not (t='policies' and live and op='save'))
      then raise exception 'Invalid transition'; end if;
    if op='delete' then
      if tracker_private.desk_linked(('public.'||t)::pg_catalog.regclass,rid,false) then raise exception 'Linked'; end if;
      execute format('delete from public.%I where %I=$1',t,pk) using rid;
      return to_jsonb('Deleted.'::pg_catalog.text);
    end if;
    if op in ('publish','withdraw','review') and t<>'sources' then
      if t='policies' and op='publish' and exists (
        select 1 from public.policies p where p.id=rid and (
          not exists(select 1 from public.jurisdictions where id=p.jurisdiction_id and is_published)
          or exists(select 1 from public.authorities a join public.jurisdictions j on j.id=a.jurisdiction_id
            where (a.id=p.lead_authority_id or a.id in (select authority_id from public.policy_authorities where policy_id=p.id))
              and not (a.is_published and j.is_published))
          or exists(select 1 from public.policy_topics pt join public.topics tp on tp.id=pt.topic_id where pt.policy_id=p.id and not tp.is_published)))
      then return to_jsonb('Publish the linked jurisdiction, authorities and topics first.'::pg_catalog.text); end if;
      if t='developments' then
        update public.developments set review_status=(case op when 'publish' then 'published' when 'review' then 'in_review' else 'draft' end)::public.review_status,
          reviewed_by=actor,reviewed_at=now() where id=rid;
      elsif op<>'review' then
        execute format('update public.%I set is_published=$1 where %I=$2',t,pk) using op='publish',rid;
      else raise exception 'Invalid review'; end if;
      return to_jsonb('Review state updated.'::pg_catalog.text);
    end if;
  end if;
  if op is distinct from 'save' or jsonb_typeof(data) is distinct from 'object' or data='{}'
    then raise exception 'Invalid operation'; end if;
  for k,v in select key,value from jsonb_each_text(data) loop
    -- Normalize before type-specific checks and jsonb_populate_record casts.
    -- NOT NULL constraints reject cleared required fields on insert and update.
    if v='' then
      data:=jsonb_set(data,array[k],'null'::pg_catalog.jsonb);
      v:=null;
    end if;
    if not k=any(string_to_array(cols,',')) or (rid is not null and k=pk)
       or jsonb_typeof(data->k) in ('object','array') or length(v)>20000 or trim(v)=''
       or (k in ('url','official_url','archive_url','website') and v !~* '^https?://[^/@[:space:]]+(/[^[:space:]]*)?$')
       or (k='slug' and v !~ '^[a-z0-9-]+$')
       or (right(k,3)='_on' and v !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
       or (k='lat' and abs(v::pg_catalog.numeric)>90) or (k='lng' and abs(v::pg_catalog.numeric)>180)
    then raise exception 'Invalid field'; end if;
    names:=concat_ws(',',names,format('%I',k));
    vals:=concat_ws(',',vals,format('r.%I',k));
    assigns:=concat_ws(',',assigns,format('%1$I=r.%1$I',k));
  end loop;
  if rid is null then
    execute format('insert into public.%1$I (%2$s) select %3$s from jsonb_populate_record(null::public.%1$I,$1) r',t,names,vals) using data;
  else
    execute format('update public.%1$I d set %2$s from jsonb_populate_record(null::public.%1$I,$1) r where d.%3$I=$2',t,assigns,pk) using data,rid;
  end if;
  if t='policies' and live and not exists(
    select 1 from public.policies p join public.jurisdictions j on j.id=p.jurisdiction_id
    where p.id=rid and j.is_published and (p.lead_authority_id is null or exists(
      select 1 from public.authorities a join public.jurisdictions aj on aj.id=a.jurisdiction_id
      where a.id=p.lead_authority_id and a.is_published and aj.is_published))
  ) then raise exception 'Published policy requires published references'; end if;
  return to_jsonb('Saved.'::pg_catalog.text);
end $$;

