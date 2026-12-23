-- Executed inside the local runner's single transaction. Undo test rows at the end.
savepoint before_fixture;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000009');
insert into public.user_roles values ('00000000-0000-0000-0000-000000000009','editor');
select id as jid from public.jurisdictions where code='INTL' \gset
set local session authorization authenticator;
set local role authenticated;
set local request.jwt.claims='{"sub":"00000000-0000-0000-0000-000000000009","role":"authenticated","exp":4102444800,"is_anonymous":false,"aal":"aal2","amr":[{"method":"totp"}]}';
select public.editor_desk('import',jsonb_build_object(
 'digest',repeat('e',64),'filename','fixture.csv',
 'snapshot',public.editor_desk('catalog',jsonb_build_object('digest',repeat('e',64)))->>'snapshot',
 'rows',jsonb_build_array(jsonb_build_object('jurisdiction',:jid,'type','report','status','proposed',
 'title','[SAMPLE] Citation','tags','[]'::jsonb,'errors','[]'::jsonb,
 'r',jsonb_build_object('source_url','https://example.invalid/source','document_url','https://example.invalid/document')))));
reset role;
reset session authorization;
do $$ begin
 if (select count(*) from public.sources s join public.policies p on p.id=s.policy_id
     where s.is_primary and s.jurisdiction_id is null and not p.is_published and p.title='[SAMPLE] Citation')<>2
 then raise exception 'imported citations should carry only policy_id'; end if;
end $$;
select id as pid, slug as fixture_slug from public.policies where title='[SAMPLE] Citation' \gset
select id as sid,xmin::text as rev from public.sources where url='https://example.invalid/source' \gset
-- Simulate publication only inside this disposable database.
update public.policies set is_published=true where id=:pid;
select set_config('test.citation_slug',:'fixture_slug',true);
set local role anon;
do $$ begin
 if jsonb_array_length(public.policy_detail(current_setting('test.citation_slug'))->'sources') is distinct from 2
 then raise exception 'expected both citations before edit'; end if;
end $$;
reset role;
set local session authorization authenticator;
set local role authenticated;
select public.editor_desk('save',jsonb_build_object('table','sources','id',:sid,'revision',:'rev',
 'data',jsonb_build_object('jurisdiction_id',:jid)));
reset role;
reset session authorization;
set local role anon;
do $$ declare item jsonb:=public.policy_detail(current_setting('test.citation_slug')); begin
 if jsonb_array_length(item->'sources') is distinct from 1
 or item#>>'{sources,0,url}' is distinct from 'https://example.invalid/document'
 then raise exception 'expected 0008 to hide only the edited citation'; end if;
 raise notice 'PASS reproduced 0008 citation loss after editor save (2 -> 1)';
end $$;
reset role;
create temporary table original_acl as
 select proowner,proacl,proconfig,prosecdef from pg_proc where oid='public.policy_detail(text)'::regprocedure;
