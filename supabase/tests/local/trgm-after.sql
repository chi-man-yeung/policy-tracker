begin;
insert into policies(slug,title,jurisdiction_id,instrument_type)
select 'local-search','[SAMPLE] Policy index check',id,'report' from jurisdictions where code='INTL';
set local search_path=public,extensions;
set local enable_seqscan=off;
do $$
declare plan json;
begin
 if not exists(select 1 from pg_index join original_index using(indexrelid,indclass)
    where indisvalid and indisready) then raise exception 'index changed'; end if;
 if (select count(*) from policies where title ilike '%policy%')<>1
    or (select count(*) from policies where title operator(extensions.%) '[SAMPLE] Policy index check')<>1
    or similarity('policy','policy')<>1 then raise exception 'search mismatch'; end if;
 execute 'explain (format json) select title from policies where title ilike ''%policy%''' into plan;
 if plan::text not like '%policies_title_trgm_idx%' then raise exception 'missing index scan'; end if;
 raise notice 'PASS same valid index/opclass, GIN scan, ILIKE, similarity, qualified operator';
end $$;
set local role anon;
select 'anon qualified similarity='||extensions.similarity('policy','policy');
reset role;
rollback;
