-- Include reference changes and imported dependants in the existing private history.
create trigger audit_sources after insert or update or delete on public.sources
for each row execute function public.log_change();
create trigger audit_authorities after insert or update or delete on public.authorities
for each row execute function public.log_change();
create trigger audit_topics after insert or update or delete on public.topics
for each row execute function public.log_change();
create trigger audit_jurisdictions after insert or update or delete on public.jurisdictions
for each row execute function public.log_change();
create trigger audit_policy_topics after insert or update or delete on public.policy_topics
for each row execute function public.log_change();

-- Constant backfill preserves prior visibility. New rows are drafts.
alter table public.jurisdictions add column is_published boolean not null default true;
alter table public.authorities add column is_published boolean not null default true;
alter table public.topics add column is_published boolean not null default true;
alter table public.jurisdictions alter column is_published set default false;
alter table public.authorities alter column is_published set default false;
alter table public.topics alter column is_published set default false;

alter policy "public read" on public.jurisdictions using (is_published);
alter policy "public read" on public.topics using (is_published);
alter policy "public read" on public.authorities using (is_published and
  exists (select 1 from public.jurisdictions j where j.id=authorities.jurisdiction_id));
alter policy "public read published" on public.policies using (is_published and
  exists (select 1 from public.jurisdictions j where j.id=policies.jurisdiction_id) and
  (lead_authority_id is null or exists (select 1 from public.authorities a where a.id=policies.lead_authority_id)));
alter policy "public read published" on public.policy_topics using (
  exists (select 1 from public.policies p where p.id=policy_topics.policy_id) and
  exists (select 1 from public.topics t where t.id=policy_topics.topic_id));
alter policy "public read published" on public.jurisdiction_profiles using (is_published and
  exists (select 1 from public.jurisdictions j where j.id=jurisdiction_profiles.jurisdiction_id));
alter policy "public read published" on public.developments using (review_status='published' and
  exists (select 1 from public.jurisdictions j where j.id=developments.jurisdiction_id) and
  (policy_id is null or exists (select 1 from public.policies p where p.id=developments.policy_id)));
alter policy "public read" on public.map_regions using (
  exists (select 1 from public.jurisdictions j where j.id=map_regions.jurisdiction_id));
-- Do not infer a research access date from the file upload date.
alter table public.sources alter column accessed_on drop not null;
