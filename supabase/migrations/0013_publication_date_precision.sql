-- Proposal only. Run atomically. No records are published by this migration.
-- Classify legacy dated citations as day only after the four known draft
-- placeholders have been cleared or converted in a separately reviewed backfill.
alter table public.sources add column publication_date_precision text default 'day';
update public.sources set publication_date_precision='unknown' where published_on is null;
alter table public.sources alter column publication_date_precision drop default,
  alter column publication_date_precision set not null,
  add constraint source_publication_precision check (
    case publication_date_precision
      when 'unknown' then published_on is null
      when 'day' then published_on is not null and isfinite(published_on)
      when 'month' then published_on is not null and extract(day from published_on)=1
      when 'year' then published_on is not null and extract(doy from published_on)=1
      else false end
  );

-- Preserve existing exact-date writers. Partial dates require explicit precision.
create function tracker_private.source_date_precision() returns trigger
language plpgsql security invoker set search_path=pg_catalog as $$
begin
  if tg_op='INSERT' and new.publication_date_precision is null then
    new.publication_date_precision:=case when new.published_on is null then 'unknown' else 'day' end;
  elsif tg_op='UPDATE' and new.publication_date_precision=old.publication_date_precision
    and new.published_on is distinct from old.published_on then
    if new.published_on is null then new.publication_date_precision:='unknown';
    elsif old.publication_date_precision='unknown' then new.publication_date_precision:='day';
    end if;
  end if;
  return new;
end $$;
revoke all on function tracker_private.source_date_precision() from public,anon,authenticated,service_role;
create trigger source_date_precision before insert or update of published_on,publication_date_precision on public.sources
for each row execute function tracker_private.source_date_precision();

-- Keep 0009 visibility restrictions and ACLs. A legacy client sees no invented day.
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
      'title',s.title,'url',s.url,'published_on',case when s.publication_date_precision='day' then s.published_on end,
      'publication_date_precision',s.publication_date_precision,
      'publication_period',case s.publication_date_precision
        when 'month' then pg_catalog.to_char(s.published_on,'YYYY-MM')
        when 'year' then pg_catalog.to_char(s.published_on,'YYYY') end)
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
