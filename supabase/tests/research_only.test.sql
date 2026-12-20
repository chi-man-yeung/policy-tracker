begin;
do $$ begin
  if not (tracker_private.desk_catalog(repeat('b',64))->'statuses' @> '["research_only"]'::jsonb)
  then raise exception 'Import catalog missing research_only'; end if;
end $$;

insert into public.policies(slug,title,jurisdiction_id,instrument_type,status,is_published)
select 'sample-research','[SAMPLE] Research',id,'report','research_only',false
from public.jurisdictions where code='INTL';
do $$ begin
  if not exists(select 1 from public.policies where slug='sample-research'
    and status='research_only' and not is_published)
  then raise exception 'Research draft not saved'; end if;
end $$;
set local role anon;
do $$ begin
  if exists(select 1 from public.policy_overview where slug='sample-research')
    or public.policy_detail('sample-research') is not null
  then raise exception 'Research draft visible to public'; end if;
end $$;
rollback;
