begin;
insert into public.stablecoin_metric_defs(slug,name,unit,aggregation)
values ('v4-test-month','[SAMPLE] Monthly','USD','sum');
insert into public.stablecoin_data_points(metric_id,period_start,granularity,value,is_published)
select id,date '2025-01-01','daily',2,true from public.stablecoin_metric_defs where slug='v4-test-month'
union all select id,date '2025-01-02','daily',3,true from public.stablecoin_metric_defs where slug='v4-test-month'
union all select id,date '2025-01-31','monthly',11,true from public.stablecoin_metric_defs where slug='v4-test-month'
union all select id,date '2025-02-01','daily',7,true from public.stablecoin_metric_defs where slug='v4-test-month'
union all select id,date '2025-02-01','monthly',99,false from public.stablecoin_metric_defs where slug='v4-test-month';
insert into public.analysis_reports(slug,title,is_published) values
 ('v4-live','[SAMPLE] Live',true),('v4-draft','[SAMPLE] Draft',false);
insert into public.charts(report_id,title,chart_type,is_published)
select id,title,'line',true from public.analysis_reports where slug in ('v4-live','v4-draft');
insert into public.policies(slug,title,jurisdiction_id,instrument_type,is_published,needs_review)
select 'v4-edit','[SAMPLE] Revision',id,'report',true,true from public.jurisdictions where code='EU';
insert into public.sources(policy_id,url,title,is_primary)
select id,'https://example.invalid/v4-source','[SAMPLE] Citation',true from public.policies where slug='v4-edit';
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000081');
insert into public.user_roles values ('00000000-0000-0000-0000-000000000081','editor');
set local session authorization authenticator;
set local role anon;
do $$ begin
 if (select count(*) from public.stablecoin_monthly where metric_slug='v4-test-month')<>2
 or not exists(select 1 from public.stablecoin_monthly where metric_slug='v4-test-month' and month='2025-01-01' and value=11 and days_with_data is null and source_granularity='monthly' and segment is null)
 or not exists(select 1 from public.stablecoin_monthly where metric_slug='v4-test-month' and month='2025-02-01' and value=7 and days_with_data=1 and source_granularity='daily')
 then raise exception 'Monthly precedence failed'; end if;
 if exists(select 1 from public.analysis_reports where slug='v4-draft') or exists(select 1 from public.charts where title='[SAMPLE] Draft') then raise exception 'Draft leak';end if;
 if has_column_privilege('anon','public.policies','needs_review','select') or has_column_privilege('authenticated','public.policies','review_reason','select')
 then raise exception 'QA column access'; end if;
end $$;
set local role authenticated;
set local request.jwt.claims='{"sub":"00000000-0000-0000-0000-000000000081","role":"authenticated","exp":4102444800,"is_anonymous":false,"aal":"aal2","amr":[{"method":"totp"}]}';
do $$
declare rid text; oldrev text; preview jsonb; request jsonb;
begin
 select id::text into rid from public.policy_overview where slug='v4-edit';
 oldrev:=public.editor_desk('list',jsonb_build_object('table','policies','id',rid))#>>'{rows,0,revision}';
 perform public.editor_desk('save',jsonb_build_object('table','policies','id',rid,'revision',oldrev,'data','{"title":"[SAMPLE] Revised"}'::jsonb));
 if not exists(select 1 from public.policy_overview where slug='v4-edit' and title='[SAMPLE] Revised') then raise exception 'Published save failed';end if;
 request:=jsonb_build_object('rows',jsonb_build_array(jsonb_build_object(
   'title','[SAMPLE] Revised','jurisdiction',(select id from public.jurisdictions where code='EU'),
   'raw','{"doc_id":"sample-v4-id","scope_tags":"stablecoins","reference_currency":"single_fiat","summary_ai":"[SAMPLE] Enriched","needs_review":"true"}'::jsonb)));
 <<unused>>
 begin
   preview:=public.editor_desk('enrich',request);
   if preview#>>'{plan,0,id}' is distinct from rid then raise exception 'Enrichment match failed';end if;
   if (select external_doc_id from public.policy_overview where slug='v4-edit') is not null then raise exception 'Preview changed policy';end if;
   if (public.editor_desk('enrich',request||jsonb_build_object('proof',preview->>'proof'))->>'count') is distinct from '1' then raise exception 'Enrichment commit failed';end if;
   if not exists(select 1 from public.policy_overview where id::text=rid and summary_ai='[SAMPLE] Enriched' and external_doc_id='sample-v4-id')
   then raise exception 'Enrichment did not preserve public policy';end if;
 end unused;

 begin
 perform public.editor_desk('delete',jsonb_build_object('table','policies','id',rid,'revision',oldrev)); raise exception 'Deletion accepted';
 exception when raise_exception then if sqlerrm<>'Invalid transition' then raise;end if; end;
end $$;
rollback;
