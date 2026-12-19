-- Run with psql -v ON_ERROR_STOP=1 against a fresh local database only.
begin;
insert into policies (slug, title, jurisdiction_id, instrument_type, is_published)
select 'sample-private', '[SAMPLE] Private policy', id, 'report', false
from jurisdictions where code = 'INTL';

set local role anon;
do $$
begin
  if exists (select 1 from policy_overview where slug = 'sample-private') then
    raise exception 'Unpublished policy visible';
  end if;
  if exists (select 1 from jurisdiction_map) then
    raise exception 'Unpublished profile visible on fresh database';
  end if;
end $$;
reset role;

-- A draft token with a point using the supplied publication default.
-- This transaction never commits. There are no other points in a fresh DB.
insert into stablecoins (slug, name, symbol, is_published)
values ('sample-private', '[SAMPLE] Private token', '[SAMPLE]', false);
insert into stablecoin_data_points (metric_id, stablecoin_id, period_start, granularity, value)
select m.id, s.id, current_date, 'daily', 0
from stablecoin_metric_defs m cross join stablecoins s
where m.slug = 'price-usd' and s.slug = 'sample-private';

do $$
begin
  if (select count(*) from stablecoin_data_points) <> 1 then
    raise exception 'Expected exactly one isolated test point';
  end if;
end $$;

set local role anon;
do $$
declare
  latest_count int;
  monthly_count int;
begin
  select count(*) into latest_count from stablecoin_latest;
  select count(*) into monthly_count from stablecoin_monthly;
  if latest_count <> 0 or monthly_count <> 0 then
    raise exception 'Draft token data visible to anon: latest=%, monthly=%', latest_count, monthly_count;
  end if;
end $$;
rollback;
