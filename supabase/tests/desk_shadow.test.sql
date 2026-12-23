-- The temp schema precedes pg_catalog for implicit relation and type lookups.
-- Deliberately incompatible objects must never be read or written by the desk.
begin;
create temp table audit_log(trap integer);
create temp table policies(trap integer);
create temp table topics(trap integer);
create temp table authorities(trap integer);
create temp table jurisdictions(trap integer);
create temp table user_roles(trap integer);
create temp table sources(trap integer);
create temp table policy_status_history(trap integer);
create temp table pg_attribute(trap integer);
create temp table pg_constraint(trap integer);
create temp table pg_enum(trap integer);
create temp table app_role(trap integer);
create temp table instrument_type(trap integer);
create temp table policy_status(trap integer);

insert into auth.users(id) values ('00000000-0000-0000-0000-000000000088');
insert into public.user_roles values ('00000000-0000-0000-0000-000000000088','editor');
insert into public.policies(slug,title,jurisdiction_id,instrument_type)
select 'shadow','[SAMPLE] Shadow',id,'report' from public.jurisdictions where code='INTL';
insert into public.developments(policy_id,jurisdiction_id,type,title,occurred_on,new_status,review_status)
select id,jurisdiction_id,'adopted','[SAMPLE] Event',current_date,'adopted','published'
from public.policies where slug='shadow';

set local session authorization authenticator;
set local role authenticated;
set local request.jwt.claims='{"sub":"00000000-0000-0000-0000-000000000088","role":"authenticated","exp":4102444800,"is_anonymous":false,"aal":"aal2","amr":[{"method":"totp"}]}';
do $$ declare item jsonb; begin
  perform public.editor_desk('catalog','{}');
  perform public.editor_desk('save','{"table":"topics","data":{"slug":"shadow","name":"[SAMPLE] Shadow"}}');
  item:=public.editor_desk('list','{"table":"topics"}')->'rows'->0;
  if item->>'slug' is distinct from 'shadow' then raise exception 'wrong topic'; end if;
  perform public.editor_desk('delete',jsonb_build_object('table','topics','id',item->>'record_id','revision',item->>'revision'));
end $$;
reset session authorization;
reset role;
do $$ begin
  if not exists(select 1 from public.policies where slug='shadow' and status='adopted')
     or not exists(select 1 from public.policy_status_history h join public.policies p on p.id=h.policy_id where p.slug='shadow')
     or not exists(select 1 from public.audit_log where table_name='topics' and new_data->>'slug'='shadow')
     or exists(select 1 from public.topics where slug='shadow')
  then raise exception 'shadowed write'; end if;
  raise notice 'PASS temporary tables, catalog relations and enum names cannot redirect desk or trigger operations';
end $$;
rollback;
