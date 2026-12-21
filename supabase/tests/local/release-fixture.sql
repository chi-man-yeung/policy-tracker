-- Disposable databases only. Reserve the import event number for this cohort.
select setval('public.audit_log_id_seq',2000);
insert into public.jurisdictions(code,name) values ('TEST','[SAMPLE] Test');
insert into public.authorities(name,jurisdiction_id)
 select '[SAMPLE] Authority',id from public.jurisdictions where code='TEST';
insert into public.topics(name,slug) values ('[SAMPLE] Topic','release-test');
insert into public.policies(slug,title,jurisdiction_id,lead_authority_id,instrument_type,status)
 select 'release-'||n,'[SAMPLE] Release '||n,a.jurisdiction_id,a.id,'report','research_only'
 from generate_series(1,340) n cross join public.authorities a where a.name='[SAMPLE] Authority';
insert into public.sources(policy_id,url,title,published_on,accessed_on)
 select id,'https://example.invalid/'||slug,title,'2025-01-01','2025-02-01' from public.policies where slug like 'release-%';
insert into public.policy_topics(policy_id,topic_id)
 select p.id,t.id from public.policies p cross join public.topics t where p.slug like 'release-%' and t.slug in ('release-test','defi');
insert into public.audit_log(id,table_name,action,row_id,new_data) overriding system value
 select 1259,'document_import','IMPORT',repeat('f',64),jsonb_build_object('filename','[SAMPLE] verified.xlsx','count',340,
 'imported',jsonb_agg(jsonb_build_object('id',id::text,'line',n+1,'title',title,'raw',
 jsonb_build_object('review_status',case when n<=293 then 'Verified' else 'Needs review' end,
 'publication_date','2025-01-01','tracker_record_type','policy')) order by n))
 from (select id,title,split_part(slug,'-',2)::integer n from public.policies where slug like 'release-%') p;
