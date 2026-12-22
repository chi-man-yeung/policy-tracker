-- Local proposal only. Preserve 0007 owners, ACLs and identity gates. Requires 0013.
create or replace function tracker_private.desk_catalog(digest pg_catalog.text) returns pg_catalog.jsonb
language sql stable set search_path=pg_catalog as $$
  select jsonb_build_object(
    'precision_enabled',true,
    'prior',exists(select 1 from public.audit_log b where table_name='document_import' and action='IMPORT' and row_id=digest
      and exists(select 1 from jsonb_array_elements(b.new_data->'imported') x join public.policies p on p.id=(x->>'id')::pg_catalog.int8)),
    'jurisdictions',(select jsonb_agg(jsonb_build_object('id',id::pg_catalog.text,'name',name,'code',code) order by id) from public.jurisdictions),
    'authorities',(select jsonb_agg(jsonb_build_object('id',id::pg_catalog.text,'name',name,'short_name',short_name,'jurisdiction_id',jurisdiction_id::pg_catalog.text) order by id) from public.authorities),
    'topics',(select jsonb_agg(jsonb_build_object('id',id::pg_catalog.text,'name',name,'slug',slug) order by id) from public.topics),
    'types',enum_range(null::public.instrument_type),'statuses',enum_range(null::public.policy_status),
    'policies',(select jsonb_agg(jsonb_build_object('jurisdiction_id',p.jurisdiction_id::pg_catalog.text,'title',p.title,
      'announced_on',p.announced_on,'published_on',case s.publication_date_precision
        when 'month' then to_char(s.published_on,'YYYY-MM')
        when 'year' then to_char(s.published_on,'YYYY')
        else s.published_on::text end,'official_url',p.official_url) order by p.id,s.id)
      from public.policies p left join public.sources s on s.policy_id=p.id),
    'sources',(select jsonb_agg(jsonb_build_object('url',url,'archive_url',archive_url) order by id) from public.sources))
$$;

create or replace function tracker_private.desk_import(payload pg_catalog.jsonb) returns pg_catalog.int4
language plpgsql set search_path=pg_catalog as $$
declare x pg_catalog.jsonb; r pg_catalog.jsonb; pid pg_catalog.int8; sid pg_catalog.int8; src pg_catalog.text; ids pg_catalog.int8[]; result pg_catalog.jsonb:='[]';
  digest pg_catalog.text:=payload->>'digest'; catalog pg_catalog.jsonb;
  precision_key text; period_value text; publication date;
begin
  catalog:=tracker_private.desk_catalog(digest);
  if digest is null or digest !~ '^[a-f0-9]{64}$' or (catalog->>'prior')::pg_catalog.bool
    or payload->>'snapshot' is distinct from md5(catalog::pg_catalog.text)
    or coalesce(length(payload->>'filename'),0) not between 1 and 200
    or coalesce(jsonb_array_length(payload->'rows'),0) not between 1 and 500
    or octet_length(payload::pg_catalog.text)>16000000 then raise exception 'Invalid or stale batch'; end if;
  for x in select value from jsonb_array_elements(payload->'rows') loop
    r:=x->'r';
    period_value:=nullif(r->>'publication_date','');
    precision_key:=coalesce(r->>'publication_date_precision',case when period_value is null then 'unknown' else 'day' end);
    if (case precision_key
        when 'unknown' then period_value is null
        when 'year' then period_value ~ '^[0-9]{4}$'
        when 'month' then period_value ~ '^[0-9]{4}-[0-9]{2}$'
        when 'day' then period_value ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        else false end) is not true then raise exception 'Invalid date precision'; end if;
    publication:=(period_value||case precision_key when 'year' then '-01-01' when 'month' then '-01' else '' end)::date;
    if jsonb_typeof(x) is distinct from 'object' or x->'errors' is distinct from '[]'::pg_catalog.jsonb
      or nullif(trim(x->>'title'),'') is null or r->>'source_url' is null
      or (x->>'authority' is not null and not exists(select 1 from public.authorities where id=(x->>'authority')::pg_catalog.int8
        and jurisdiction_id=(x->>'jurisdiction')::pg_catalog.int8))
      or exists(select 1 from public.policies p left join public.sources s on s.policy_id=p.id
        where p.jurisdiction_id=(x->>'jurisdiction')::pg_catalog.int8 and lower(trim(p.title))=lower(trim(x->>'title'))
        and coalesce(s.published_on,p.announced_on) is not distinct from publication
        and (s.published_on is null or s.publication_date_precision=precision_key))
      then raise exception 'Invalid or duplicate document'; end if;
    insert into public.policies(slug,title,jurisdiction_id,lead_authority_id,instrument_type,status,summary,key_provisions,effective_on,official_url,created_by,is_published)
      values(gen_random_uuid()::pg_catalog.text,x->>'title',(x->>'jurisdiction')::pg_catalog.int8,(x->>'authority')::pg_catalog.int8,
        (x->>'type')::public.instrument_type,(x->>'status')::public.policy_status,nullif(r->>'summary_2_to_3_sentences',''),
        nullif(r->>'key_requirements_or_findings',''),nullif(r->>'effective_date','')::pg_catalog.date,r->>'source_url',auth.uid(),false)
      returning id into pid;
    insert into public.policy_topics(policy_id,topic_id) select pid,value::pg_catalog.int8 from jsonb_array_elements_text(x->'tags');
    ids:='{}';
    for src in select distinct value from unnest(array[r->>'source_url',nullif(r->>'document_url','')]) value where value is not null loop
      if src !~* '^https?://[^/@[:space:]]+(/[^[:space:]]*)?$'
        or exists(select 1 from public.sources where src in (url,archive_url))
        or exists(select 1 from public.policies where official_url=src and id<>pid)
        then raise exception 'Invalid or duplicate URL'; end if;
      insert into public.sources(policy_id,url,title,language,published_on,publication_date_precision,accessed_on)
        values(pid,src,x->>'title',coalesce(nullif(r->>'language',''),'und'),publication,precision_key,
          nullif(r->>'accessed_date','')::pg_catalog.date) returning id into sid;
      ids:=ids||sid;
    end loop;
    result:=result||jsonb_build_object('id',pid::pg_catalog.text,'sources',ids,'title',x->>'title','raw',x->'raw',
      'line',jsonb_array_length(result)+2,'warnings',x->'warnings');
  end loop;
  insert into public.audit_log(table_name,action,row_id,changed_by,new_data) values('document_import','IMPORT',digest,auth.uid(),
    jsonb_build_object('filename',payload->>'filename','digest',digest,'count',jsonb_array_length(result),'imported',result));
  return jsonb_array_length(result);
end $$;

-- Only this entry point is reachable through the Data API. Never accept an actor
-- or SQL fragment. The authenticator is PostgREST's trusted JWT-verifying login.
create or replace function public.editor_desk(op pg_catalog.text, payload pg_catalog.jsonb) returns pg_catalog.jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare
  claims pg_catalog.jsonb:=current_setting('request.jwt.claims',true)::pg_catalog.jsonb;
  actor pg_catalog.uuid:=auth.uid(); membership public.app_role; admin pg_catalog.bool;
  t pg_catalog.text:=payload->>'table'; rid pg_catalog.int8; cols pg_catalog.text; pk pg_catalog.text; state pg_catalog.text;
  data pg_catalog.jsonb:=payload->'data'; k pg_catalog.text; v pg_catalog.text; names pg_catalog.text; vals pg_catalog.text; assigns pg_catalog.text;
  live pg_catalog.bool; rev pg_catalog.text; output pg_catalog.jsonb; opts pg_catalog.jsonb; catalog pg_catalog.jsonb;
begin
  if session_user <> 'authenticator' or current_setting('role') <> 'authenticated'
    or claims->>'role' is distinct from 'authenticated' or actor is null
    or claims->>'sub' is distinct from actor::pg_catalog.text
    or nullif(current_setting('request.jwt.claim.sub',true),'') is not null
    or coalesce((claims->>'is_anonymous')::pg_catalog.bool,false)
    or coalesce((claims->>'exp')::pg_catalog.numeric,0)<=extract(epoch from clock_timestamp())
  then raise insufficient_privilege; end if;
  select role into membership from public.user_roles where user_id=actor for share;
  if membership is null or membership not in ('admin','editor') then raise insufficient_privilege; end if;
  -- A password session can learn only its own enrollment eligibility.
  if op='member' then return 'true'::pg_catalog.jsonb; end if;
  if claims->>'aal' is distinct from 'aal2'
    or not coalesce(claims->'amr' @> '[{"method":"totp"}]'::pg_catalog.jsonb,false)
    then raise insufficient_privilege; end if;
  admin:=membership='admin';
  if op='access' then return jsonb_build_object('admin',admin); end if;
  if op='invite' then
    if not admin then raise insufficient_privilege; end if;
    insert into public.user_roles(user_id,role) select id,'editor' from auth.users
      where id=(payload->>'invited')::pg_catalog.uuid and invited_at is not null and id<>actor;
    if not found then raise exception 'Invalid invitation'; end if;
    return to_jsonb('Invitation sent.'::pg_catalog.text);
  end if;
  if op='catalog' then
    catalog:=tracker_private.desk_catalog(payload->>'digest');
    return catalog||jsonb_build_object('snapshot',md5(catalog::pg_catalog.text));
  end if;
  if op='dashboard' then
    return jsonb_build_object('admin',admin,'queue',coalesce((select jsonb_agg(q) from (
      select 'policies' as kind,id,title from public.policies where not is_published
      union all select 'developments',id,title from public.developments where review_status!='published'
      union all select 'jurisdiction_profiles',jp.jurisdiction_id,coalesce(jp.headline,j.name)
        from public.jurisdiction_profiles jp join public.jurisdictions j on jp.jurisdiction_id=j.id where not jp.is_published
      union all select 'jurisdictions',id,name from public.jurisdictions where not is_published
      union all select 'topics',id,name from public.topics where not is_published
      union all select 'authorities',id,name from public.authorities where not is_published order by id desc limit 50
    ) q),'[]'),'batches',coalesce((select jsonb_agg(b) from (
      select id::pg_catalog.text,changed_at,changed_by,row_id,new_data->>'filename' as filename,new_data->>'count' as count
      from public.audit_log where table_name='document_import' and action='IMPORT' order by audit_log.id desc limit 50
    ) b),'[]'),'history',(select new_data->'imported' from public.audit_log where table_name='document_import'
      and action='IMPORT' and id=(payload->>'batch')::pg_catalog.int8),
    'audit',case when admin then coalesce((select jsonb_agg(a) from
      (select changed_at,changed_by,table_name,row_id,action from public.audit_log order by id desc limit 100) a),'[]') else '[]'::pg_catalog.jsonb end);
  end if;
  if op is distinct from 'list' then perform pg_advisory_xact_lock(612008); end if;
  if op='import' then return to_jsonb(tracker_private.desk_import(payload)); end if;
  rid:=nullif(payload->>'id','')::pg_catalog.int8;
  if op='undo' then return to_jsonb(tracker_private.desk_undo(rid)); end if;
  -- Literal allowlist shared by list, insert and update. Never project private payloads.
  cols:=case t
    when 'policies' then 'slug,title,short_title,jurisdiction_id,lead_authority_id,instrument_type,status,summary,key_provisions,announced_on,consultation_closes_on,adopted_on,effective_on,next_milestone,next_milestone_on,official_url,superseded_by_id'
    when 'developments' then 'policy_id,jurisdiction_id,authority_id,type,title,summary,why_it_matters,occurred_on,significance,new_status'
    when 'sources' then 'policy_id,development_id,jurisdiction_id,url,title,publisher,document_type,language,published_on,publication_date_precision,accessed_on,archive_url,is_primary'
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
       from pg_catalog.pg_attribute a join pg_catalog.pg_enum e on e.enumtypid=a.atttypid
       where a.attrelid=('public.'||t)::pg_catalog.regclass and a.attname=any(string_to_array(cols,',')) group by a.attname) enum_values;
    execute format('select jsonb_agg(r) from (select xmin::pg_catalog.text as revision,%1$I::pg_catalog.text as record_id,%2$s as live,%3$s
      from public.%4$I where ($1 is null or %1$I=$1) order by %1$I desc limit 51 offset $2) r',pk,state,cols,t)
      into output using rid,least(5000000,greatest(0,(payload->>'offset')::pg_catalog.int4));
    if t='sources' then
      opts:=coalesce(opts,'{}')||jsonb_build_object('publication_date_precision',array['day','month','year','unknown']);
      select jsonb_agg(case row_item->>'publication_date_precision'
        when 'month' then jsonb_set(row_item,'{published_on}',to_jsonb(left(row_item->>'published_on',7)))
        when 'year' then jsonb_set(row_item,'{published_on}',to_jsonb(left(row_item->>'published_on',4)))
        else row_item end order by ord) into output
        from jsonb_array_elements(output) with ordinality item(row_item,ord);
    end if;
    return jsonb_build_object('rows',coalesce(output,'[]'),'options',coalesce(opts,'{}'));
  end if;
  if rid is not null then
    execute format('select xmin::pg_catalog.text,%s from public.%I where %I=$1 for update',state,t,pk)
      into strict rev,live using rid;
    -- Published rows accept only withdrawal, always against the current revision.
    if rev is distinct from payload->>'revision' or live is distinct from (op='withdraw')
      then raise exception 'Invalid transition'; end if;
    if op='delete' then
      if tracker_private.desk_linked(('public.'||t)::pg_catalog.regclass,rid,false) then raise exception 'Linked'; end if;
      execute format('delete from public.%I where %I=$1',t,pk) using rid;
      return to_jsonb('Deleted.'::pg_catalog.text);
    end if;
    if op in ('publish','withdraw','review') and t<>'sources' then
      if t='policies' and op='publish' and exists (
        select 1 from public.policies p where p.id=rid and (
          not exists(select 1 from public.jurisdictions where id=p.jurisdiction_id and is_published)
          or exists(select 1 from public.authorities a join public.jurisdictions j on j.id=a.jurisdiction_id
            where (a.id=p.lead_authority_id or a.id in (select authority_id from public.policy_authorities where policy_id=p.id))
              and not (a.is_published and j.is_published))
          or exists(select 1 from public.policy_topics pt join public.topics tp on tp.id=pt.topic_id where pt.policy_id=p.id and not tp.is_published)))
      then return to_jsonb('Publish the linked jurisdiction, authorities and topics first.'::pg_catalog.text); end if;
      if t='developments' then
        update public.developments set review_status=(case op when 'publish' then 'published' when 'review' then 'in_review' else 'draft' end)::public.review_status,
          reviewed_by=actor,reviewed_at=now() where id=rid;
      elsif op<>'review' then
        execute format('update public.%I set is_published=$1 where %I=$2',t,pk) using op='publish',rid;
      else raise exception 'Invalid review'; end if;
      return to_jsonb('Review state updated.'::pg_catalog.text);
    end if;
  end if;
  if op is distinct from 'save' or jsonb_typeof(data) is distinct from 'object' or data='{}'
    then raise exception 'Invalid operation'; end if;
  for k,v in select key,value from jsonb_each_text(data) loop
    -- Normalize before type-specific checks and jsonb_populate_record casts.
    -- NOT NULL constraints reject cleared required fields on insert and update.
    if v='' then
      data:=jsonb_set(data,array[k],'null'::pg_catalog.jsonb);
      v:=null;
    end if;
    if not k=any(string_to_array(cols,',')) or (rid is not null and k=pk)
       or jsonb_typeof(data->k) in ('object','array') or length(v)>20000 or trim(v)=''
       or (k in ('url','official_url','archive_url','website') and v !~* '^https?://[^/@[:space:]]+(/[^[:space:]]*)?$')
       or (k='slug' and v !~ '^[a-z0-9-]+$')
       or (right(k,3)='_on' and v !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
       or (k='lat' and abs(v::pg_catalog.numeric)>90) or (k='lng' and abs(v::pg_catalog.numeric)>180)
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
  return to_jsonb('Saved.'::pg_catalog.text);
end $$;
