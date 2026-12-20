-- Requires 0008. Retain its owner and ACL. A supplied jurisdiction must
-- match every linked parent, each already restricted to published rows.
create or replace function public.policy_detail(policy_slug text) returns jsonb
language sql stable security definer set search_path = pg_catalog
begin atomic
  with visible as (
    select p.id, p.jurisdiction_id, p.summary, p.key_provisions
    from public.policies p
    join public.jurisdictions j on j.id=p.jurisdiction_id and j.is_published
    where p.slug=policy_slug and p.is_published
      and (p.lead_authority_id is null or exists (
        select 1 from public.authorities a
        join public.jurisdictions aj on aj.id=a.jurisdiction_id and aj.is_published
        where a.id=p.lead_authority_id and a.is_published))
  ), events as (
    select d.id,d.jurisdiction_id,d.title,d.occurred_on,d.summary
    from public.developments d
    join visible p on p.id=d.policy_id
    join public.jurisdictions j on j.id=d.jurisdiction_id and j.is_published
    where d.review_status='published'
      and (d.authority_id is null or exists (
        select 1 from public.authorities a
        join public.jurisdictions aj on aj.id=a.jurisdiction_id and aj.is_published
        where a.id=d.authority_id and a.is_published))
  )
  select jsonb_build_object(
    'summary',p.summary,'key_provisions',p.key_provisions,
    'developments',coalesce((select jsonb_agg(jsonb_build_object(
      'title',e.title,'occurred_on',e.occurred_on,'summary',e.summary)
      order by e.occurred_on desc,e.id desc) from events e),'[]'::jsonb),
    'sources',coalesce((select jsonb_agg(jsonb_build_object(
      'title',s.title,'url',s.url,'published_on',s.published_on)
      order by s.published_on desc nulls last,s.id)
      from public.sources s
      where s.is_primary
        and (s.policy_id is null or (s.policy_id=p.id
          and (s.jurisdiction_id is null or s.jurisdiction_id=p.jurisdiction_id)))
        and (s.development_id is null or exists (
          select 1 from events e where e.id=s.development_id
            and (s.jurisdiction_id is null or s.jurisdiction_id=e.jurisdiction_id)))
        and (s.policy_id is not null or s.development_id is not null)
        and s.url ~* '^https?://[^/@[:space:]]+(/|$)'),'[]'::jsonb))
  from visible p;
end;
