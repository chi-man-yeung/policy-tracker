-- Disposable fixtures after 0014.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000088');
insert into public.user_roles values ('00000000-0000-0000-0000-000000000088','editor');
set local session authorization authenticator;
set local role authenticated;
set local request.jwt.claims='{"sub":"00000000-0000-0000-0000-000000000088","role":"authenticated","exp":4102444800,"is_anonymous":false,"aal":"aal2","amr":[{"method":"totp"}]}';
do $$ declare c jsonb; batch jsonb; rows_in jsonb; result jsonb; begin
 c:=public.editor_desk('catalog','{}');
 select jsonb_agg(jsonb_build_object('title','[SAMPLE] '||prec,'errors','[]'::jsonb,
    'jurisdiction',c#>>'{jurisdictions,0,id}','tags','[]'::jsonb,'type','report','status','research_only',
    'r',jsonb_build_object('source_url','https://example.invalid/'||prec,'publication_date',period,'publication_date_precision',prec)))
 into rows_in from (values ('day','2024-02-29'),('month','2024-05'),('year','2022'),('unknown','')) d(prec,period);
 batch:=jsonb_build_object('snapshot',c->>'snapshot','digest',repeat('b',64),'filename','sample.csv','rows',rows_in);
 begin
 perform public.editor_desk('import',jsonb_set(batch,'{rows,1,r,publication_date}','"2024-05-01"'));
 raise exception 'bad month accepted';
 exception when raise_exception then if sqlerrm <> 'Invalid date precision' then raise; end if; end;
 if public.editor_desk('import',batch)<>'4'::jsonb then raise exception 'import count';end if;
 result:=public.editor_desk('list','{"table":"sources","offset":0}')->'rows';
 if not result @> '[{"publication_date_precision":"day","published_on":"2024-02-29"},{"publication_date_precision":"month","published_on":"2024-05"},{"publication_date_precision":"year","published_on":"2022"},{"publication_date_precision":"unknown","published_on":null}]' then raise exception 'precision lost';end if;
end $$;
reset session authorization;
reset role;
rollback;
