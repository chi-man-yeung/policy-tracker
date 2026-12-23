begin;
\i /tmp/release-fixture.sql
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000099');
insert into public.user_roles values ('00000000-0000-0000-0000-000000000099','admin');
set local session authorization authenticator;
set local role authenticated;
set local request.jwt.claims='{"sub":"00000000-0000-0000-0000-000000000099","role":"authenticated","exp":4102444800,"is_anonymous":false,"aal":"aal2","amr":[{"method":"totp"}]}';
do $$ begin
 if has_function_privilege('service_role','public.verified_release(text,jsonb)','execute')
    or has_function_privilege('anon','public.verified_release(text,jsonb)','execute')
 then raise exception 'Unexpected direct access'; end if;
end $$;
reset role;
reset session authorization;
savepoint clean;
-- Inject a document failure after the reference updates.
create function public.reject_fixture() returns trigger language plpgsql as $$
begin raise exception 'fixture failure'; end $$;
create trigger reject_fixture before update on public.policies for each row execute function public.reject_fixture();
set local session authorization authenticator;
set local role authenticated;
do $$ begin
 begin
  perform public.verified_release('publish',jsonb_build_object('confirm','publish','proof',public.verified_release('preview','{}')->>'proof'));
  raise exception 'Publication should have failed';
 exception when raise_exception then if sqlerrm<>'fixture failure' then raise; end if; end;
end $$;
reset role;
reset session authorization;
do $$ begin
 if exists(select 1 from public.jurisdictions where code='TEST' and is_published)
 or exists(select 1 from public.audit_log where table_name='verified_release')
 then raise exception 'Partial publication'; end if;
end $$;
rollback to clean;
update public.sources set published_on=null where url='https://example.invalid/release-1';
set local session authorization authenticator;
set local role authenticated;
do $$ begin
 if public.verified_release('preview','{}')->>'proof' is not null then raise exception 'Missing date passed'; end if;
end $$;
rollback to clean;
update public.audit_log set new_data=jsonb_set(new_data,'{imported,0,raw,review_status}','"Needs review"') where id=1259;
set local session authorization authenticator;
set local role authenticated;
do $$ begin
 if public.verified_release('preview','{}')->>'proof' is not null then raise exception 'Wrong count passed'; end if;
end $$;
rollback to clean;
update public.policies set lead_authority_id=null where slug='release-1';
set local session authorization authenticator;
set local role authenticated;
do $$ begin
 if public.verified_release('preview','{}')->>'proof' is not null then raise exception 'Missing authority passed'; end if;
end $$;
rollback to clean;
set local session authorization authenticator;
set local role authenticated;
do $$ declare p jsonb; result jsonb; begin
 p:=public.verified_release('preview','{}');
 if p->>'selected'<>'293' or p->>'excluded'<>'47' or p->>'proof' is null then raise exception 'Preview failed %',p; end if;
 begin
   perform public.verified_release('publish','{"proof":"wrong","confirm":"publish"}');
   raise exception 'Accepted stale confirmation';
 exception when raise_exception then if sqlerrm<>'Blocked or stale preview' then raise; end if; end;
 p:=jsonb_build_object('proof',p->>'proof','confirm','publish');
 result:=public.verified_release('publish',p);
 if result->>'changed'<>'293' or public.verified_release('publish',p)->>'unchanged' is distinct from 'true' then raise exception 'Retry failed'; end if;
end $$;
reset role;
reset session authorization;
do $$ begin
 if (select count(*) from public.policies where slug like 'release-%' and is_published)<>293
 or exists(select 1 from public.policies where slug like 'release-%' and split_part(slug,'-',2)::int>293 and is_published)
 or (select count(*) from public.audit_log where table_name='verified_release' and changed_by='00000000-0000-0000-0000-000000000099')<>1
 then raise exception 'Selection or audit mismatch'; end if;
end $$;
set local role anon;
do $$ begin
 if (select count(*) from public.policy_overview where slug like 'release-%')<>293 then raise exception 'Visibility mismatch'; end if;
end $$;
reset role;
savepoint released;
insert into public.policies(slug,title,jurisdiction_id,instrument_type,is_published)
 select 'shared','[SAMPLE] Shared',id,'report',true from public.jurisdictions where code='TEST';
set local session authorization authenticator;
set local role authenticated;
do $$ begin
 if public.verified_release('preview','{}')->>'proof' is not null then raise exception 'Shared withdrawal'; end if;
end $$;
rollback to released;
update public.sources set title='[SAMPLE] Edited' where url='https://example.invalid/release-1';
set local session authorization authenticator;
set local role authenticated;
do $$ begin
 if public.verified_release('preview','{}')->>'proof' is not null then raise exception 'Unsafe undo'; end if;
end $$;
rollback to released;
set local session authorization authenticator;
set local role authenticated;
select public.verified_release('withdraw',jsonb_build_object('confirm','withdraw','proof',public.verified_release('preview','{}')->>'proof'));
reset role;
reset session authorization;
do $$ begin
 if exists(select 1 from public.policies where slug like 'release-%' and is_published)
 or exists(select 1 from public.jurisdictions where code='TEST' and is_published)
 or exists(select 1 from public.authorities where name='[SAMPLE] Authority' and is_published)
 or exists(select 1 from public.topics where slug='release-test' and is_published)
 or not exists(select 1 from public.topics where slug='defi' and is_published)
 then raise exception 'Withdrawal mismatch'; end if;
end $$;
rollback;
