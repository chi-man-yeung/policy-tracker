begin;
insert into jurisdictions(code,name,is_published) values('TEST','[SAMPLE] Test',true);
insert into policies(slug,title,jurisdiction_id,instrument_type,status,is_published)
select 'sample-'||n,'[SAMPLE] Title',id,'report','research_only',n<3 from jurisdictions cross join generate_series(1,3) n where code='TEST';
insert into sources(policy_id,url,published_on,publication_date_precision)
select id,'https://example.invalid/'||slug,'2025-05-01','month' from policies where slug in ('sample-1','sample-3');
insert into sources(policy_id,url,published_on,publication_date_precision)
select id,'https://example.invalid/y','2025-01-01','year' from policies where slug='sample-2';
insert into sources(policy_id,url) select id,'https://example.invalid/u' from policies where slug='sample-3';
do $$ begin
 if not exists(select from sources where url='https://example.invalid/u' and publication_date_precision='unknown') then raise exception 'unknown'; end if;
 update sources set published_on='2024-09-23' where url='https://example.invalid/u';
 if not exists(select from sources where url='https://example.invalid/u' and publication_date_precision='day') then raise exception 'day'; end if;
 begin
 update sources set published_on='2025-01-04' where publication_date_precision='month';
 raise exception 'bad day allowed';
 exception when check_violation then null; end;
end $$;
set local role anon;
do $$ begin
 if public.policy_detail('sample-1')#>>'{sources,0,publication_period}' is distinct from '2025-05'
 or public.policy_detail('sample-1')#>>'{sources,0,published_on}' is not null
 or public.policy_detail('sample-2')#>>'{sources,0,publication_period}' is distinct from '2025'
 or public.policy_detail('sample-3') is not null then raise exception 'projection'; end if;
end $$;
select 'PASS date precision and anon visibility';
rollback;
