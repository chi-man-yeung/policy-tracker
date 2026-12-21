-- A single reviewed cohort. Never accept document IDs, review flags or actors
-- from the caller. Keep the manifest and the reverse operation in audit_log.
create function tracker_private.release_revision(ids bigint[], js bigint[], aa bigint[], tt bigint[])
returns text language sql stable set search_path=pg_catalog as $$
  select encode(sha256(convert_to(jsonb_build_array(
    (select jsonb_agg(array[id::text,xmin::text] order by id) from public.policies where id=any(ids)),
    (select jsonb_agg(array[id::text,xmin::text] order by id) from public.sources where policy_id=any(ids)),
    (select jsonb_agg(array[policy_id,topic_id] order by policy_id,topic_id) from public.policy_topics where policy_id=any(ids)),
    (select jsonb_agg(array[policy_id,authority_id] order by policy_id,authority_id) from public.policy_authorities where policy_id=any(ids)),
    (select jsonb_agg(array[id::text,xmin::text] order by id) from public.jurisdictions where id=any(js)),
    (select jsonb_agg(array[id::text,xmin::text] order by id) from public.authorities where id=any(aa)),
    (select jsonb_agg(array[id::text,xmin::text] order by id) from public.topics where id=any(tt))
  )::text,'UTF8')),'hex')
$$;
revoke all on function tracker_private.release_revision(bigint[],bigint[],bigint[],bigint[]) from public,anon,authenticated,service_role;

create function public.verified_release(op text, payload jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
  entries jsonb; manifest jsonb; last_id bigint; live boolean; summary jsonb;
  ids bigint[]; excluded bigint[]; js bigint[]; aa bigint[]; tt bigint[];
  dj bigint[]; da bigint[]; dt bigint[]; missing int; changed int;
  revision text; proof text; problems text[]:='{}'; publish_now boolean;
begin
  -- Reuse the gateway, JWT, TOTP, expiration and locked membership checks.
  if (public.editor_desk('access','{}')->>'admin') is distinct from 'true'
    then raise insufficient_privilege; end if;
  if op is null or op not in ('preview','publish','withdraw') then raise exception 'Invalid action'; end if;
  if op<>'preview' then
    perform pg_advisory_xact_lock(612008);
    lock table public.jurisdictions,public.authorities,public.topics,public.policies,
      public.sources,public.policy_topics,public.policy_authorities,public.developments,
      public.jurisdiction_profiles,public.development_topics,public.stablecoin_regulatory_status
      in share row exclusive mode nowait;
  end if;
  select new_data->'imported' into strict entries from public.audit_log
    where id=1259 and table_name='document_import' and action='IMPORT';
  select id,action='PUBLISH',new_data into last_id,live,manifest from public.audit_log
    where table_name='verified_release' and row_id='1259' order by id desc limit 1;
  live:=coalesce(live,false);
  select array_agg(distinct (x->>'id')::bigint order by (x->>'id')::bigint)
           filter(where x->'raw'->>'review_status'='Verified'),
         array_agg(distinct (x->>'id')::bigint)
           filter(where x->'raw'->>'review_status'='Needs review')
    into ids,excluded from jsonb_array_elements(entries) x;
  if jsonb_array_length(entries) is distinct from 340 or cardinality(ids) is distinct from 293
     or cardinality(excluded) is distinct from 47 or ids && excluded
     or (select count(*) from public.policies where id=any(ids) and is_published=live)<>293
     or (select count(*) from public.policies where id=any(excluded) and not is_published)<>47
  then return jsonb_build_object('blocked',array['Expected 293 Verified and 47 excluded drafts with intact IDs and publication states.'],
      'selected',cardinality(ids),'excluded',cardinality(excluded)); end if;

  select count(*) into missing from public.policies p where p.id=any(ids) and
    (not exists(select 1 from public.sources s where s.policy_id=p.id and s.is_primary
      and s.development_id is null and (s.jurisdiction_id is null or s.jurisdiction_id=p.jurisdiction_id)
      and s.published_on is not null and s.url ~* '^https?://[^/@[:space:]]+(/|$)')
    or exists(select 1 from public.sources s where s.policy_id=p.id and s.is_primary and s.published_on is null));
  if missing>0 then problems:=array_append(problems,'Missing dated primary source'); end if;
  if exists(select 1 from jsonb_array_elements(entries) x where x->'raw'->>'review_status'='Verified'
      and nullif(trim(x->'raw'->>'publication_date'),'') is null)
    then problems:=array_append(problems,'Missing workbook publication date'); end if;
  if exists(select 1 from public.policies p left join public.authorities a on a.id=p.lead_authority_id
    where p.id=any(ids) and (a.jurisdiction_id is distinct from p.jurisdiction_id
      or not exists(select 1 from public.policy_topics pt where pt.policy_id=p.id)))
    then problems:=array_append(problems,'Missing topic or incorrect lead authority'); end if;

  select array_agg(distinct a) into aa from (
    select lead_authority_id a from public.policies where id=any(ids)
    union select authority_id from public.policy_authorities where policy_id=any(ids)) refs;
  select array_agg(distinct topic_id) into tt from public.policy_topics where policy_id=any(ids);
  select array_agg(distinct j) into js from (
    select jurisdiction_id j from public.policies where id=any(ids)
    union select jurisdiction_id from public.authorities where id=any(aa)) refs;
  if exists(select 1 from public.jurisdictions j join public.jurisdictions parent on parent.id=j.parent_id
    where j.id=any(js) and not parent.is_published)
    or exists(select 1 from public.topics t join public.topics parent on parent.id=t.parent_id
    where t.id=any(tt) and not parent.is_published)
    then problems:=array_append(problems,'Unpublished parent reference'); end if;
  if live then
    select array(select jsonb_array_elements_text(manifest->'jurisdictions')::bigint),
           array(select jsonb_array_elements_text(manifest->'authorities')::bigint),
           array(select jsonb_array_elements_text(manifest->'topics')::bigint) into dj,da,dt;
  else
    select array(select id from public.jurisdictions where id=any(js) and not is_published order by id),
           array(select id from public.authorities where id=any(aa) and not is_published order by id),
           array(select id from public.topics where id=any(tt) and not is_published order by id) into dj,da,dt;
  end if;
  -- Refuse collateral visibility changes in either direction.
  if exists(select 1 from public.policies p where p.is_published and not (p.id=any(ids))
      and (p.jurisdiction_id=any(dj) or p.lead_authority_id=any(da)
        or exists(select 1 from public.policy_topics where policy_id=p.id and topic_id=any(dt))
        or exists(select 1 from public.policy_authorities where policy_id=p.id and authority_id=any(da))))
    or exists(select 1 from public.developments d where review_status='published' and
      (policy_id=any(ids) or jurisdiction_id=any(dj) or authority_id=any(da)
        or exists(select 1 from public.development_topics where development_id=d.id and topic_id=any(dt))))
    or exists(select 1 from public.jurisdiction_profiles where is_published and (jurisdiction_id=any(dj) or lead_policy_id=any(ids)))
    or exists(select 1 from public.stablecoin_regulatory_status where is_verified and (jurisdiction_id=any(dj) or authority_id=any(da) or policy_id=any(ids)))
    or exists(select 1 from public.authorities where is_published and jurisdiction_id=any(dj) and not(id=any(da)))
    then problems:=array_append(problems,'Shared published dependencies require review'); end if;

  revision:=tracker_private.release_revision(ids,js,aa,tt);
  -- Workbook verification must not silently carry over to later edits.
  if last_id is null and exists(
    select 1 from public.audit_log l
    where l.changed_at>(select changed_at from public.audit_log where id=1259)
      and ((l.table_name='policies' and l.row_id=any(ids::text[]))
        or (l.table_name in ('sources','policy_topics') and
          (l.old_data->>'policy_id'=any(ids::text[]) or l.new_data->>'policy_id'=any(ids::text[])))))
    then problems:=array_append(problems,'Selected records changed since import. Review required.'); end if;
  if last_id is not null and revision is distinct from manifest->>'revision' then
    problems:=array_append(problems,'Release changed since the previous action. Review required.');
  end if;
  proof:=encode(sha256(convert_to(jsonb_build_array(revision,last_id,live,auth.uid(),ids,excluded)::text,'UTF8')),'hex');
  if op='preview' then
    return jsonb_build_object('selected',cardinality(ids),'excluded',cardinality(excluded),'live',live,
      'blocked',problems,'missingDates',missing,'proof',case when cardinality(problems)=0 then proof end,
      'breakdown',(with cohort as (
        select x->'raw'->>'review_status' as review,coalesce(x->'raw'->>'tracker_record_type','Unknown') kind,
               j.code,p.status::text as status
        from jsonb_array_elements(entries) x join public.policies p on p.id=(x->>'id')::bigint
        join public.jurisdictions j on j.id=p.jurisdiction_id
      ), counts as (
        select review,label,value,count(*) n from cohort
        cross join lateral (values ('Workbook type',kind),('Jurisdiction',code),('Policy status',status)) v(label,value)
        group by review,label,value
      ), groups as (
        select review,label,jsonb_object_agg(value,n) totals from counts group by review,label
      ) select jsonb_object_agg(review,details) from
          (select review,jsonb_object_agg(label,totals) details from groups group by review) q),
      'references',jsonb_build_object(
        'jurisdictions',array(select code from public.jurisdictions where id=any(dj) order by code),
        'authorities',array(select j.code||' / '||a.name from public.authorities a join public.jurisdictions j on j.id=a.jurisdiction_id where a.id=any(da) order by 1),
        'topics',array(select slug from public.topics where id=any(dt) order by slug)));
  end if;
  publish_now:=op='publish';
  if payload->>'proof' is null or payload->>'confirm' is distinct from op then raise exception 'Confirmation required'; end if;
  if publish_now=live and payload->>'proof'=manifest->>'proof' then return '{"unchanged":true}'::jsonb; end if;
  if publish_now=live or payload->>'proof' is distinct from proof or cardinality(problems)>0
    then raise exception 'Blocked or stale preview'; end if;
  if publish_now then
    update public.jurisdictions set is_published=true where id=any(dj);
    update public.authorities set is_published=true where id=any(da);
    update public.topics set is_published=true where id=any(dt);
    if exists(select 1 from public.jurisdictions where id=any(js) and not is_published)
      or exists(select 1 from public.authorities where id=any(aa) and not is_published)
      or exists(select 1 from public.topics where id=any(tt) and not is_published)
      then raise exception 'Unpublished dependency'; end if;
  end if;
  update public.policies set is_published=publish_now where id=any(ids) and is_published=live;
  get diagnostics changed=row_count;
  if changed<>293 then raise exception 'Selection drift'; end if;
  if not publish_now then
    update public.topics set is_published=false where id=any(dt);
    update public.authorities set is_published=false where id=any(da);
    update public.jurisdictions set is_published=false where id=any(dj);
  end if;
  summary:=jsonb_build_object('documents',ids,'jurisdictions',dj,'authorities',da,'topics',dt,
    'proof',proof,'revision',tracker_private.release_revision(ids,js,aa,tt),'previous',last_id);
  insert into public.audit_log(table_name,action,row_id,changed_by,new_data)
    values('verified_release',upper(op),'1259',auth.uid(),summary);
  return jsonb_build_object('changed',changed,'live',publish_now);
end $$;
revoke all on function public.verified_release(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.verified_release(text,jsonb) to authenticated;
