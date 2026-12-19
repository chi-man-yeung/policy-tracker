-- =====================================================================
-- Migration 0003: stablecoin / DeFi focus, ASEAN + East Asia, admin
-- security, configurable automation, AI document ingestion, and the
-- stablecoin data hub (replaces the monthly Excel workflow).
-- Run AFTER 0001 (policy_tracker_schema.sql) and 0002 (world map).
--
-- Adds:
--   A. Topic tiers: stablecoins + DeFi = core; CBDC / tokenised deposits = adjacent
--   B. ASEAN + East Asia jurisdictions, regulators and map shapes
--   C. Admin hardening: is_admin(), audit log, storage rules
--   D. Automation sources and run log (editable in the admin portal)
--   E. AI ingestion jobs (paste a link / upload a PDF -> draft record)
--   F. Stablecoin hub: tokens, chains, flexible metric fields, data grid,
--      Excel import batches, saved charts, monthly analysis reports
--   G. Policy comparison matrix (feature definitions + values)
--   H. Fields and rules aligned to the monthly market-analysis workbook
--      (segments, price, FX, monthly view, evidence rules for licensing data)
-- =====================================================================

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------
create type topic_tier as enum ('core', 'related', 'adjacent');

create type stablecoin_backing as enum
  ('fiat_backed', 'crypto_backed', 'algorithmic', 'commodity_backed', 'hybrid', 'other');

create type stablecoin_reg_status as enum
  ('licensed', 'authorised', 'registered', 'sandbox', 'pending', 'restricted', 'not_authorised');

create type ingestion_status as enum
  ('queued', 'processing', 'needs_review', 'approved', 'rejected', 'failed');

-- =====================================================================
-- A. TOPICS: focus on stablecoins and DeFi
-- =====================================================================
alter table topics
  add column tier       topic_tier not null default 'related',
  add column sort_order int not null default 100;

update topics set tier = 'core',     sort_order = 10  where slug = 'stablecoins';
update topics set tier = 'related',  sort_order = 100 where slug in ('tokenisation', 'vasp', 'aml-travel-rule', 'payments');
update topics set tier = 'adjacent', sort_order = 200 where slug in ('cbdc', 'tokenised-deposits');

insert into topics (slug, name, tier, sort_order, description) values
  ('defi', 'Decentralised finance (DeFi)', 'core', 20,
   'Rules on DeFi protocols, DEXs, lending and on-chain activity')
on conflict (slug) do nothing;

-- Sub-topics under stablecoins
insert into topics (slug, name, tier, sort_order, parent_id)
select v.slug, v.name, 'core'::topic_tier, v.so, t.id
from (values
  ('issuer-licensing',      'Issuer licensing and authorisation', 'stablecoins', 11),
  ('reserves-backing',      'Reserves and backing assets',        'stablecoins', 12),
  ('redemption-rights',     'Redemption rights',                  'stablecoins', 13),
  ('disclosure-audit',      'Disclosure, attestation and audit',  'stablecoins', 14),
  ('custody-safeguarding',  'Custody and safeguarding',           'stablecoins', 15),
  ('foreign-stablecoins',   'Foreign-issued stablecoins',         'stablecoins', 16),
  ('distribution-retail',   'Distribution and retail access',     'stablecoins', 17),
  ('stablecoin-yield',      'Yield and interest on stablecoins',  'stablecoins', 18),
  ('stablecoin-tax',        'Tax treatment',                      'stablecoins', 19),
  -- Sub-topics under DeFi
  ('defi-protocol-rules',   'DeFi protocol and governance rules', 'defi',        21),
  ('defi-trading-lending',  'DEX, lending and staking',           'defi',        22),
  ('smart-contract-risk',   'Smart contract and security risk',   'defi',        23)
) as v(slug, name, parent_slug, so)
join topics t on t.slug = v.parent_slug
on conflict (slug) do nothing;

-- Regulatory stance on the map now means: stance on STABLECOINS / DeFi
comment on type regulatory_stance is
  'Stance on stablecoin and DeFi regulation (not digital assets in general).';

-- Free-form tags + AI provenance on policies and developments
alter table policies
  add column tags text[] not null default '{}',
  add column ai_assisted boolean not null default false;
alter table developments
  add column tags text[] not null default '{}',
  add column ai_assisted boolean not null default false;

create index policies_tags_idx     on policies     using gin (tags);
create index developments_tags_idx on developments using gin (tags);

-- =====================================================================
-- B. ASEAN + EAST ASIA
-- =====================================================================
alter table jurisdictions add column subregion text;   -- 'ASEAN', 'East Asia', ...

-- Coverage: significant ASEAN markets, East Asia, UAE (plus EU / UK / US).
-- Other ASEAN members can be added later from the admin portal.
insert into jurisdictions (code, name, kind, region, subregion) values
  ('ID', 'Indonesia',            'country', 'Asia-Pacific', 'ASEAN'),
  ('MY', 'Malaysia',             'country', 'Asia-Pacific', 'ASEAN'),
  ('TH', 'Thailand',             'country', 'Asia-Pacific', 'ASEAN'),
  ('PH', 'Philippines',          'country', 'Asia-Pacific', 'ASEAN'),
  ('VN', 'Vietnam',              'country', 'Asia-Pacific', 'ASEAN'),
  ('KR', 'South Korea',          'country', 'Asia-Pacific', 'East Asia'),
  ('CN', 'Mainland China',       'country', 'Asia-Pacific', 'East Asia'),
  ('TW', 'Taiwan',               'country', 'Asia-Pacific', 'East Asia'),
  ('AE', 'United Arab Emirates', 'country', 'Middle East',  'Gulf'),
  -- Reference-only: they appear in stablecoin licensing data. Their profile
  -- pages stay unpublished (hidden) until you decide to cover them.
  ('SV', 'El Salvador',          'country', 'Americas',     null),
  ('KZ', 'Kazakhstan',           'country', 'Central Asia', null)
on conflict (code) do nothing;

insert into jurisdictions (code, name, kind, region, parent_id)
select 'US-NY', 'New York State', 'subnational', 'Americas', id
from jurisdictions where code = 'US'
on conflict (code) do nothing;

update jurisdictions set subregion = 'ASEAN'     where code = 'SG';
update jurisdictions set subregion = 'East Asia' where code in ('HK', 'JP');

-- Map shapes (numeric ISO codes, matching the world-atlas map file)
insert into map_regions (iso_n3, label, jurisdiction_id)
select v.iso_n3, v.label, j.id
from (values
  ('360', 'Indonesia',      'ID'),
  ('458', 'Malaysia',       'MY'),
  ('764', 'Thailand',       'TH'),
  ('608', 'Philippines',    'PH'),
  ('704', 'Vietnam',        'VN'),
  ('410', 'South Korea',    'KR'),
  ('156', 'Mainland China', 'CN'),
  ('158', 'Taiwan',         'TW'),
  ('784', 'United Arab Emirates', 'AE')
) as v(iso_n3, label, code)
join jurisdictions j on j.code = v.code
on conflict (iso_n3) do nothing;

-- Starter regulators (verify names before publishing)
insert into authorities (jurisdiction_id, name, short_name, kind)
select j.id, v.name, v.short_name, v.kind::authority_kind
from (values
  ('JP', 'Financial Services Agency',                      'FSA',        'financial_regulator'),
  ('JP', 'Bank of Japan',                                  'BoJ',        'central_bank'),
  ('KR', 'Financial Services Commission',                  'FSC',        'financial_regulator'),
  ('KR', 'Financial Supervisory Service',                  'FSS',        'financial_regulator'),
  ('KR', 'Bank of Korea',                                  'BOK',        'central_bank'),
  ('ID', 'Otoritas Jasa Keuangan (Financial Services Authority)', 'OJK', 'financial_regulator'),
  ('ID', 'Bank Indonesia',                                 'BI',         'central_bank'),
  ('MY', 'Securities Commission Malaysia',                 'SC',         'securities_regulator'),
  ('MY', 'Bank Negara Malaysia',                           'BNM',        'central_bank'),
  ('TH', 'Securities and Exchange Commission, Thailand',   'SEC Thailand', 'securities_regulator'),
  ('TH', 'Bank of Thailand',                               'BOT',        'central_bank'),
  ('PH', 'Bangko Sentral ng Pilipinas',                    'BSP',        'central_bank'),
  ('PH', 'Securities and Exchange Commission, Philippines','SEC PH',     'securities_regulator'),
  ('VN', 'State Bank of Vietnam',                          'SBV',        'central_bank'),
  ('VN', 'Ministry of Finance, Vietnam',                   'MOF',        'ministry'),
  ('CN', 'People''s Bank of China',                        'PBOC',       'central_bank'),
  ('TW', 'Financial Supervisory Commission',               'FSC-TW',     'financial_regulator'),
  ('TW', 'Central Bank of the Republic of China (Taiwan)', 'CBC',        'central_bank'),
  ('US', 'Office of the Comptroller of the Currency',      'OCC',        'financial_regulator'),
  ('US', 'Board of Governors of the Federal Reserve System','Fed',       'central_bank'),
  ('US', 'U.S. Department of the Treasury',                'Treasury',   'ministry'),
  ('US', 'Securities and Exchange Commission',             'SEC',        'securities_regulator'),
  ('US', 'Commodity Futures Trading Commission',           'CFTC',       'financial_regulator'),
  ('US-NY', 'New York State Department of Financial Services', 'NYDFS',   'financial_regulator'),
  ('EU', 'Autorite de controle prudentiel et de resolution (France)', 'ACPR', 'financial_regulator'),
  ('EU', 'Federal Financial Supervisory Authority (Germany)', 'BaFin',    'financial_regulator'),
  ('EU', 'Commission de Surveillance du Secteur Financier (Luxembourg)', 'CSSF', 'financial_regulator'),
  ('EU', 'Finnish Financial Supervisory Authority',         'FIN-FSA',    'financial_regulator'),
  ('AE', 'Dubai Financial Services Authority',              'DFSA',       'financial_regulator'),
  ('AE', 'Financial Services Regulatory Authority (ADGM)',  'FSRA',       'financial_regulator'),
  ('AE', 'Virtual Assets Regulatory Authority (Dubai)',     'VARA',       'financial_regulator'),
  ('AE', 'Central Bank of the UAE',                         'CBUAE',      'central_bank'),
  ('AE', 'Securities and Commodities Authority',            'SCA',        'securities_regulator'),
  ('KZ', 'Astana Financial Services Authority',             'AFSA',       'financial_regulator'),
  ('SV', 'Comision Nacional de Activos Digitales',          'CNAD',       'financial_regulator')
) as v(code, name, short_name, kind)
join jurisdictions j on j.code = v.code
on conflict (jurisdiction_id, name) do nothing;

-- Profile rows for the new jurisdictions (unpublished until you fill them in)
insert into jurisdiction_profiles (jurisdiction_id)
select id from jurisdictions where code <> 'INTL'
on conflict do nothing;

-- =====================================================================
-- C. ADMIN SECURITY
--   * Public sign-ups are turned OFF in the Supabase dashboard
--     (Authentication > Sign In / Providers > "Allow new users to sign up").
--   * The admin account is created by hand; its credentials are known
--     only to the admin. Nothing is stored in code or in the repo.
-- =====================================================================
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles where user_id = auth.uid() and role = 'admin'
  );
$$;

-- Only admins can grant or remove roles
create policy "admin manages roles" on user_roles
  for all using (public.is_admin()) with check (public.is_admin());

-- Audit log: who changed what, and when. Admin-readable only.
create table audit_log (
  id          bigint generated always as identity primary key,
  table_name  text not null,
  row_id      text,
  action      text not null,                 -- INSERT / UPDATE / DELETE
  changed_by  uuid,                          -- auth.uid(); null for SQL editor / service role
  changed_at  timestamptz not null default now(),
  old_data    jsonb,
  new_data    jsonb
);
create index audit_log_table_idx on audit_log (table_name, changed_at desc);
alter table audit_log enable row level security;
create policy "admin reads audit" on audit_log for select using (public.is_admin());

create or replace function public.log_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_row jsonb;
begin
  v_row := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  insert into audit_log (table_name, row_id, action, changed_by, old_data, new_data)
  values (
    tg_table_name,
    coalesce(v_row->>'id', v_row->>'jurisdiction_id', v_row->>'user_id'),
    tg_op,
    auth.uid(),
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );
  return null;
end $$;

create trigger audit_policies     after insert or update or delete on policies
  for each row execute function public.log_change();
create trigger audit_developments after insert or update or delete on developments
  for each row execute function public.log_change();
create trigger audit_profiles     after insert or update or delete on jurisdiction_profiles
  for each row execute function public.log_change();
create trigger audit_user_roles   after insert or update or delete on user_roles
  for each row execute function public.log_change();

-- Visitors who want alerts: a plain list, no accounts (sign-ups are off).
-- No policies on purpose: only server code using the service role can touch it.
create table email_subscribers (
  id            bigint generated always as identity primary key,
  email         text not null unique,
  topic_slugs   text[] not null default '{}',
  jurisdiction_codes text[] not null default '{}',
  frequency     text not null default 'weekly' check (frequency in ('instant', 'daily', 'weekly')),
  confirm_token text not null default encode(gen_random_bytes(16), 'hex'),
  confirmed_at  timestamptz,
  created_at    timestamptz not null default now()
);
alter table email_subscribers enable row level security;

-- Editors can upload to the 'sources' bucket (it was public-read only)
create policy "editors manage sources files" on storage.objects
  for all to authenticated
  using (bucket_id = 'sources' and public.is_editor())
  with check (bucket_id = 'sources' and public.is_editor());

-- Private bucket for PDFs uploaded for AI summarising (never public)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ingestion-uploads', 'ingestion-uploads', false, 26214400, array['application/pdf'])
on conflict (id) do nothing;

create policy "editors manage ingestion files" on storage.objects
  for all to authenticated
  using (bucket_id = 'ingestion-uploads' and public.is_editor())
  with check (bucket_id = 'ingestion-uploads' and public.is_editor());

-- =====================================================================
-- D. AUTOMATION SOURCES (managed in the admin portal)
-- Adding a feed or page = adding a row. Scripts read these tables.
-- =====================================================================
create table automation_sources (
  id                bigint generated always as identity primary key,
  name              text not null,
  kind              text not null default 'rss',   -- 'rss', 'web_page', 'api', 'json_feed' ... (open list)
  url               text not null,
  jurisdiction_id   bigint references jurisdictions(id),
  authority_id      bigint references authorities(id),
  default_topic_ids bigint[] not null default '{}',
  keywords_include  text[] not null default '{}',  -- only keep items mentioning one of these
  keywords_exclude  text[] not null default '{}',
  send_to_ai        boolean not null default true, -- run new items through AI summarising
  frequency         text not null default 'daily' check (frequency in ('hourly', 'daily', 'weekly')),
  parser_config     jsonb not null default '{}',   -- extra settings per kind (CSS selectors, JSON paths ...)
  is_active         boolean not null default true,
  notes             text,
  last_run_at       timestamptz,
  last_status       text,                          -- 'ok', 'error', 'no_new_items'
  last_error        text,
  created_by        uuid references auth.users(id),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (url)
);

create table automation_runs (
  id            bigint generated always as identity primary key,
  source_id     bigint references automation_sources(id) on delete cascade,
  metric_id     bigint references metrics(id) on delete cascade,
  started_at    timestamptz not null default now(),
  finished_at   timestamptz,
  status        text not null default 'running',   -- 'running', 'ok', 'error'
  items_found   int not null default 0,
  items_created int not null default 0,
  error         text,
  details       jsonb
);
create index automation_runs_source_idx on automation_runs (source_id, started_at desc);

-- Market metrics (home page numbers) can be fetched automatically too
alter table metrics
  add column fetch_kind     text not null default 'manual',   -- 'manual', 'api', 'json_url'
  add column fetch_config   jsonb not null default '{}',
  add column is_active      boolean not null default true,
  add column last_fetched_at timestamptz,
  add column last_status    text;

create trigger automation_sources_updated_at
  before update on automation_sources
  for each row execute function public.set_updated_at();
create trigger audit_automation_sources
  after insert or update or delete on automation_sources
  for each row execute function public.log_change();

alter table automation_sources enable row level security;
alter table automation_runs    enable row level security;
create policy "admin only" on automation_sources for all using (public.is_admin()) with check (public.is_admin());
create policy "admin only" on automation_runs    for all using (public.is_admin()) with check (public.is_admin());

-- =====================================================================
-- E. AI INGESTION: paste a link / upload a PDF -> draft record
-- The AI result is stored here as JSON. A person reviews and edits it,
-- then approves it, which creates DRAFT policy / development / source rows.
-- =====================================================================
create table ingestion_jobs (
  id                  bigint generated always as identity primary key,
  input_type          text not null check (input_type in ('url', 'pdf', 'text')),
  source_url          text,
  storage_path        text,                      -- file in 'ingestion-uploads'
  source_text         text,                      -- extracted or pasted text
  content_hash        text,                      -- detect documents already processed
  jurisdiction_hint_id bigint references jurisdictions(id),
  status              ingestion_status not null default 'queued',
  model               text,                      -- which AI model was used
  prompt_version      text,                      -- which instructions were used
  extracted           jsonb,                     -- structured AI output, editable in review
  input_tokens        int,
  output_tokens       int,
  error               text,
  reviewed_by         uuid references auth.users(id),
  reviewed_at         timestamptz,
  created_by          uuid references auth.users(id),
  created_at          timestamptz not null default now(),
  completed_at        timestamptz,
  check (source_url is not null or storage_path is not null or source_text is not null)
);
create index ingestion_jobs_status_idx on ingestion_jobs (status, created_at desc);
create index ingestion_jobs_hash_idx   on ingestion_jobs (content_hash);

alter table policies     add column ingestion_job_id bigint references ingestion_jobs(id) on delete set null;
alter table developments add column ingestion_job_id bigint references ingestion_jobs(id) on delete set null;

alter table ingestion_jobs enable row level security;
create policy "editors manage jobs" on ingestion_jobs
  for all using (public.is_editor()) with check (public.is_editor());

-- =====================================================================
-- F. STABLECOIN DATA HUB
-- Design: "columns" from the old Excel sheet become rows in
-- stablecoin_metric_defs, so adding a column in the admin portal needs
-- no database change. Values live in stablecoin_data_points.
-- =====================================================================
create table blockchains (
  id           bigint generated always as identity primary key,
  slug         text not null unique,
  name         text not null,
  aliases      text[] not null default '{}',     -- other spellings used in spreadsheets / data feeds
  kind         text not null default 'layer1',      -- 'layer1', 'layer2', 'other'
  explorer_url text,
  sort_order   int not null default 100,
  is_active    boolean not null default true
);

create table stablecoins (
  id                  bigint generated always as identity primary key,
  slug                text not null unique,
  name                text not null,
  symbol              text not null,
  issuer_name         text,
  peg_currency        text not null default 'USD',   -- 'USD', 'HKD', 'EUR' ...
  backing             stablecoin_backing not null default 'fiat_backed',
  status              text not null default 'active' check (status in ('active', 'paused', 'discontinued')),
  home_jurisdiction_id bigint references jurisdictions(id),
  is_hk_regulated     boolean not null default false,  -- the Hong Kong regulated stablecoins
  is_featured         boolean not null default false,  -- shown at the top of the stablecoin page
  launched_on         date,
  description         text,
  website             text,
  whitepaper_url      text,
  reserve_report_url  text,
  is_yield_bearing    boolean not null default false,
  aliases             text[] not null default '{}',  -- spellings used in spreadsheets / feeds
  external_ids        jsonb not null default '{}',   -- ids at data providers, for automated updates
  sort_order          int not null default 100,
  is_published        boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- Which chains a token lives on
create table stablecoin_deployments (
  stablecoin_id    bigint not null references stablecoins(id) on delete cascade,
  blockchain_id    bigint not null references blockchains(id) on delete cascade,
  contract_address text,
  decimals         smallint,
  launched_on      date,
  primary key (stablecoin_id, blockchain_id)
);

-- Regulatory status of a token in a jurisdiction (e.g. licensed in HK)
create table stablecoin_regulatory_status (
  id               bigint generated always as identity primary key,
  stablecoin_id    bigint not null references stablecoins(id) on delete cascade,
  jurisdiction_id  bigint not null references jurisdictions(id),
  status           stablecoin_reg_status not null,
  authority_id     bigint references authorities(id),
  policy_id        bigint references policies(id) on delete set null,
  licence_ref      text,
  effective_on     date,
  as_of            date not null default current_date,
  note             text,
  source_url       text,                             -- official source
  is_verified      boolean not null default false,   -- imported / AI-suggested rows start unverified and stay hidden
  check (not is_verified or source_url is not null)  -- verified = has a source
);

-- One row per regulator (a token can hold several authorisations in one jurisdiction)
create unique index stablecoin_reg_status_unique
  on stablecoin_regulatory_status (stablecoin_id, jurisdiction_id, coalesce(authority_id, 0));

-- "Nexus" markers (e.g. a token's link to a jurisdiction). Define the meaning
-- of nexus on the About page before publishing any of these.
create table stablecoin_jurisdiction_nexus (
  stablecoin_id    bigint not null references stablecoins(id) on delete cascade,
  jurisdiction_id  bigint not null references jurisdictions(id) on delete cascade,
  nexus_status     text not null check (nexus_status in ('yes', 'application_submitted')),
  note             text,
  as_of            date not null default current_date,
  source_url       text,
  is_verified      boolean not null default false,
  primary key (stablecoin_id, jurisdiction_id),
  check (not is_verified or source_url is not null)
);
alter table stablecoin_jurisdiction_nexus enable row level security;
create policy "public read verified" on stablecoin_jurisdiction_nexus
  for select using (
    public.is_editor()
    or (is_verified and exists (select 1 from stablecoins s where s.id = stablecoin_id and s.is_published)));
create policy "editors write" on stablecoin_jurisdiction_nexus
  for all using (public.is_editor()) with check (public.is_editor());

-- The "columns": define a data field once, use it everywhere
create table stablecoin_metric_defs (
  id            bigint generated always as identity primary key,
  slug          text not null unique,
  name          text not null,
  description   text,
  unit          text not null,                       -- 'USD', 'tokens', 'count', '%'
  scopes        text[] not null default '{token}',   -- where it applies
  aggregation   text not null default 'last' check (aggregation in ('last', 'sum', 'avg', 'max', 'min', 'none')),
  group_name    text,                                -- tab or section: 'Supply', 'Activity' ...
  decimals      smallint not null default 0,
  source_note   text,
  display_order int not null default 100,
  is_public     boolean not null default true,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  check (scopes <@ array['market', 'token', 'chain', 'token_chain', 'segment']::text[])
);

-- Staging for Excel / CSV imports so a bad import can be undone
create table data_import_batches (
  id          bigint generated always as identity primary key,
  filename    text,
  sheet_name  text,
  mapping     jsonb,                                 -- Excel column -> metric / token / chain
  row_count   int,
  status      text not null default 'staged' check (status in ('staged', 'published', 'undone')),
  notes       text,
  created_by  uuid references auth.users(id),
  created_at  timestamptz not null default now()
);

-- The data itself. One row = one value for one metric in one period.
--   market-wide value : stablecoin_id null, blockchain_id null
--   token value       : stablecoin_id set
--   chain value       : blockchain_id set
--   token on a chain  : both set
--   segment value     : segment set, e.g. 'peg:EUR', 'mechanism:fiat_backed',
--                       'regulation:regulated' (all stablecoins in that group)
-- A blank cell in a spreadsheet is NOT stored (missing); a zero is stored as 0.
create table stablecoin_data_points (
  id              bigint generated always as identity primary key,
  metric_id       bigint not null references stablecoin_metric_defs(id) on delete cascade,
  stablecoin_id   bigint references stablecoins(id) on delete cascade,
  blockchain_id   bigint references blockchains(id) on delete cascade,
  segment         text,
  period_start    date not null,                     -- e.g. first day of the month
  granularity     text not null default 'monthly'
                    check (granularity in ('daily', 'weekly', 'monthly', 'quarterly', 'yearly')),
  value           numeric not null,
  is_estimate     boolean not null default false,
  note            text,
  source_url      text,
  import_batch_id bigint references data_import_batches(id) on delete set null,
  is_published    boolean not null default true,     -- staged imports start unpublished
  created_by      uuid references auth.users(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create unique index stablecoin_data_points_unique
  on stablecoin_data_points (metric_id, coalesce(stablecoin_id, 0), coalesce(blockchain_id, 0),
                             coalesce(segment, ''), period_start, granularity);
create index stablecoin_data_points_lookup_idx
  on stablecoin_data_points (metric_id, period_start);
create index stablecoin_data_points_token_idx
  on stablecoin_data_points (stablecoin_id, period_start);
create index stablecoin_data_points_chain_idx
  on stablecoin_data_points (blockchain_id, period_start);
create index stablecoin_data_points_batch_idx
  on stablecoin_data_points (import_batch_id);

-- Monthly analysis write-ups, and saved chart settings
create table analysis_reports (
  id            bigint generated always as identity primary key,
  slug          text not null unique,
  title         text not null,
  report_month  date,                                -- the month it covers
  summary       text,
  body_md       text,                                -- the written analysis (Markdown)
  is_published  boolean not null default false,
  published_at  timestamptz,
  created_by    uuid references auth.users(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- A chart is a saved recipe, not an image: it always reads live data.
-- config example:
--   {"metrics":["market-cap-usd"], "stablecoins":["usdc","usdt"], "chains":["ethereum"],
--    "from":"2024-01-01", "to":null, "as_of":null, "group_by":"stablecoin", "stacked":true, "share":false}
create table charts (
  id                       bigint generated always as identity primary key,
  report_id                bigint references analysis_reports(id) on delete cascade,
  title                    text not null,
  caption                  text,
  chart_type               text not null check (chart_type in ('line', 'area', 'bar', 'stacked_bar', 'stacked_area', 'pie', 'table')),
  config                   jsonb not null default '{}',
  show_on_stablecoin_page  boolean not null default false,
  sort_order               int not null default 100,
  is_published             boolean not null default false,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);

create trigger stablecoins_updated_at before update on stablecoins
  for each row execute function public.set_updated_at();
create trigger stablecoin_data_points_updated_at before update on stablecoin_data_points
  for each row execute function public.set_updated_at();
create trigger analysis_reports_updated_at before update on analysis_reports
  for each row execute function public.set_updated_at();
create trigger charts_updated_at before update on charts
  for each row execute function public.set_updated_at();

create trigger audit_stablecoins after insert or update or delete on stablecoins
  for each row execute function public.log_change();
create trigger audit_stablecoin_reg after insert or update or delete on stablecoin_regulatory_status
  for each row execute function public.log_change();

-- Starter reference data
insert into blockchains (slug, name, aliases, kind, sort_order) values
  ('ethereum',    'Ethereum',    '{}',                   'layer1', 10),
  ('tron',        'Tron',        '{}',                   'layer1', 20),
  ('solana',      'Solana',      '{}',                   'layer1', 30),
  ('bnb-chain',   'BNB Chain',   '{bsc}',                'layer1', 40),
  ('base',        'Base',        '{}',                   'layer2', 50),
  ('arbitrum',    'Arbitrum',    '{}',                   'layer2', 60),
  ('optimism',    'Optimism',    '{}',                   'layer2', 70),
  ('polygon',     'Polygon',     '{}',                   'layer1', 80),
  ('avalanche',   'Avalanche',   '{}',                   'layer1', 90),
  ('hyperliquid', 'Hyperliquid', '{"hyperliquid l1"}',   'layer1', 100),
  ('aptos',       'Aptos',       '{}',                   'layer1', 110),
  ('plasma',      'Plasma',      '{}',                   'layer1', 120),
  ('ton',         'TON',         '{}',                   'layer1', 130),
  ('stellar',     'Stellar',     '{}',                   'layer1', 140),
  ('mantle',      'Mantle',      '{}',                   'layer2', 150),
  ('sui',         'Sui',         '{}',                   'layer1', 160),
  ('fantom',      'Fantom',      '{}',                   'layer1', 170),
  ('noble',       'Noble',       '{}',                   'other',  180),
  ('near',        'NEAR',        '{}',                   'layer1', 190),
  ('berachain',   'Berachain',   '{}',                   'layer1', 200),
  ('gnosis',      'Gnosis',      '{}',                   'layer1', 210),
  ('stable',      'Stable',      '{}',                   'layer1', 220);

-- Starter data fields, matching the columns of the monthly market workbook.
-- Add, rename or retire fields later from the admin portal (no code change).
insert into stablecoin_metric_defs (slug, name, unit, scopes, aggregation, group_name, display_order, description) values
  ('market-cap-usd',        'Market capitalisation',            'USD',      '{market,token,chain,token_chain,segment}', 'last', 'Supply',        10, 'Chain scope = all stablecoins on that chain'),
  ('circulating-supply',    'Circulating supply',               'tokens',   '{token,chain,token_chain}',                'last', 'Supply',        20, null),
  ('circulation-par-local', 'Issuer-reported circulation at par','local currency', '{token}',                           'last', 'Supply',        30, 'In the token''s own peg currency (e.g. HKD), as reported by the issuer'),
  ('price-usd',             'Price (close)',                    'USD',      '{token}',                                  'last', 'Price and peg', 40, null),
  ('price-low-usd',         'Price (daily low)',                'USD',      '{token}',                                  'min',  'Price and peg', 50, null),
  ('price-high-usd',        'Price (daily high)',               'USD',      '{token}',                                  'max',  'Price and peg', 60, null),
  ('trading-volume-usd',    'Trading volume (exchanges)',       'USD',      '{market,token,segment}',                   'sum',  'Activity',      70, null),
  ('transfer-volume-usd',   'On-chain transfer volume',         'USD',      '{market,token,chain,token_chain}',         'sum',  'Activity',      80, null),
  ('transaction-count',     'On-chain transactions',            'count',    '{token,chain,token_chain}',                'sum',  'Activity',      90, null),
  ('monthly-active-wallets','Monthly active wallets',           'count',    '{token,chain,token_chain}',                'none', 'Activity',     100, 'Not additive: the same wallet can hold several tokens, so do not add tokens together'),
  ('holder-count',          'Holders',                          'count',    '{token,chain,token_chain}',                'last', 'Activity',     110, null),
  ('minted',                'Minted',                           'tokens',   '{token,token_chain}',                      'sum',  'Flows',        120, null),
  ('redeemed',              'Redeemed / burned',                'tokens',   '{token,token_chain}',                      'sum',  'Flows',        130, null),
  ('crypto-market-cap-usd', 'Total crypto market capitalisation','USD',     '{market}',                                 'last', 'Market context',140, null),
  ('btc-market-cap-usd',    'Bitcoin market capitalisation',    'USD',      '{market}',                                 'last', 'Market context',150, null),
  ('eth-market-cap-usd',    'Ether market capitalisation',      'USD',      '{market}',                                 'last', 'Market context',160, null),
  ('crypto-trading-volume-usd','Total crypto trading volume',   'USD',      '{market}',                                 'sum',  'Market context',170, null);

-- Exchange rates used to compare non-USD-pegged tokens (monthly or daily)
create table fx_rates (
  as_of         date not null,
  currency      text not null,                -- 'EUR', 'JPY', 'CNY', 'SGD', 'GBP', 'HKD'
  usd_per_unit  numeric not null,             -- how many USD one unit of the currency buys
  source        text,
  primary key (as_of, currency)
);
alter table fx_rates enable row level security;
create policy "public read" on fx_rates for select using (true);
create policy "editors write" on fx_rates for all using (public.is_editor()) with check (public.is_editor());

-- Latest value for every metric / token / chain combination (for cards and tables)
create view stablecoin_latest with (security_invoker = true) as
select distinct on (dp.metric_id, dp.stablecoin_id, dp.blockchain_id, coalesce(dp.segment, ''), dp.granularity)
  m.slug as metric_slug,
  m.name as metric_name,
  m.unit,
  s.slug as stablecoin_slug,
  b.slug as blockchain_slug,
  dp.segment,
  dp.granularity,
  dp.period_start,
  dp.value,
  dp.is_estimate
from stablecoin_data_points dp
join stablecoin_metric_defs m on m.id = dp.metric_id
left join stablecoins s on s.id = dp.stablecoin_id
left join blockchains b on b.id = dp.blockchain_id
where dp.is_published
order by dp.metric_id, dp.stablecoin_id, dp.blockchain_id, coalesce(dp.segment, ''), dp.granularity, dp.period_start desc;

-- Monthly values built from DAILY rows, using each field's rule
-- (sum for volumes, month-end for market cap and price, min / max for price range).
-- Do not store both daily and monthly rows for the same field.
-- days_with_data lets the site flag a month that is still incomplete.
create view stablecoin_monthly with (security_invoker = true) as
select
  m.slug as metric_slug,
  m.unit,
  s.slug as stablecoin_slug,
  b.slug as blockchain_slug,
  dp.segment,
  date_trunc('month', dp.period_start)::date as month,
  case m.aggregation
    when 'sum' then sum(dp.value)
    when 'avg' then avg(dp.value)
    when 'max' then max(dp.value)
    when 'min' then min(dp.value)
    else (array_agg(dp.value order by dp.period_start desc))[1]
  end as value,
  count(*) as days_with_data
from stablecoin_data_points dp
join stablecoin_metric_defs m on m.id = dp.metric_id
left join stablecoins s on s.id = dp.stablecoin_id
left join blockchains b on b.id = dp.blockchain_id
where dp.is_published and dp.granularity = 'daily'
group by m.slug, m.unit, m.aggregation, s.slug, b.slug, dp.segment, date_trunc('month', dp.period_start);

-- Row Level Security for the stablecoin hub
alter table blockchains                  enable row level security;
alter table stablecoins                  enable row level security;
alter table stablecoin_deployments       enable row level security;
alter table stablecoin_regulatory_status enable row level security;
alter table stablecoin_metric_defs       enable row level security;
alter table data_import_batches          enable row level security;
alter table stablecoin_data_points       enable row level security;
alter table analysis_reports             enable row level security;
alter table charts                       enable row level security;

create policy "public read" on blockchains for select using (true);
create policy "public read published" on stablecoins
  for select using (is_published or public.is_editor());
create policy "public read published" on stablecoin_deployments
  for select using (
    public.is_editor()
    or exists (select 1 from stablecoins s where s.id = stablecoin_id and s.is_published));
create policy "public read verified" on stablecoin_regulatory_status
  for select using (
    public.is_editor()
    or (is_verified and exists (select 1 from stablecoins s where s.id = stablecoin_id and s.is_published)));
create policy "public read" on stablecoin_metric_defs
  for select using ((is_active and is_public) or public.is_editor());
create policy "public read published" on stablecoin_data_points
  for select using (is_published or public.is_editor());
create policy "public read published" on analysis_reports
  for select using (is_published or public.is_editor());
create policy "public read published" on charts
  for select using (
    public.is_editor()
    or (is_published and (report_id is null
        or exists (select 1 from analysis_reports r where r.id = report_id and r.is_published))));

create policy "editors write" on blockchains                  for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on stablecoins                  for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on stablecoin_deployments       for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on stablecoin_regulatory_status for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on stablecoin_metric_defs       for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on data_import_batches          for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on stablecoin_data_points       for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on analysis_reports             for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on charts                       for all using (public.is_editor()) with check (public.is_editor());

-- =====================================================================
-- G. POLICY COMPARISON MATRIX
-- "Does the regime require an issuer licence? What reserve rules?" as
-- structured fields, so jurisdictions can be compared side by side.
-- New comparison rows can be added in the admin portal.
-- =====================================================================
create table feature_definitions (
  id            bigint generated always as identity primary key,
  slug          text not null unique,
  name          text not null,
  description   text,
  value_type    text not null default 'text' check (value_type in ('bool', 'text', 'number')),
  group_name    text,
  display_order int not null default 100,
  is_active     boolean not null default true
);

create table policy_features (
  policy_id     bigint not null references policies(id) on delete cascade,
  feature_id    bigint not null references feature_definitions(id) on delete cascade,
  value_bool    boolean,
  value_text    text,
  value_number  numeric,
  note          text,
  source_url    text,
  as_of         date not null default current_date,
  primary key (policy_id, feature_id)
);

insert into feature_definitions (slug, name, value_type, group_name, display_order) values
  ('issuer-licence-required',  'Issuer licence or authorisation required', 'bool', 'Issuance',   10),
  ('local-entity-required',    'Local entity required',                    'bool', 'Issuance',   20),
  ('foreign-issuers-allowed',  'Foreign-issued stablecoins allowed',       'text', 'Issuance',   30),
  ('reserve-asset-rules',      'Reserve asset rules',                      'text', 'Reserves',   40),
  ('reserve-ratio',            'Minimum reserve ratio',                    'text', 'Reserves',   50),
  ('segregation-required',     'Reserves segregated / safeguarded',        'bool', 'Reserves',   60),
  ('redemption-at-par',        'Redemption at par guaranteed',             'bool', 'Redemption', 70),
  ('redemption-timeline',      'Redemption timeline',                      'text', 'Redemption', 80),
  ('audit-attestation',        'Audit or attestation requirement',         'text', 'Disclosure', 90),
  ('capital-requirements',     'Capital requirements',                     'text', 'Prudential', 100),
  ('yield-allowed',            'Interest or yield to holders allowed',     'bool', 'Product',    110),
  ('algorithmic-restricted',   'Algorithmic stablecoins restricted',       'bool', 'Product',    120),
  ('retail-access',            'Retail access rules',                      'text', 'Distribution', 130),
  ('defi-covered',             'DeFi activity covered',                    'text', 'DeFi',       140);

alter table feature_definitions enable row level security;
alter table policy_features     enable row level security;
create policy "public read" on feature_definitions for select using (is_active or public.is_editor());
create policy "editors write" on feature_definitions for all using (public.is_editor()) with check (public.is_editor());
create policy "public read published" on policy_features
  for select using (
    public.is_editor()
    or exists (select 1 from policies p where p.id = policy_id and p.is_published));
create policy "editors write" on policy_features for all using (public.is_editor()) with check (public.is_editor());

-- =====================================================================
-- Refresh the map view: adds the sub-region and how many regulated
-- stablecoins are recorded for the jurisdiction. Existing columns keep
-- their order; new ones are added at the end.
-- =====================================================================
create or replace view jurisdiction_map with (security_invoker = true) as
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
    where pp.jurisdiction_id = j.id and pp.is_published) as policy_count,
  j.subregion,
  (select count(*) from stablecoin_regulatory_status srs
     join stablecoins sc on sc.id = srs.stablecoin_id and sc.is_published
    where srs.jurisdiction_id = j.id
      and srs.is_verified
      and srs.status in ('licensed', 'authorised', 'registered')) as regulated_stablecoin_count
from jurisdictions j
join jurisdiction_profiles jp on jp.jurisdiction_id = j.id
left join policies p on p.id = jp.lead_policy_id and p.is_published;

-- After running all three files, create your admin account in the Supabase
-- dashboard (Authentication > Users > Add user), then run:
-- insert into user_roles (user_id, role)
-- select id, 'admin' from auth.users where email = 'you@example.com';
