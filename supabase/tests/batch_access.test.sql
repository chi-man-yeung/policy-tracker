-- psql, disposable local DB only. All fixtures roll back.
begin;
insert into auth.users(id) values
 ('00000000-0000-0000-0000-000000000001'),
 ('00000000-0000-0000-0000-000000000002');
insert into user_roles values ('00000000-0000-0000-0000-000000000002','editor');
insert into stablecoins(slug,name,symbol,is_published) values
 ('visible','[SAMPLE] Visible','[SAMPLE]',true),
 ('hidden','[SAMPLE] Hidden','[SAMPLE]',false);
insert into data_import_batches(status) values ('staged'),('undone'),('published');
insert into stablecoin_data_points(metric_id,stablecoin_id,period_start,granularity,
 value,is_published,import_batch_id,created_by)
select m.id,s.id,current_date,'daily',f.n,f.pub,b.id,'00000000-0000-0000-0000-000000000002'
from (values
 (1,'visible',true,null,'price-usd'),
 (2,'visible',true,'staged','price-high-usd'),
 (3,'visible',true,'undone','price-low-usd'),
 (4,'visible',true,'published','circulating-supply'),
 (5,'visible',false,'published','market-cap-usd'),
 (6,'hidden',true,'published','price-usd'),
 (7,'visible',false,null,'transfer-volume-usd'),
 (8,'visible',false,'staged','transaction-count'),
 (9,'visible',false,'undone','monthly-active-wallets')
) f(n,token,pub,batch,metric)
join stablecoins s on s.slug=f.token
join stablecoin_metric_defs m on m.slug=f.metric
left join data_import_batches b on b.status=f.batch;
insert into policies(slug,title,jurisdiction_id,instrument_type,is_published,created_by)
select 'local-control','[SAMPLE] Local control',id,'report',true,
 '00000000-0000-0000-0000-000000000002' from jurisdictions where code='INTL';
insert into developments(jurisdiction_id,type,title,occurred_on,review_status,raw_payload,reviewed_by)
select id,'report','[SAMPLE] Local control',current_date,'published','{"test":true}',
 '00000000-0000-0000-0000-000000000002' from jurisdictions where code='INTL';
insert into analysis_reports(slug,title,is_published,created_by)
values ('control','[SAMPLE] Local control',true,'00000000-0000-0000-0000-000000000002');
update metrics set fetch_config='{"test":true}' where slug='stablecoin-market-cap';

insert into ingestion_jobs(input_type,source_text) values ('text','[SAMPLE] private');
insert into email_subscribers(email) values ('sample@example.invalid');
do $$
declare b bigint;
begin
 if (select count(*) from stablecoin_data_points) <> 9 then raise exception 'bad fixtures'; end if;
 for b in select id from data_import_batches loop
   begin
     delete from data_import_batches where id=b;
     raise exception 'batch deleted';
   exception when foreign_key_violation then null; end;
 end loop;
 begin
   update stablecoin_data_points set import_batch_id=null where value=2;
   raise exception 'unlink succeeded';
 exception when check_violation then null; end;
 begin
   update stablecoin_data_points set import_batch_id=(select id from data_import_batches where status='published') where value=2;
   raise exception 'reassignment succeeded';
 exception when check_violation then null; end;
 raise notice 'PASS delete x3 23503, unlink and reassignment 23514';
end $$;

create function pg_temp.verify_points(expected numeric[]) returns void
language plpgsql security invoker as $$
declare t text; vals numeric[]; field text;
begin
 foreach t in array array['stablecoin_data_points','stablecoin_latest','stablecoin_monthly'] loop
   execute format('select array_agg(value order by value) from public.%I',t) into vals;
   if vals is distinct from expected then raise exception '% returned %',t,vals; end if;
 end loop;
 foreach field in array array['policies.created_by','developments.reviewed_by',
   'developments.raw_payload','metrics.fetch_config','analysis_reports.created_by',
   'stablecoin_data_points.created_by','data_import_batches.status','audit_log.new_data',
   'ingestion_jobs.source_text','email_subscribers.email','user_roles.user_id',
   'stablecoin_data_points.import_batch_id','stablecoin_data_points.note',
   'automation_sources.parser_config','stablecoin_regulatory_status.note'] loop
   begin
     execute format('select %I from public.%I limit 1',split_part(field,'.',2),split_part(field,'.',1));
     raise exception 'readable: %',field;
   exception when insufficient_privilege then null; end;
 end loop;
 raise notice 'PASS % table/latest/monthly %, 15 column denials',current_user,expected;
end $$;
set local role anon;
select pg_temp.verify_points('{1,4}');
reset role;
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
select pg_temp.verify_points('{1,4}');
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';
select pg_temp.verify_points('{1,4}');
reset role;
update data_import_batches set status='undone' where status='published';
set local role anon;
select pg_temp.verify_points('{1}');
reset role;
update data_import_batches set status='published' where status='staged';
set local role anon;
select pg_temp.verify_points('{1,2}');
reset role;
rollback;
