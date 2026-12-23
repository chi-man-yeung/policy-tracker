begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000088');
insert into public.user_roles values ('00000000-0000-0000-0000-000000000088','admin');
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000087');
insert into public.user_roles values ('00000000-0000-0000-0000-000000000087','editor');
insert into tracker_private.framework_reviews(code,origin,proposal)
values ('HK','baseline','{"status":"active","summary":"[SAMPLE]","instruments":"[SAMPLE]","regulator":"[SAMPLE]","development":"[SAMPLE]","effective":"2026","sources":["https://example.invalid/a"]}');
insert into tracker_private.framework_monitor(digest) values(sha256(convert_to(repeat('x',32),'UTF8')));
set local session authorization authenticator;
set local role anon;
do $$ begin
 if public.framework_map()<>'[]' then raise exception 'draft visible'; end if;
 begin perform public.framework_suggest('wrong',null,null);raise exception 'bad key';exception when insufficient_privilege then null;end;
 begin perform public.framework_review('list','{}');raise exception 'anon review';exception when insufficient_privilege then null;end;
 if not public.framework_suggest(repeat('x',32),null,null) then raise exception 'claim failed';end if;
 if public.framework_suggest(repeat('x',32),null,null) then raise exception 'double run';end if;
end $$;
set local role authenticated;
set local request.jwt.claims='{"sub":"00000000-0000-0000-0000-000000000087","role":"authenticated","exp":4102444800,"is_anonymous":false,"aal":"aal2","amr":[{"method":"totp"}]}';
do $$ begin
 begin perform public.framework_review('list','{}');raise exception 'editor review';exception when insufficient_privilege then null;end;
end $$;
set local request.jwt.claims='{"sub":"00000000-0000-0000-0000-000000000088","role":"authenticated","exp":4102444800,"is_anonymous":false,"aal":"aal1"}';
do $$ begin
 begin perform public.framework_review('list','{}');raise exception 'aal1 review';exception when insufficient_privilege then null;end;
end $$;
set local request.jwt.claims='{"sub":"00000000-0000-0000-0000-000000000088","role":"authenticated","exp":4102444800,"is_anonymous":false,"aal":"aal2","amr":[{"method":"totp"}]}';
do $$ declare p jsonb:=public.framework_review('list','{}')->0;begin
 begin perform public.framework_review('publish',p);raise exception 'unverified publish';exception when raise_exception then if sqlerrm<>'Invalid review transition' then raise;end if;end;
 begin
   perform public.framework_review('verify',jsonb_set(p,'{proposal,sources,0}','"javascript:x"')||'{"checked":"yes"}');
   raise exception 'unsafe link';
 exception when raise_exception then if sqlerrm<>'Invalid evidence' then raise;end if;end;
 perform public.framework_review('verify',p||'{"checked":"yes"}');
 begin perform public.framework_review('publish',p);raise exception 'stale accepted';exception when no_data_found then null;end;
end $$;
set local role anon;
do $$ begin if public.framework_map()<>'[]' then raise exception 'verified visible';end if;end $$;
set local role authenticated;
select public.framework_review('publish',public.framework_review('list','{}')->0);
set local role anon;
do $$ declare p jsonb:=public.framework_map()->0;begin
 if p->>'status' is distinct from 'active' or p?'warning' then raise exception 'invalid read';end if;
 if not public.framework_suggest(repeat('x',32),(p->>'id')::bigint,(p-array['id','code','verified_on'])||'{"status":"none"}') then raise exception 'proposal failed';end if;
 if public.framework_map()->0 is distinct from p then raise exception 'auto publication';end if;
end $$;
set local role authenticated;
do $$ declare p jsonb:=public.framework_review('list','{}')->0;begin
 if p#>>'{previous,status}' is distinct from 'active' or p#>>'{proposal,status}' is distinct from 'none'
 then raise exception 'incorrect proposal comparison';end if;
 perform public.framework_review('verify',p||'{"checked":"yes"}');
 perform public.framework_review('publish',public.framework_review('list','{}')->0);
end $$;
set local role anon;
do $$ begin
 if jsonb_array_length(public.framework_map())<>1 or public.framework_map()#>>'{0,status}' is distinct from 'none'
 then raise exception 'replacement failed';end if;
end $$;
reset session authorization;
reset role;
update public.jurisdictions set is_published=false where code='HK';
do $$ begin
 if public.framework_map()<>'[]' then raise exception 'hidden reference';end if;
 if (select count(*) from public.audit_log where table_name='framework_reviews' and changed_by is not null)<2 then raise exception 'audit';end if;
end $$;
rollback;
