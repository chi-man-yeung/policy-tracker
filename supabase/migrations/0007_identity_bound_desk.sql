-- Apply atomically after 0006. No application SQL login or new schema exposure.
-- Private helpers are invoker-only, called by the guarded RPC below.
create function tracker_private.desk_linked(target regclass, rid bigint, imported boolean)
returns boolean language plpgsql set search_path=pg_catalog,public,pg_temp as $$
declare fk record; hit boolean;
begin
  for fk in select c.conrelid::regclass as rel,a.attname as col
    from pg_constraint c join pg_attribute a on a.attrelid=c.conrelid and a.attnum=any(c.conkey)
    where c.contype='f' and c.confrelid=target
  loop
    if imported and fk.rel in ('public.sources'::regclass,'public.policy_topics'::regclass) then continue; end if;
    execute format('select exists(select 1 from %s where %I=$1)',fk.rel,fk.col) into hit using rid;
    if hit then return true; end if;
  end loop;
  return false;
end $$;

create function tracker_private.desk_undo(batch bigint) returns text
language plpgsql set search_path=pg_catalog,public,pg_temp as $$
declare item jsonb; rid bigint; removed bigint[]:='{}'; kept bigint[]:='{}'; entries jsonb;
begin
  select new_data->'imported' into strict entries from audit_log
    where id=batch and table_name='document_import' and action='IMPORT';
  for item in select value from jsonb_array_elements(entries) loop
    rid:=(item->>'id')::bigint;
    perform id from policies where id=rid and not is_published for update;
    if not found then kept:=kept||rid; continue; end if;
    perform id from sources where policy_id=rid for update;
    perform topic_id from policy_topics where policy_id=rid for update;
    if exists(select 1 from audit_log where id>batch and (
      (table_name='policies' and row_id=rid::text) or
      (table_name='sources' and row_id in (select jsonb_array_elements_text(item->'sources'))) or
      (table_name in ('sources','policy_topics') and rid::text in (new_data->>'policy_id',old_data->>'policy_id'))))
      or tracker_private.desk_linked('policies',rid,true)
      or exists(select 1 from sources where policy_id=rid and tracker_private.desk_linked('sources',id,false))
    then kept:=kept||rid; continue; end if;
    delete from policies where id=rid;
    removed:=removed||rid;
  end loop;
  insert into audit_log(table_name,action,row_id,changed_by,new_data)
    values('document_import','UNDO',batch::text,auth.uid(),jsonb_build_object('removed',removed,'kept',kept));
  return format('Removed %s. Preserved %s.',cardinality(removed),cardinality(kept));
end $$;

create function tracker_private.desk_catalog(digest text) returns jsonb
language sql stable set search_path=pg_catalog,public,pg_temp as $$
  select jsonb_build_object(
    'prior',exists(select 1 from audit_log b where table_name='document_import' and action='IMPORT' and row_id=digest
      and exists(select 1 from jsonb_array_elements(b.new_data->'imported') x join policies p on p.id=(x->>'id')::bigint)),
    'jurisdictions',(select jsonb_agg(jsonb_build_object('id',id::text,'name',name,'code',code) order by id) from jurisdictions),
    'authorities',(select jsonb_agg(jsonb_build_object('id',id::text,'name',name,'short_name',short_name,'jurisdiction_id',jurisdiction_id::text) order by id) from authorities),
    'topics',(select jsonb_agg(jsonb_build_object('id',id::text,'name',name,'slug',slug) order by id) from topics),
    'types',enum_range(null::instrument_type),'statuses',enum_range(null::policy_status),
    'policies',(select jsonb_agg(jsonb_build_object('jurisdiction_id',p.jurisdiction_id::text,'title',p.title,
      'announced_on',p.announced_on,'published_on',s.published_on,'official_url',p.official_url) order by p.id,s.id)
      from policies p left join sources s on s.policy_id=p.id),
    'sources',(select jsonb_agg(jsonb_build_object('url',url,'archive_url',archive_url) order by id) from sources))
$$;

create function tracker_private.desk_import(payload jsonb) returns integer
language plpgsql set search_path=pg_catalog,public,pg_temp as $$
declare x jsonb; r jsonb; pid bigint; sid bigint; src text; ids bigint[]; result jsonb:='[]';
  digest text:=payload->>'digest'; catalog jsonb;
begin
  catalog:=tracker_private.desk_catalog(digest);
  if digest is null or digest !~ '^[a-f0-9]{64}$' or (catalog->>'prior')::boolean
    or payload->>'snapshot' is distinct from md5(catalog::text)
    or coalesce(length(payload->>'filename'),0) not between 1 and 200
    or coalesce(jsonb_array_length(payload->'rows'),0) not between 1 and 500
    or octet_length(payload::text)>16000000 then raise exception 'Invalid or stale batch'; end if;
  for x in select value from jsonb_array_elements(payload->'rows') loop
    r:=x->'r';
    if jsonb_typeof(x) is distinct from 'object' or x->'errors' is distinct from '[]'::jsonb
      or nullif(trim(x->>'title'),'') is null or r->>'source_url' is null
      or (x->>'authority' is not null and not exists(select 1 from authorities where id=(x->>'authority')::bigint
        and jurisdiction_id=(x->>'jurisdiction')::bigint))
      or exists(select 1 from policies p left join sources s on s.policy_id=p.id
        where p.jurisdiction_id=(x->>'jurisdiction')::bigint and lower(trim(p.title))=lower(trim(x->>'title'))
        and coalesce(s.published_on,p.announced_on) is not distinct from nullif(r->>'publication_date','')::date)
      then raise exception 'Invalid or duplicate document'; end if;
    insert into policies(slug,title,jurisdiction_id,lead_authority_id,instrument_type,status,summary,key_provisions,effective_on,official_url,created_by,is_published)
      values(gen_random_uuid()::text,x->>'title',(x->>'jurisdiction')::bigint,(x->>'authority')::bigint,
        (x->>'type')::instrument_type,(x->>'status')::policy_status,nullif(r->>'summary_2_to_3_sentences',''),
        nullif(r->>'key_requirements_or_findings',''),nullif(r->>'effective_date','')::date,r->>'source_url',auth.uid(),false)
      returning id into pid;
    insert into policy_topics(policy_id,topic_id) select pid,value::bigint from jsonb_array_elements_text(x->'tags');
    ids:='{}';
    for src in select distinct value from unnest(array[r->>'source_url',nullif(r->>'document_url','')]) value where value is not null loop
      if src !~* '^https?://[^/@[:space:]]+(/[^[:space:]]*)?$'
        or exists(select 1 from sources where src in (url,archive_url))
        or exists(select 1 from policies where official_url=src and id<>pid)
        then raise exception 'Invalid or duplicate URL'; end if;
      insert into sources(policy_id,url,title,language,published_on,accessed_on)
        values(pid,src,x->>'title',coalesce(nullif(r->>'language',''),'und'),nullif(r->>'publication_date','')::date,
          nullif(r->>'accessed_date','')::date) returning id into sid;
      ids:=ids||sid;
    end loop;
    result:=result||jsonb_build_object('id',pid::text,'sources',ids,'title',x->>'title','raw',x->'raw',
      'line',jsonb_array_length(result)+2,'warnings',x->'warnings');
  end loop;
  insert into audit_log(table_name,action,row_id,changed_by,new_data) values('document_import','IMPORT',digest,auth.uid(),
    jsonb_build_object('filename',payload->>'filename','digest',digest,'count',jsonb_array_length(result),'imported',result));
  return jsonb_array_length(result);
end $$;

-- Only this entry point is reachable through the Data API. Never accept an actor
-- or SQL fragment. The authenticator is PostgREST's trusted JWT-verifying login.
create function public.editor_desk(op text, payload jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
declare
  claims jsonb:=current_setting('request.jwt.claims',true)::jsonb;
  actor uuid:=auth.uid(); membership app_role; admin boolean;
  t text:=payload->>'table'; rid bigint; cols text; pk text; state text;
  data jsonb:=payload->'data'; k text; v text; names text; vals text; assigns text;
  live boolean; rev text; output jsonb; opts jsonb; catalog jsonb;
begin
  if session_user <> 'authenticator' or current_setting('role') <> 'authenticated'
    or claims->>'role' is distinct from 'authenticated' or actor is null
    or claims->>'sub' is distinct from actor::text
    or nullif(current_setting('request.jwt.claim.sub',true),'') is not null
    or coalesce((claims->>'is_anonymous')::boolean,false)
    or coalesce((claims->>'exp')::numeric,0)<=extract(epoch from clock_timestamp())
  then raise insufficient_privilege; end if;
  select role into membership from public.user_roles where user_id=actor for share;
  if membership is null or membership not in ('admin','editor') then raise insufficient_privilege; end if;
  -- A password session can learn only its own enrollment eligibility.
  if op='member' then return 'true'::jsonb; end if;
  if claims->>'aal' is distinct from 'aal2'
    or not coalesce(claims->'amr' @> '[{"method":"totp"}]'::jsonb,false)
    then raise insufficient_privilege; end if;
  admin:=membership='admin';
  if op='access' then return jsonb_build_object('admin',admin); end if;
  if op='invite' then
    if not admin then raise insufficient_privilege; end if;
    insert into user_roles(user_id,role) select id,'editor' from auth.users
      where id=(payload->>'invited')::uuid and invited_at is not null and id<>actor;
    if not found then raise exception 'Invalid invitation'; end if;
    return to_jsonb('Invitation sent.'::text);
  end if;
  if op='catalog' then
    catalog:=tracker_private.desk_catalog(payload->>'digest');
    return catalog||jsonb_build_object('snapshot',md5(catalog::text));
  end if;
  if op='dashboard' then
    return jsonb_build_object('admin',admin,'queue',coalesce((select jsonb_agg(q) from (
      select 'policies' as kind,id,title from policies where not is_published
      union all select 'developments',id,title from developments where review_status!='published'
      union all select 'jurisdiction_profiles',jp.jurisdiction_id,coalesce(jp.headline,j.name)
        from jurisdiction_profiles jp join jurisdictions j on jp.jurisdiction_id=j.id where not jp.is_published
      union all select 'jurisdictions',id,name from jurisdictions where not is_published
      union all select 'topics',id,name from topics where not is_published
      union all select 'authorities',id,name from authorities where not is_published order by id desc limit 50
    ) q),'[]'),'batches',coalesce((select jsonb_agg(b) from (
      select id::text,changed_at,changed_by,row_id,new_data->>'filename' as filename,new_data->>'count' as count
      from audit_log where table_name='document_import' and action='IMPORT' order by audit_log.id desc limit 50
    ) b),'[]'),'history',(select new_data->'imported' from audit_log where table_name='document_import'
      and action='IMPORT' and id=(payload->>'batch')::bigint),
    'audit',case when admin then coalesce((select jsonb_agg(a) from
      (select changed_at,changed_by,table_name,row_id,action from audit_log order by id desc limit 100) a),'[]') else '[]'::jsonb end);
  end if;
  if op is distinct from 'list' then perform pg_advisory_xact_lock(612008); end if;
  if op='import' then return to_jsonb(tracker_private.desk_import(payload)); end if;
  rid:=nullif(payload->>'id','')::bigint;
  if op='undo' then return to_jsonb(tracker_private.desk_undo(rid)); end if;
  -- Literal allowlist shared by list, insert and update. Never project private payloads.
  cols:=case t
    when 'policies' then 'slug,title,short_title,jurisdiction_id,lead_authority_id,instrument_type,status,summary,key_provisions,announced_on,consultation_closes_on,adopted_on,effective_on,next_milestone,next_milestone_on,official_url,superseded_by_id'
    when 'developments' then 'policy_id,jurisdiction_id,authority_id,type,title,summary,why_it_matters,occurred_on,significance,new_status'
    when 'sources' then 'policy_id,development_id,jurisdiction_id,url,title,publisher,document_type,language,published_on,accessed_on,archive_url,is_primary'
    when 'jurisdictions' then 'code,name,kind,region,subregion,parent_id,lng,lat,show_marker'
    when 'jurisdiction_profiles' then 'jurisdiction_id,stance,headline,overview,approach,lead_policy_id,last_reviewed_on'
    when 'topics' then 'slug,name,parent_id,description,tier,sort_order'
    when 'authorities' then 'jurisdiction_id,name,short_name,kind,website'
    else null end;
  if cols is null then raise exception 'Unknown section'; end if;
  pk:=case when t='jurisdiction_profiles' then 'jurisdiction_id' else 'id' end;
  state:=case t when 'developments' then 'review_status=''published''' when 'sources' then 'false' else 'is_published' end;
  if op='list' then
    select jsonb_object_agg(name,choices) into opts from
      (select a.attname as name,jsonb_agg(e.enumlabel order by e.enumsortorder) choices
       from pg_attribute a join pg_enum e on e.enumtypid=a.atttypid
       where a.attrelid=t::regclass and a.attname=any(string_to_array(cols,',')) group by a.attname) enum_values;
    execute format('select jsonb_agg(r) from (select xmin::text as revision,%1$I::text as record_id,%2$s as live,%3$s
      from public.%4$I where ($1 is null or %1$I=$1) order by %1$I desc limit 51 offset $2) r',pk,state,cols,t)
      into output using rid,least(5000000,greatest(0,(payload->>'offset')::int));
    return jsonb_build_object('rows',coalesce(output,'[]'),'options',coalesce(opts,'{}'));
  end if;
  if rid is not null then
    execute format('select xmin::text,%s from public.%I where %I=$1 for update',state,t,pk)
      into strict rev,live using rid;
    if rev is distinct from payload->>'revision' or live is distinct from (op='withdraw')
      then raise exception 'Invalid transition'; end if;
    if op='delete' then
      if tracker_private.desk_linked(t::regclass,rid,false) then raise exception 'Linked'; end if;
      execute format('delete from public.%I where %I=$1',t,pk) using rid;
      return to_jsonb('Deleted.'::text);
    end if;
    if op in ('publish','withdraw','review') and t<>'sources' then
      if t='policies' and op='publish' and exists (
        select 1 from policies p where p.id=rid and (
          not exists(select 1 from jurisdictions where id=p.jurisdiction_id and is_published)
          or exists(select 1 from authorities a join jurisdictions j on j.id=a.jurisdiction_id
            where (a.id=p.lead_authority_id or a.id in (select authority_id from policy_authorities where policy_id=p.id))
              and not (a.is_published and j.is_published))
          or exists(select 1 from policy_topics pt join topics tp on tp.id=pt.topic_id where pt.policy_id=p.id and not tp.is_published)))
      then return to_jsonb('Publish the linked jurisdiction, authorities and topics first.'::text); end if;
      if t='developments' then
        update developments set review_status=(case op when 'publish' then 'published' when 'review' then 'in_review' else 'draft' end)::review_status,
          reviewed_by=actor,reviewed_at=now() where id=rid;
      elsif op<>'review' then
        execute format('update public.%I set is_published=$1 where %I=$2',t,pk) using op='publish',rid;
      else raise exception 'Invalid review'; end if;
      return to_jsonb('Review state updated.'::text);
    end if;
  end if;
  if op is distinct from 'save' or jsonb_typeof(data) is distinct from 'object' or data='{}'
    then raise exception 'Invalid operation'; end if;
  for k,v in select key,value from jsonb_each_text(data) loop
    if not k=any(string_to_array(cols,',')) or (rid is not null and k=pk)
       or jsonb_typeof(data->k) in ('object','array') or length(v)>20000 or trim(v)=''
       or (k in ('url','official_url','archive_url','website') and v !~* '^https?://[^/@[:space:]]+(/[^[:space:]]*)?$')
       or (k='slug' and v !~ '^[a-z0-9-]+$')
       or (right(k,3)='_on' and v !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
       or (k='lat' and abs(v::numeric)>90) or (k='lng' and abs(v::numeric)>180)
    then raise exception 'Invalid field'; end if;
    names:=concat_ws(',',names,format('%I',k));
    vals:=concat_ws(',',vals,format('r.%I',k));
    assigns:=concat_ws(',',assigns,format('%1$I=r.%1$I',k));
  end loop;
  if rid is null then
    execute format('insert into public.%1$I (%2$s) select %3$s from jsonb_populate_record(null::public.%1$I,$1) r',t,names,vals) using data;
  else
    execute format('update public.%1$I d set %2$s from jsonb_populate_record(null::public.%1$I,$1) r where d.%3$I=$2',t,assigns,pk) using data,rid;
  end if;
  return to_jsonb('Saved.'::text);
end $$;

revoke all on function tracker_private.desk_linked(regclass,bigint,boolean),
 tracker_private.desk_undo(bigint), tracker_private.desk_import(jsonb),
 tracker_private.desk_catalog(text), public.editor_desk(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.editor_desk(text,jsonb) to authenticated;
