-- Fresh disposable DB only. Published controls are existing reference scopes.
begin;
insert into stablecoins (slug,name,symbol) values ('hidden','[SAMPLE] Hidden','[SAMPLE]');
insert into stablecoin_data_points(metric_id,stablecoin_id,period_start,granularity,value,is_published)
select m.id,s.id,current_date,'daily',90,true from stablecoin_metric_defs m
cross join stablecoins s where m.slug='price-usd' and s.slug='hidden';
insert into stablecoin_data_points(metric_id,period_start,granularity,value,is_published)
select id,current_date,'daily',91,true from stablecoin_metric_defs
where slug in ('crypto-market-cap-usd','eth-market-cap-usd');
update stablecoin_metric_defs set is_active=false where slug='crypto-market-cap-usd';
update stablecoin_metric_defs set is_public=false where slug='eth-market-cap-usd';
insert into stablecoin_data_points(metric_id,period_start,granularity,value,blockchain_id,segment,is_published)
select m.id,current_date,'daily',v.n,v.chain,v.seg,true
from stablecoin_metric_defs m cross join blockchains b
cross join lateral (values (1,null::bigint,null::text),(2,b.id,null),(3,null,'[SAMPLE]')) v(n,chain,seg)
where m.slug='market-cap-usd' and b.slug='ethereum';
insert into stablecoin_data_points(metric_id,period_start,granularity,value)
select id,current_date,'daily',92 from stablecoin_metric_defs where slug='btc-market-cap-usd';
do $$
begin
  if (select count(*) from stablecoin_data_points) <> 7 or
     (select count(*) from stablecoin_data_points where not is_published) <> 1 then
    raise exception 'Unexpected fixture counts or unsafe default';
  end if;
end $$;
set local role anon;
do $$
declare rel text;
  vals numeric[];
  col text;
begin
  foreach rel in array array['stablecoin_data_points','stablecoin_latest','stablecoin_monthly'] loop
    execute format('select array_agg(value order by value) from public.%I',rel) into vals;
    if vals is distinct from array[1,2,3]::numeric[] then
      raise exception '% returned %',rel,vals;
    end if;
    raise notice '% visible controls %',rel,vals;
  end loop;
  foreach col in array array['policies.created_by','developments.reviewed_by',
    'developments.raw_payload','metrics.fetch_config','analysis_reports.created_by',
    'stablecoin_data_points.created_by','audit_log.old_data','email_subscribers.email',
    'ingestion_jobs.source_text','user_roles.user_id'] loop
    if has_column_privilege(split_part(col,'.',1),split_part(col,'.',2),'select') then
      raise exception 'Unexpected access to %',col;
    end if;
  end loop;
end $$;
rollback;
