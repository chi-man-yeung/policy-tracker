do $$ begin
 if (select count(*) from tracker_private.framework_reviews where state='unverified' and verified_on is null)<>26
 or public.framework_map()<>'[]' or (select count(*) from tracker_private.framework_reviews where warning ilike '%secondary%')<4
 then raise exception 'Baseline integrity';end if;
 raise notice 'PASS 26 unverified, no public assessments after two seed runs';
end $$;
rollback;
