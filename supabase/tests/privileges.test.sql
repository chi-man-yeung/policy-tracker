do $$
declare r text; p text; funcs text[]; expected text[];
begin
 foreach r in array array['anon','authenticated'] loop
   foreach p in array array['INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN'] loop
     if exists(select 1 from pg_class where relnamespace='public'::regnamespace and relkind in ('r','v')
       and has_table_privilege(r,oid,p)) then raise exception '% has %',r,p; end if;
   end loop;
   if exists(select 1 from pg_class where relnamespace='public'::regnamespace and relkind in ('r','v')
       and has_any_column_privilege(r,oid,'INSERT,UPDATE,REFERENCES')) then raise exception 'column write'; end if;
   if exists(select 1 from pg_class where relnamespace='public'::regnamespace and relkind='S'
       and case when relkind='S' then has_sequence_privilege(r,oid,'USAGE,SELECT,UPDATE') else false end) then raise exception 'sequence'; end if;
   select array_agg(oid::regprocedure::text order by proname) into funcs from pg_proc
     where pronamespace in ('public'::regnamespace,'tracker_private'::regnamespace)
       and has_function_privilege(r,oid,'EXECUTE');
   expected:=array['tracker_private.batch_published(bigint)','framework_map()','framework_suggest(text,bigint,jsonb)','policy_detail(text)'];
   if r='authenticated' then expected:=array['tracker_private.batch_published(bigint)','editor_desk(text,jsonb)','framework_review(text,jsonb)','tracker_private.is_editor()','verified_release(text,jsonb)']; end if;
   if funcs is distinct from expected then raise exception '% unexpected functions %',r,funcs; end if;
   raise notice 'PASS % writes=0 sequence privileges=0 EXECUTE=%',r,funcs;
 end loop;
 if exists(select 1 from pg_attribute a join pg_class c on c.oid=a.attrelid
    where c.relnamespace='public'::regnamespace and c.relkind in ('r','v') and a.attnum>0 and not a.attisdropped
    and has_column_privilege('anon',c.oid,a.attnum,'SELECT')<>has_column_privilege('authenticated',c.oid,a.attnum,'SELECT'))
 then raise exception 'different column privileges'; end if;
 raise notice 'PASS identical SELECT column grants';
end $$;
