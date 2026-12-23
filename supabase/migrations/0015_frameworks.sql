-- Proposal only. Apply in one transaction. No schedule, credentials or content.
create table tracker_private.framework_reviews (
 id bigint generated always as identity primary key,
 code text not null references public.jurisdictions(code),
 previous_id bigint references tracker_private.framework_reviews(id),
 origin text not null check (origin in ('baseline','monitor','editor')),
 proposal jsonb not null,
 warning text not null default '',
 state text not null default 'unverified' check (state in ('unverified','verified','published','archived','rejected')),
 verified_on date,
 revision integer not null default 1,
 created_at timestamptz not null default now(),
 check (state not in ('verified','published') or verified_on is not null),
 check (jsonb_typeof(proposal)='object' and
   proposal ?& array['summary','instruments','effective','development','regulator','sources','status'] and
   proposal - array['summary','instruments','effective','development','regulator','sources','status']='{}'
   and (proposal->>'status') is not null and proposal->>'status' in ('active','adopted','developing','none','restrictive'))
);
create unique index framework_live on tracker_private.framework_reviews(code) where state='published';
create unique index framework_pending on tracker_private.framework_reviews(code) where state in ('unverified','verified');
create unique index framework_seed on tracker_private.framework_reviews(code) where origin='baseline';
create index framework_parent on tracker_private.framework_reviews(previous_id);
create trigger framework_audit after insert or update or delete on tracker_private.framework_reviews
 for each row execute function public.log_change();

-- Optional queue capability. Empty until separately provisioned with a SHA-256 digest.
create table tracker_private.framework_monitor (
 singleton boolean primary key default true check(singleton),
 digest bytea not null check(octet_length(digest)=32),
 last_run date
);
alter table tracker_private.framework_reviews enable row level security;
alter table tracker_private.framework_monitor enable row level security;
revoke all on tracker_private.framework_reviews,tracker_private.framework_monitor from public,anon,authenticated,service_role;
revoke all on sequence tracker_private.framework_reviews_id_seq from public,anon,authenticated,service_role;

create function tracker_private.check_framework(p jsonb) returns jsonb
 language plpgsql set search_path=pg_catalog as $$
declare k text;
begin
 if p is null or jsonb_typeof(p->'sources') is distinct from 'array'
   or jsonb_array_length(p->'sources') not between 1 and 8 or exists (
     select 1 from jsonb_array_elements_text(p->'sources') s(url)
     where url is null or length(url)>2048 or url !~ '^https://[a-zA-Z0-9.-]+[.][a-zA-Z]+/[^[:space:]]*$'
   ) then raise exception 'Invalid evidence'; end if;
 foreach k in array array['summary','regulator','instruments','effective','development'] loop
   if jsonb_typeof(p->k) is distinct from 'string' or p->>k !~ '[^[:space:]]' or length(p->>k)>3000
     then raise exception 'Invalid assessment'; end if;
 end loop;
 return p;
end $$;
revoke all on function tracker_private.check_framework(jsonb) from public,anon,authenticated,service_role;

create function public.framework_map() returns jsonb
 language sql stable security definer set search_path=pg_catalog as $$
 select coalesce(jsonb_agg(r.proposal || jsonb_build_object('code',r.code,'id',r.id,'verified_on',r.verified_on) order by r.code),'[]')
 from tracker_private.framework_reviews r join public.jurisdictions j on j.code=r.code
 where r.state='published' and r.verified_on is not null and j.is_published
 and (j.parent_id is null or exists(select 1 from public.jurisdictions p where p.id=j.parent_id and p.is_published))
$$;
revoke all on function public.framework_map() from public,anon,authenticated,service_role;
grant execute on function public.framework_map() to anon;

create function public.framework_review(op text,payload jsonb) returns jsonb
 language plpgsql security definer set search_path=pg_catalog as $$
declare r tracker_private.framework_reviews; live_id bigint;
begin
 if (public.editor_desk('access','{}')->>'admin') is distinct from 'true' then raise insufficient_privilege; end if;
 if op='list' then
   return (select coalesce(jsonb_agg(jsonb_build_object(
     'id',a.id,'code',a.code,'name',j.name,'ready',j.is_published,'revision',a.revision,
     'proposal',a.proposal,'previous',b.proposal,'warning',a.warning,'origin',a.origin,'state',a.state
   ) order by a.state,a.code),'[]') from tracker_private.framework_reviews a
   join public.jurisdictions j on j.code=a.code left join tracker_private.framework_reviews b on b.id=a.previous_id
   where a.state in ('unverified','verified') or (a.state='published' and not exists (
    select 1 from tracker_private.framework_reviews d where d.code=a.code and d.state in ('unverified','verified'))));
 end if;
 select a.id,a.code,a.previous_id,a.origin,a.proposal,a.warning,a.state,a.verified_on,a.revision,a.created_at into strict r from tracker_private.framework_reviews a where a.id=(payload->>'id')::bigint
  and a.revision=(payload->>'revision')::integer for update;
 if r.state='published' and op='revise' then
   insert into tracker_private.framework_reviews(code,origin,previous_id,proposal)
   values(r.code,'editor',r.id,r.proposal);
 elsif r.state in ('unverified','verified') and op='reject' then
   update tracker_private.framework_reviews set state='rejected',revision=revision+1 where id=r.id;
 elsif r.state in ('unverified','verified') and op='verify' and payload->>'checked'='yes' then
   update tracker_private.framework_reviews set proposal=tracker_private.check_framework(payload->'proposal'),
    state='verified',verified_on=current_date,revision=revision+1 where id=r.id;
 elsif r.state='verified' and op='publish' then
   perform 1 from public.jurisdictions j where j.code=r.code and j.is_published
     and (j.parent_id is null or exists(select 1 from public.jurisdictions p where p.id=j.parent_id and p.is_published)) for share;
   if not found then raise exception 'Publish jurisdiction first'; end if;
   select id into live_id from tracker_private.framework_reviews where code=r.code and state='published' for update;
   if live_id is distinct from r.previous_id then raise exception 'Stale review'; end if;
   update tracker_private.framework_reviews set state='archived',revision=revision+1 where id=live_id;
   update tracker_private.framework_reviews set state='published',revision=revision+1 where id=r.id;
 else raise exception 'Invalid review transition';
 end if;
 return 'true';
end $$;
revoke all on function public.framework_review(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.framework_review(text,jsonb) to authenticated;

-- Only an authenticated capability holder can claim a weekly run or enqueue
-- an unverified proposal against a specific published revision. Never a publisher.
create function public.framework_suggest(secret text,base_id bigint,candidate jsonb) returns boolean
 language plpgsql security definer set search_path=pg_catalog as $$
begin
 if length(secret)<32 or not exists(select 1 from tracker_private.framework_monitor m
    where m.digest=sha256(convert_to(secret,'UTF8'))) then raise insufficient_privilege; end if;
 if base_id is null and candidate is null then
   update tracker_private.framework_monitor set last_run=current_date
    where last_run is null or last_run < date_trunc('week',current_date)::date;
   return found;
 end if;
 insert into tracker_private.framework_reviews(code,previous_id,origin,proposal,warning)
 select r.code,r.id,'monitor',tracker_private.check_framework(candidate),'Automated suggestion. Check each claim against primary sources.'
 from tracker_private.framework_reviews r where r.id=base_id and r.state='published'
 on conflict do nothing;
 return found;
end $$;
revoke all on function public.framework_suggest(text,bigint,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.framework_suggest(text,bigint,jsonb) to anon;
