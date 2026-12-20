do $$ begin
 if exists(select proowner,proacl,proconfig,prosecdef from original_acl except
   select proowner,proacl,proconfig,prosecdef from pg_proc where oid='public.policy_detail(text)'::regprocedure)
 then raise exception 'owner, privileges, path or definer changed'; end if;
end $$;
set local role anon;
do $$ declare item jsonb:=public.policy_detail(current_setting('test.citation_slug')); begin
 if jsonb_array_length(item->'sources') is distinct from 2 or not (item->'sources' @>
 '[{"url":"https://example.invalid/source"},{"url":"https://example.invalid/document"}]'::jsonb)
 then raise exception '0009 did not recover edited citation'; end if;
 raise notice 'PASS 0009 restored both imported citations without rewriting data';
end $$;
reset role;
select id as other from public.jurisdictions where code='EU' \gset
insert into public.developments(policy_id,jurisdiction_id,type,title,occurred_on,review_status)
 values (:pid,:other,'report','[SAMPLE] Regional',current_date,'published') returning id as eid \gset
insert into public.sources(policy_id,development_id,jurisdiction_id,is_primary,url) values
 (null,:eid,:other,true,'https://example.invalid/regional'),
 (:pid,null,:other,true,'https://example.invalid/wrong-policy-region'),
 (null,:eid,:jid,true,'https://example.invalid/wrong-event-region'),
 (:pid,:eid,:jid,true,'https://example.invalid/conflicting-parents'),
 (:pid,null,:jid,false,'https://example.invalid/secondary'),
 (null,null,:jid,true,'https://example.invalid/standalone');
set local role anon;
do $$ declare item jsonb:=public.policy_detail(current_setting('test.citation_slug')); begin
 if jsonb_array_length(item->'sources') is distinct from 3
 or not (item->'sources' @> '[{"url":"https://example.invalid/regional"}]'::jsonb)
 then raise exception 'jurisdiction or parent mismatch'; end if;
end $$;
reset role;
update public.jurisdictions set is_published=false where id=:other;
set local role anon;
do $$ begin
 if jsonb_array_length(public.policy_detail(current_setting('test.citation_slug'))->'sources') is distinct from 2
 then raise exception 'hidden jurisdiction leaked'; end if;
end $$;
reset role;
update public.policies set is_published=false where id=:pid;
set local role anon;
do $$ begin
 if public.policy_detail(current_setting('test.citation_slug')) is not null then raise exception 'draft leaked'; end if;
 raise notice 'PASS parent matching, standalone and secondary exclusion, withdrawal and ACL checks';
end $$;
reset role;
rollback to before_fixture;
