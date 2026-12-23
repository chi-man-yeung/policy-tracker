-- Disposable SQL impersonation probes. Neither a synthetic subject nor a whole
-- claims GUC from a non-gateway connection can authorize the definer.
begin;
do $$ begin
 if has_function_privilege('service_role','public.editor_desk(text,jsonb)','execute') then raise exception 'service role can call editor RPC'; end if;
end $$;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000077');
insert into user_roles values ('00000000-0000-0000-0000-000000000077','admin');
set local role authenticated;
set local request.jwt.claims='{"sub":"00000000-0000-0000-0000-000000000077","role":"authenticated","exp":4102444800,"is_anonymous":false,"aal":"aal2","amr":[{"method":"totp"}]}';
do $$ begin
  perform public.editor_desk('save','{"table":"topics","data":{"name":"[SAMPLE] forged","slug":"forged"}}');
  raise exception 'non-gateway claims accepted';
exception when insufficient_privilege then raise notice 'PASS forged complete claims from SQL connection denied'; end $$;
reset role;
set local session authorization authenticator;
set local role authenticated;
set local request.jwt.claims='{"sub":"00000000-0000-0000-0000-000000000078","role":"authenticated","exp":4102444800,"is_anonymous":false,"aal":"aal2","amr":[{"method":"totp"}]}';
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000077';
do $$ begin
  perform public.editor_desk('save','{"table":"topics","data":{"name":"[SAMPLE] forged","slug":"forged"}}');
  raise exception 'forged legacy UUID accepted';
exception when insufficient_privilege then raise notice 'PASS forged UUID setting conflicting with gateway JWT denied'; end $$;
rollback;
