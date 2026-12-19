-- =====================================================================
-- Policy Tracker: database schema for Supabase (Postgres 15+)
-- Paste into Supabase > SQL Editor and run once on a fresh project.
--
-- Core idea:
--   policies      = the things you track (a law, regime, consultation...)
--   developments  = dated events on a policy's timeline (the "latest
--                   developments" feed), each reviewed before publishing
--   sources       = the evidence (official links / stored PDFs)
--   metrics       = market numbers shown on the site (time series)
-- Every status change comes from a published development, so each change
-- has a date and a source behind it.
-- =====================================================================

create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------
-- Enums (edit the values to suit your taxonomy before first run)
-- ---------------------------------------------------------------------
create type jurisdiction_kind as enum
  ('country', 'territory', 'supranational', 'subnational', 'international');

create type authority_kind as enum
  ('central_bank', 'financial_regulator', 'securities_regulator', 'ministry',
   'legislature', 'standard_setter', 'other');

create type instrument_type as enum
  ('legislation', 'regulation', 'guidance', 'consultation', 'licensing_regime',
   'sandbox_pilot', 'policy_statement', 'standard', 'report');

create type policy_status as enum
  ('proposed', 'in_consultation', 'consultation_closed', 'adopted',
   'partially_in_force', 'in_force', 'suspended', 'withdrawn', 'superseded');

create type development_type as enum
  ('announcement', 'consultation_opened', 'consultation_closed',
   'consultation_conclusions', 'bill_introduced', 'bill_passed', 'adopted',
   'effective', 'amended', 'licence_granted', 'enforcement_action', 'speech',
   'report', 'other');

create type review_status as enum ('draft', 'in_review', 'published', 'rejected');

create type app_role as enum ('admin', 'editor');

-- ---------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Reference tables
-- ---------------------------------------------------------------------
create table jurisdictions (
  id          bigint generated always as identity primary key,
  code        text not null unique,            -- 'HK', 'SG', 'EU', 'US-NY', 'INTL'
  name        text not null,
  kind        jurisdiction_kind not null default 'country',
  region      text,                            -- 'Asia-Pacific', 'Europe', ...
  parent_id   bigint references jurisdictions(id),
  created_at  timestamptz not null default now()
);

create table authorities (
  id               bigint generated always as identity primary key,
  jurisdiction_id  bigint not null references jurisdictions(id),
  name             text not null,
  short_name       text,                       -- 'HKMA', 'SFC', 'MAS'
  kind             authority_kind not null default 'other',
  website          text,
  unique (jurisdiction_id, name)
);

create table topics (
  id           bigint generated always as identity primary key,
  slug         text not null unique,           -- 'stablecoins', 'cbdc'
  name         text not null,
  parent_id    bigint references topics(id),
  description  text
);

-- ---------------------------------------------------------------------
-- Core: policies
-- ---------------------------------------------------------------------
create table policies (
  id                      bigint generated always as identity primary key,
  slug                    text not null unique,      -- used in page URLs
  title                   text not null,
  short_title             text,
  jurisdiction_id         bigint not null references jurisdictions(id),
  lead_authority_id       bigint references authorities(id),
  instrument_type         instrument_type not null,
  status                  policy_status not null default 'proposed',
  summary                 text,                      -- plain-English overview
  key_provisions          text,
  announced_on            date,
  consultation_closes_on  date,
  adopted_on              date,
  effective_on            date,
  next_milestone          text,                      -- e.g. 'Licensing deadline'
  next_milestone_on       date,
  official_url            text,
  superseded_by_id        bigint references policies(id),
  is_published            boolean not null default false,
  search                  tsvector generated always as (
                            setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
                            setweight(to_tsvector('english', coalesce(short_title, '')), 'A') ||
                            setweight(to_tsvector('english', coalesce(summary, '')), 'B') ||
                            setweight(to_tsvector('english', coalesce(key_provisions, '')), 'C')
                          ) stored,
  created_by              uuid references auth.users(id),
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create table policy_topics (
  policy_id  bigint not null references policies(id) on delete cascade,
  topic_id   bigint not null references topics(id) on delete cascade,
  primary key (policy_id, topic_id)
);

-- Related or co-responsible authorities beyond the lead one
create table policy_authorities (
  policy_id     bigint not null references policies(id) on delete cascade,
  authority_id  bigint not null references authorities(id) on delete cascade,
  role          text,                         -- 'co-regulator', 'consulted'
  primary key (policy_id, authority_id)
);

-- Links between policies (implements, amends, responds to...)
create table policy_links (
  from_policy_id  bigint not null references policies(id) on delete cascade,
  to_policy_id    bigint not null references policies(id) on delete cascade,
  relation        text not null,              -- 'implements', 'amends', 'replaces'
  primary key (from_policy_id, to_policy_id, relation),
  check (from_policy_id <> to_policy_id)
);

-- ---------------------------------------------------------------------
-- Developments: the dated timeline + review workflow
-- ---------------------------------------------------------------------
create table developments (
  id               bigint generated always as identity primary key,
  policy_id        bigint references policies(id) on delete set null,  -- null = general news
  jurisdiction_id  bigint not null references jurisdictions(id),
  authority_id     bigint references authorities(id),
  type             development_type not null,
  title            text not null,
  summary          text,
  why_it_matters   text,
  occurred_on      date not null,
  significance     smallint not null default 2 check (significance between 1 and 3),
  new_status       policy_status,             -- set if this event changes the policy status
  review_status    review_status not null default 'draft',
  detected_via     text not null default 'manual',  -- 'manual', 'rss', 'automation'
  raw_payload      jsonb,                     -- original item from a feed/automation
  reviewed_by      uuid references auth.users(id),
  reviewed_at      timestamptz,
  published_at     timestamptz,
  search           tsvector generated always as (
                     setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
                     setweight(to_tsvector('english', coalesce(summary, '')), 'B') ||
                     setweight(to_tsvector('english', coalesce(why_it_matters, '')), 'C')
                   ) stored,
  created_by       uuid references auth.users(id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table development_topics (
  development_id  bigint not null references developments(id) on delete cascade,
  topic_id        bigint not null references topics(id) on delete cascade,
  primary key (development_id, topic_id)
);

-- ---------------------------------------------------------------------
-- Sources: evidence for policies and developments
-- ---------------------------------------------------------------------
create table sources (
  id              bigint generated always as identity primary key,
  policy_id       bigint references policies(id) on delete cascade,
  development_id  bigint references developments(id) on delete cascade,
  url             text not null,
  title           text,
  publisher       text,
  document_type   text,                       -- 'press_release', 'consultation_paper', 'gazette', 'speech'
  language        text not null default 'en',
  published_on    date,
  accessed_on     date not null default current_date,
  archive_url     text,                       -- e.g. Wayback Machine snapshot
  storage_path    text,                       -- file in the 'sources' storage bucket
  is_primary      boolean not null default true,  -- official vs secondary source
  check (policy_id is not null or development_id is not null)
);

-- ---------------------------------------------------------------------
-- Status history (filled automatically from published developments)
-- ---------------------------------------------------------------------
create table policy_status_history (
  id              bigint generated always as identity primary key,
  policy_id       bigint not null references policies(id) on delete cascade,
  from_status     policy_status,
  to_status       policy_status not null,
  changed_on      date not null,
  development_id  bigint references developments(id) on delete set null,
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Market metrics (e.g. stablecoin market cap) as time series
-- ---------------------------------------------------------------------
create table metrics (
  id               bigint generated always as identity primary key,
  slug             text not null unique,
  name             text not null,
  description      text,
  unit             text not null,             -- 'USD', 'HKD', 'tokens'
  jurisdiction_id  bigint references jurisdictions(id),
  source_name      text,
  source_url       text,
  frequency        text not null default 'daily'
);

create table metric_observations (
  metric_id     bigint not null references metrics(id) on delete cascade,
  observed_on   date not null,
  value         numeric not null,
  source_url    text,
  retrieved_at  timestamptz not null default now(),
  primary key (metric_id, observed_on)
);

-- ---------------------------------------------------------------------
-- People: editor roles and (optional) alert subscriptions
-- ---------------------------------------------------------------------
create table user_roles (
  user_id  uuid primary key references auth.users(id) on delete cascade,
  role     app_role not null
);

create table subscriptions (
  id               bigint generated always as identity primary key,
  user_id          uuid not null references auth.users(id) on delete cascade,
  jurisdiction_id  bigint references jurisdictions(id) on delete cascade,
  topic_id         bigint references topics(id) on delete cascade,
  policy_id        bigint references policies(id) on delete cascade,
  frequency        text not null default 'weekly'
                     check (frequency in ('instant', 'daily', 'weekly')),
  created_at       timestamptz not null default now(),
  check (num_nonnulls(jurisdiction_id, topic_id, policy_id) >= 1)
);

-- ---------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------
create index policies_jurisdiction_idx   on policies (jurisdiction_id);
create index policies_status_idx         on policies (status);
create index policies_milestone_idx      on policies (next_milestone_on);
create index policies_search_idx         on policies using gin (search);
create index policies_title_trgm_idx     on policies using gin (title gin_trgm_ops);

create index developments_occurred_idx   on developments (occurred_on desc);
create index developments_policy_idx     on developments (policy_id);
create index developments_review_idx     on developments (review_status);
create index developments_juris_idx      on developments (jurisdiction_id);
create index developments_search_idx     on developments using gin (search);

create index sources_policy_idx          on sources (policy_id);
create index sources_development_idx     on sources (development_id);
create index status_history_policy_idx   on policy_status_history (policy_id, changed_on);
create index authorities_juris_idx       on authorities (jurisdiction_id);

-- ---------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------
create trigger policies_updated_at
  before update on policies
  for each row execute function public.set_updated_at();

create trigger developments_updated_at
  before update on developments
  for each row execute function public.set_updated_at();

-- Stamp published_at when a development is first published
create or replace function public.stamp_published_at()
returns trigger language plpgsql as $$
begin
  if new.review_status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end $$;

create trigger developments_stamp_published
  before insert or update on developments
  for each row execute function public.stamp_published_at();

-- When a development with new_status is published, update the policy
-- status and record the change in policy_status_history.
create or replace function public.apply_development_status()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_old policy_status;
begin
  if tg_op = 'UPDATE' then
    if old.review_status = 'published' then
      return null;               -- already applied earlier
    end if;
  end if;

  if new.review_status = 'published'
     and new.new_status is not null
     and new.policy_id is not null then
    select status into v_old from policies where id = new.policy_id;
    if v_old is distinct from new.new_status then
      update policies set status = new.new_status where id = new.policy_id;
      insert into policy_status_history
        (policy_id, from_status, to_status, changed_on, development_id)
      values
        (new.policy_id, v_old, new.new_status, new.occurred_on, new.id);
    end if;
  end if;
  return null;
end $$;

create trigger developments_apply_status
  after insert or update on developments
  for each row execute function public.apply_development_status();

-- ---------------------------------------------------------------------
-- Row Level Security
--   Public visitors: read published content only
--   Editors/admins (rows in user_roles): read and write everything
-- ---------------------------------------------------------------------
create or replace function public.is_editor()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid());
$$;

alter table jurisdictions          enable row level security;
alter table authorities            enable row level security;
alter table topics                 enable row level security;
alter table policies               enable row level security;
alter table policy_topics          enable row level security;
alter table policy_authorities     enable row level security;
alter table policy_links           enable row level security;
alter table developments           enable row level security;
alter table development_topics     enable row level security;
alter table sources                enable row level security;
alter table policy_status_history  enable row level security;
alter table metrics                enable row level security;
alter table metric_observations    enable row level security;
alter table user_roles             enable row level security;
alter table subscriptions          enable row level security;

-- Reference data and metrics: public read
create policy "public read" on jurisdictions       for select using (true);
create policy "public read" on authorities         for select using (true);
create policy "public read" on topics              for select using (true);
create policy "public read" on metrics             for select using (true);
create policy "public read" on metric_observations for select using (true);

-- Published content only
create policy "public read published" on policies
  for select using (is_published or public.is_editor());

create policy "public read published" on developments
  for select using (review_status = 'published' or public.is_editor());

create policy "public read published" on sources
  for select using (
    public.is_editor()
    or exists (select 1 from policies p
               where p.id = sources.policy_id and p.is_published)
    or exists (select 1 from developments d
               where d.id = sources.development_id and d.review_status = 'published')
  );

create policy "public read published" on policy_status_history
  for select using (
    public.is_editor()
    or exists (select 1 from policies p
               where p.id = policy_status_history.policy_id and p.is_published)
  );

create policy "public read published" on policy_topics
  for select using (
    public.is_editor()
    or exists (select 1 from policies p
               where p.id = policy_topics.policy_id and p.is_published)
  );

create policy "public read published" on policy_authorities
  for select using (
    public.is_editor()
    or exists (select 1 from policies p
               where p.id = policy_authorities.policy_id and p.is_published)
  );

create policy "public read published" on policy_links
  for select using (
    public.is_editor()
    or exists (select 1 from policies p
               where p.id = policy_links.from_policy_id and p.is_published)
  );

create policy "public read published" on development_topics
  for select using (
    public.is_editor()
    or exists (select 1 from developments d
               where d.id = development_topics.development_id
                 and d.review_status = 'published')
  );

-- Editors write everything (except roles and subscriptions)
create policy "editors write" on jurisdictions         for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on authorities           for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on topics                for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on policies              for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on policy_topics         for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on policy_authorities    for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on policy_links          for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on developments          for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on development_topics    for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on sources               for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on policy_status_history for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on metrics               for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write" on metric_observations   for all using (public.is_editor()) with check (public.is_editor());

-- Roles: users can see their own role; assign roles from the SQL editor
create policy "read own role" on user_roles
  for select using (user_id = auth.uid());

-- Subscriptions: each user manages their own
create policy "own subscriptions" on subscriptions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- Convenience view for the tracker table / filters
-- (security_invoker = true so RLS still applies)
-- ---------------------------------------------------------------------
create view policy_overview with (security_invoker = true) as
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
  p.updated_at
from policies p
join jurisdictions j on j.id = p.jurisdiction_id
left join authorities a on a.id = p.lead_authority_id;

-- ---------------------------------------------------------------------
-- Storage bucket for source PDFs (public read)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('sources', 'sources', true)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Starter reference data (edit freely)
-- ---------------------------------------------------------------------
insert into jurisdictions (code, name, kind, region) values
  ('HK',   'Hong Kong SAR',  'territory',     'Asia-Pacific'),
  ('SG',   'Singapore',      'country',       'Asia-Pacific'),
  ('JP',   'Japan',          'country',       'Asia-Pacific'),
  ('EU',   'European Union', 'supranational', 'Europe'),
  ('UK',   'United Kingdom', 'country',       'Europe'),
  ('US',   'United States',  'country',       'Americas'),
  ('INTL', 'International',  'international', 'Global');

insert into authorities (jurisdiction_id, name, short_name, kind)
select j.id, v.name, v.short_name, v.kind::authority_kind
from (values
  ('HK',   'Hong Kong Monetary Authority',               'HKMA', 'central_bank'),
  ('HK',   'Securities and Futures Commission',          'SFC',  'securities_regulator'),
  ('SG',   'Monetary Authority of Singapore',            'MAS',  'central_bank'),
  ('UK',   'Financial Conduct Authority',                'FCA',  'financial_regulator'),
  ('UK',   'Bank of England',                            'BoE',  'central_bank'),
  ('EU',   'European Securities and Markets Authority',  'ESMA', 'securities_regulator'),
  ('EU',   'European Banking Authority',                 'EBA',  'financial_regulator'),
  ('INTL', 'Financial Stability Board',                  'FSB',  'standard_setter'),
  ('INTL', 'Bank for International Settlements',         'BIS',  'standard_setter'),
  ('INTL', 'Financial Action Task Force',                'FATF', 'standard_setter')
) as v(code, name, short_name, kind)
join jurisdictions j on j.code = v.code;

insert into topics (slug, name) values
  ('stablecoins',        'Stablecoins'),
  ('cbdc',               'Central bank digital currencies'),
  ('tokenised-deposits', 'Tokenised deposits'),
  ('tokenisation',       'Tokenisation of assets'),
  ('vasp',               'Virtual asset service providers'),
  ('aml-travel-rule',    'AML / Travel Rule'),
  ('payments',           'Payments and settlement');

insert into metrics (slug, name, unit, frequency, description) values
  ('stablecoin-market-cap', 'Stablecoin market capitalisation', 'USD',    'daily',
   'Global stablecoin market cap'),
  ('hkdap-supply',          'HKDAP total supply (Ethereum)',     'tokens', 'daily',
   'On-chain supply, daily snapshot'),
  ('rchkd-circulation',     'RCHKD outstanding circulation',     'HKD',    'daily',
   'Issuer-reported circulation at par');

-- After you sign up in your app, make yourself an admin:
-- insert into user_roles (user_id, role)
-- select id, 'admin' from auth.users where email = 'you@example.com';
