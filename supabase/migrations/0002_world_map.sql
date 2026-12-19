-- =====================================================================
-- Migration 0002: world map + jurisdiction pages
-- Run AFTER policy_tracker_schema.sql (0001).
--
-- Adds:
--   * map position fields on jurisdictions (for tiny places like HK/SG)
--   * regulatory_stance enum  -> colours the map
--   * jurisdiction_profiles   -> hover card text + holistic overview
--   * map_regions             -> which map shapes belong to which
--                                jurisdiction (e.g. 27 EU states -> EU)
--   * sources.jurisdiction_id -> documents that belong to a jurisdiction
--   * jurisdiction_map view   -> one query feeds the whole map
-- =====================================================================

-- Map colour categories (edit to taste)
create type regulatory_stance as enum (
  'comprehensive_framework',   -- full regime in force
  'framework_in_progress',     -- legislation or rules being developed
  'partial_rules',             -- some rules (e.g. AML only)
  'restrictive',               -- heavy limits
  'prohibited',                -- ban
  'no_framework',              -- no specific rules
  'not_assessed'               -- not reviewed yet
);

-- Where to draw a marker for places too small to see on a world map
alter table jurisdictions
  add column lng double precision,
  add column lat double precision,
  add column show_marker boolean not null default false;

-- Hover card + jurisdiction page overview. One row per jurisdiction.
create table jurisdiction_profiles (
  jurisdiction_id   bigint primary key references jurisdictions(id) on delete cascade,
  stance            regulatory_stance not null default 'not_assessed',
  headline          text,        -- 1-2 lines shown in the hover card
  overview          text,        -- longer "big picture" for the jurisdiction page
  approach          text,        -- e.g. "Licensing regime run by the SFC and HKMA"
  lead_policy_id    bigint references policies(id) on delete set null,  -- the "current policy" on hover
  last_reviewed_on  date,
  is_published      boolean not null default false,
  updated_at        timestamptz not null default now()
);

create trigger jurisdiction_profiles_updated_at
  before update on jurisdiction_profiles
  for each row execute function public.set_updated_at();

-- Which shapes on the map belong to which jurisdiction.
-- iso_n3 = the numeric country code used by the world-atlas map data
-- (e.g. '344' = Hong Kong, '702' = Singapore, '276' = Germany).
-- Many shapes can point to one jurisdiction (all EU member states -> EU).
create table map_regions (
  iso_n3           text primary key,
  label            text,                         -- country name, for your own reference
  jurisdiction_id  bigint not null references jurisdictions(id) on delete cascade
);

create index map_regions_juris_idx on map_regions (jurisdiction_id);

-- Documents can now belong directly to a jurisdiction
-- (e.g. a country overview paper), not only to a policy or development.
alter table sources add column jurisdiction_id bigint references jurisdictions(id) on delete cascade;
alter table sources drop constraint if exists sources_check;
alter table sources add constraint sources_has_parent
  check (num_nonnulls(policy_id, development_id, jurisdiction_id) >= 1);
create index sources_jurisdiction_idx on sources (jurisdiction_id);

-- Public read rule for sources must now allow jurisdiction-level documents
drop policy if exists "public read published" on sources;
create policy "public read published" on sources
  for select using (
    public.is_editor()
    or exists (select 1 from policies p
               where p.id = sources.policy_id and p.is_published)
    or exists (select 1 from developments d
               where d.id = sources.development_id and d.review_status = 'published')
    or exists (select 1 from jurisdiction_profiles jp
               where jp.jurisdiction_id = sources.jurisdiction_id and jp.is_published)
  );

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table jurisdiction_profiles enable row level security;
alter table map_regions           enable row level security;

create policy "public read published" on jurisdiction_profiles
  for select using (is_published or public.is_editor());
create policy "editors write" on jurisdiction_profiles
  for all using (public.is_editor()) with check (public.is_editor());

create policy "public read" on map_regions for select using (true);
create policy "editors write" on map_regions
  for all using (public.is_editor()) with check (public.is_editor());

-- ---------------------------------------------------------------------
-- View that feeds the map: one row per published jurisdiction.
-- Hover card = headline + current policy + status + key date.
-- Click goes to /jurisdictions/{code}.
-- security_invoker = true so the access rules above still apply.
-- ---------------------------------------------------------------------
create view jurisdiction_map with (security_invoker = true) as
select
  j.id,
  j.code,
  j.name,
  j.region,
  j.lng,
  j.lat,
  j.show_marker,
  jp.stance,
  jp.headline,
  jp.last_reviewed_on,
  p.slug          as policy_slug,
  p.title         as policy_title,
  p.status        as policy_status,
  p.effective_on  as policy_effective_on,
  p.next_milestone,
  p.next_milestone_on,
  (select array_agg(r.iso_n3 order by r.iso_n3)
     from map_regions r where r.jurisdiction_id = j.id) as map_ids,
  (select count(*) from policies pp
    where pp.jurisdiction_id = j.id and pp.is_published) as policy_count
from jurisdictions j
join jurisdiction_profiles jp on jp.jurisdiction_id = j.id
left join policies p on p.id = jp.lead_policy_id and p.is_published;

-- ---------------------------------------------------------------------
-- Starter map data (check each code against the map file you use)
-- ---------------------------------------------------------------------
update jurisdictions set lng = 114.17, lat = 22.32, show_marker = true where code = 'HK';
update jurisdictions set lng = 103.82, lat = 1.35,  show_marker = true where code = 'SG';

insert into map_regions (iso_n3, label, jurisdiction_id)
select v.iso_n3, v.label, j.id
from (values
  ('344', 'Hong Kong',      'HK'),
  ('702', 'Singapore',      'SG'),
  ('392', 'Japan',          'JP'),
  ('826', 'United Kingdom', 'UK'),
  ('840', 'United States',  'US')
) as v(iso_n3, label, code)
join jurisdictions j on j.code = v.code
on conflict (iso_n3) do nothing;

-- EU member states all map to the EU jurisdiction
insert into map_regions (iso_n3, label, jurisdiction_id)
select v.iso_n3, v.label, j.id
from (values
  ('040','Austria'),('056','Belgium'),('100','Bulgaria'),('191','Croatia'),
  ('196','Cyprus'),('203','Czechia'),('208','Denmark'),('233','Estonia'),
  ('246','Finland'),('250','France'),('276','Germany'),('300','Greece'),
  ('348','Hungary'),('372','Ireland'),('380','Italy'),('428','Latvia'),
  ('440','Lithuania'),('442','Luxembourg'),('470','Malta'),('528','Netherlands'),
  ('616','Poland'),('620','Portugal'),('642','Romania'),('703','Slovakia'),
  ('705','Slovenia'),('724','Spain'),('752','Sweden')
) as v(iso_n3, label)
join jurisdictions j on j.code = 'EU'
on conflict (iso_n3) do nothing;

-- Profiles start unpublished: fill in headline/stance, then set is_published = true
insert into jurisdiction_profiles (jurisdiction_id)
select id from jurisdictions where code <> 'INTL'
on conflict do nothing;
