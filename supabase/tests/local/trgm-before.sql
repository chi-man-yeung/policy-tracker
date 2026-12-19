-- Simulate the remaining hosted pg_trgm ACLs after 0004.
create schema extensions;
grant usage on schema extensions to anon,authenticated;
select format('grant execute on function %s to public, anon, authenticated',p.oid::regprocedure)
from pg_proc p join pg_depend d on d.objid=p.oid and d.classid='pg_proc'::regclass
join pg_extension e on e.oid=d.refobjid where e.extname='pg_trgm' and d.deptype='e'
\gexec
select 'before move: public functions executable='||count(*) from pg_proc
where pronamespace='public'::regnamespace and has_function_privilege('anon',oid,'EXECUTE');
create temporary table original_index as select indexrelid,indclass from pg_index
where indexrelid='public.policies_title_trgm_idx'::regclass;
