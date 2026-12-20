begin;
insert into policies(slug,title,jurisdiction_id,instrument_type,is_published)
 select 'profile-hidden','[SAMPLE] Draft',id,'report',false from jurisdictions where code='EU';
update jurisdiction_profiles set is_published=true,lead_policy_id=(select id from policies where slug='profile-hidden')
 where jurisdiction_id in (select id from jurisdictions where code in ('EU','JP'));
update jurisdictions set is_published=false where code='JP';
create function pg_temp.profile_check() returns void language plpgsql as $$
begin
 if exists(select 1 from jurisdiction_map where code in ('JP','HK'))
 or not exists(select 1 from jurisdiction_map where code='EU' and policy_count=0 and policy_slug is null
 and policy_title is null and '040'=any(map_ids))
 then raise exception 'profile, jurisdiction or policy visibility failed'; end if;
end $$;
set local role anon;
select pg_temp.profile_check();
set local role authenticated;
select pg_temp.profile_check();
rollback;
