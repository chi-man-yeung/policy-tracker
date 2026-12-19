-- Dedicated tracker project. Keep privileged helpers outside the Data API.
create schema tracker_private;
revoke all on schema tracker_private from public, anon, authenticated;
grant usage on schema tracker_private to anon, authenticated;

alter function public.is_editor() set schema tracker_private;
alter function public.is_admin() set schema tracker_private;
alter function tracker_private.is_editor() set search_path = '';
alter function tracker_private.is_admin() set search_path = '';

alter table public.stablecoin_data_points
  alter column is_published set default false,
  drop constraint stablecoin_data_points_import_batch_id_fkey,
  add constraint stablecoin_data_points_import_batch_id_fkey
    foreign key (import_batch_id) references public.data_import_batches(id)
    on delete restrict;

create function tracker_private.keep_batch() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.import_batch_id is not null
     and new.import_batch_id is distinct from old.import_batch_id then
    raise exception 'Cannot detach or replace an import batch' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger keep_batch before update on public.stablecoin_data_points
  for each row execute function tracker_private.keep_batch();

create function tracker_private.batch_published(batch_id bigint)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.data_import_batches b
                 where b.id = batch_id and b.status = 'published');
$$;

-- Direct reads, including editor sessions, use only publication policies.
do $$
declare t text;
begin
  foreach t in array array[
    'policies','developments','policy_topics','topics','authorities',
    'jurisdictions','jurisdiction_profiles','map_regions','blockchains',
    'stablecoins','stablecoin_regulatory_status','stablecoin_metric_defs',
    'stablecoin_data_points'
  ] loop
    execute format('drop policy "editors write" on public.%I', t);
  end loop;
end $$;

alter policy "public read published" on public.policies using (is_published);
alter policy "public read published" on public.developments
  using (review_status = 'published');
alter policy "public read published" on public.policy_topics using (
  exists (select 1 from public.policies p where p.id = policy_id and p.is_published));
alter policy "public read published" on public.jurisdiction_profiles using (is_published);
alter policy "public read published" on public.stablecoins using (is_published);
alter policy "public read verified" on public.stablecoin_regulatory_status using (
  is_verified and exists (select 1 from public.stablecoins s
    where s.id = stablecoin_id and s.is_published));
alter policy "public read" on public.stablecoin_metric_defs using (is_active and is_public);
alter policy "public read published" on public.stablecoin_data_points using (
  is_published
  and (import_batch_id is null or tracker_private.batch_published(import_batch_id))
  and exists (select 1 from public.stablecoin_metric_defs m
    where m.id = metric_id and m.is_active and m.is_public)
  and (stablecoin_id is null or exists (select 1 from public.stablecoins s
    where s.id = stablecoin_id and s.is_published))
);

revoke create on schema public from public, anon, authenticated;
revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all sequences in schema public from public, anon, authenticated;
revoke all on all functions in schema public, tracker_private from public, anon, authenticated;
grant execute on function tracker_private.batch_published(bigint) to anon, authenticated;
grant execute on function tracker_private.is_editor() to authenticated;

grant select on public.policy_overview, public.jurisdiction_map,
  public.stablecoin_latest, public.stablecoin_monthly to anon, authenticated;

grant select (id, slug, title, short_title, status, instrument_type,
  jurisdiction_id, lead_authority_id, announced_on, effective_on,
  next_milestone, next_milestone_on, updated_at, is_published)
  on public.policies to anon, authenticated;
grant select (policy_id, occurred_on, review_status) on public.developments to anon, authenticated;
grant select (policy_id, topic_id) on public.policy_topics to anon, authenticated;
grant select (id, slug) on public.topics to anon, authenticated;
grant select (id, short_name) on public.authorities to anon, authenticated;
grant select (id, code, name, region, subregion, lng, lat, show_marker)
  on public.jurisdictions to anon, authenticated;
grant select (jurisdiction_id, stance, headline, last_reviewed_on, lead_policy_id)
  on public.jurisdiction_profiles to anon, authenticated;
grant select (jurisdiction_id, iso_n3) on public.map_regions to anon, authenticated;
grant select (stablecoin_id, jurisdiction_id, is_verified, status)
  on public.stablecoin_regulatory_status to anon, authenticated;
grant select (id, slug, is_published) on public.stablecoins to anon, authenticated;
grant select (id, slug) on public.blockchains to anon, authenticated;
grant select (id, slug, name, unit, aggregation, is_active, is_public)
  on public.stablecoin_metric_defs to anon, authenticated;
grant select (metric_id, stablecoin_id, blockchain_id, segment, granularity,
  period_start, value, is_estimate, is_published)
  on public.stablecoin_data_points to anon, authenticated;
