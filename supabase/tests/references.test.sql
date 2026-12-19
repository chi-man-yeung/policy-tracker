begin;
do $$ begin
 if exists(select 1 from jurisdictions where not is_published) or
 exists(select 1 from topics where not is_published) or
 exists(select 1 from authorities where not is_published) then raise exception 'backfill'; end if;
end $$;
insert into auth.users values ('00000000-0000-0000-0000-000000000009');
insert into user_roles values ('00000000-0000-0000-0000-000000000009','editor');
insert into jurisdictions(code,name) values ('FIX','[SAMPLE] Hidden');
insert into topics(slug,name) values ('fixture-hidden','[SAMPLE] Hidden');
insert into authorities(jurisdiction_id,name,short_name) select id,'[SAMPLE] Hidden','FIX' from jurisdictions where code='INTL';
insert into policies(slug,title,jurisdiction_id,instrument_type,is_published)
select 'fixture-'||lower(code),'[SAMPLE] Policy',id,'report',true from jurisdictions where code in ('FIX','INTL');
insert into policies(slug,title,jurisdiction_id,lead_authority_id,instrument_type,is_published)
select 'fixture-authority','[SAMPLE] Policy',jurisdiction_id,id,'report',true from authorities where short_name='FIX';
insert into policy_topics select p.id,t.id from policies p cross join topics t where p.slug='fixture-intl' and t.slug='fixture-hidden';
create function pg_temp.check_visibility() returns void language plpgsql as $$
begin
 if exists(select 1 from jurisdictions where code='FIX') or exists(select 1 from authorities where short_name='FIX')
 or exists(select 1 from topics where slug='fixture-hidden') or exists(select 1 from policies where slug in ('fixture-fix','fixture-authority'))
 or exists(select 1 from policy_overview where slug in ('fixture-fix','fixture-authority') or 'fixture-hidden'=any(topics))
 or not exists(select 1 from policy_overview where slug='fixture-intl')
 or exists(select 1 from policy_topics where policy_id=(select id from policies where slug='fixture-intl'))
 then raise exception 'draft reference isolation failed'; end if;
end $$;
set local role anon;
select pg_temp.check_visibility();
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000008';
select pg_temp.check_visibility();
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000009';
select pg_temp.check_visibility();
rollback;
