begin;
insert into jurisdictions(code,name) values ('FIX','[SAMPLE] Hidden');
insert into authorities(jurisdiction_id,name,short_name)
select id,'[SAMPLE] Hidden','FIX' from jurisdictions where code='INTL';
insert into policies(slug,title,jurisdiction_id,instrument_type,is_published,summary)
select 'test-'||lower(code),'[SAMPLE] Policy',id,'report',true,'[SAMPLE] Summary'
from jurisdictions where code in ('INTL','FIX');
insert into policies(slug,title,jurisdiction_id,instrument_type,is_published,lead_authority_id)
select 'test-authority','[SAMPLE] Policy',jurisdiction_id,'report',true,id from authorities where short_name='FIX';
insert into policies(slug,title,jurisdiction_id,instrument_type,is_published)
select 'test-draft','[SAMPLE] Draft',id,'report',false from jurisdictions where code='INTL';
insert into developments(policy_id,jurisdiction_id,type,title,occurred_on,review_status)
select p.id,j.id,'report','[SAMPLE] '||j.code,current_date,r::review_status
from policies p cross join jurisdictions j cross join unnest(array['draft','published']) r
where p.slug='test-intl' and j.code in ('FIX','INTL');
insert into sources(development_id,url) select id,'https://example.invalid/event' from developments;
insert into sources(policy_id,url,is_primary)
select id,'https://example.invalid/policy',flag from policies cross join unnest(array[true,false]) flag;
insert into sources(policy_id,development_id,url)
select p.id,d.id,'https://example.invalid/mixed' from policies p cross join developments d where p.slug='test-draft';
do $$ begin
 if has_function_privilege('authenticated','public.policy_detail(text)','execute')
 or has_function_privilege('service_role','public.policy_detail(text)','execute')
 then raise exception 'unexpected detail access'; end if;
end $$;
set local role anon;
do $$ declare item jsonb:=public.policy_detail('test-intl'); begin
 if public.policy_detail('test-fix') is not null or public.policy_detail('test-authority') is not null
 or public.policy_detail('test-draft') is not null or public.policy_detail('missing') is not null
 or item->>'summary' is distinct from '[SAMPLE] Summary'
 or jsonb_array_length(item->'developments') is distinct from 1
 or item#>>'{developments,0,title}' is distinct from '[SAMPLE] INTL'
 or jsonb_array_length(item->'sources') is distinct from 2
 or item::text like '%mixed%' then raise exception 'detail visibility failed'; end if;
end $$;
rollback;
