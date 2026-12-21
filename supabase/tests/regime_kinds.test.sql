begin;
do $$
declare
  federal bigint;
  zone bigint;
  local_id bigint;
begin
  select id into strict federal from public.jurisdictions where code='AE' and kind='country';
  insert into public.jurisdictions(code,name,kind,parent_id)
    values ('TEST-ZONE','[SAMPLE] Zone','financial_free_zone',federal) returning id into zone;
  insert into public.jurisdictions(code,name,kind,parent_id)
    values ('TEST-EM','[SAMPLE] Emirate','emirate',federal);
  insert into public.authorities(name,kind,jurisdiction_id)
    values ('[SAMPLE] Regulator','financial_regulator',zone) returning id into local_id;
  if (select count(*) from public.jurisdictions where parent_id=federal and not is_published
      and code in ('TEST-ZONE','TEST-EM')) <> 2
     or not exists (select 1 from public.authorities where id=local_id and jurisdiction_id=zone and not is_published)
     or not exists (select 1 from public.authorities where short_name='CBUAE' and jurisdiction_id=federal)
  then raise exception 'Regime draft defaults or authority ownership changed'; end if;
end $$;
rollback;
