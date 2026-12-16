create or replace function salah_radio_private.programme(cmd text, expected uuid, plan jsonb)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,salah_radio_private as $$
declare
 stamp timestamptz := statement_timestamp();
 current_show broadcast%rowtype;
 result jsonb;
begin
 if cmd='start' then
  if (plan->>'hours')::int not in (3,6,12,24) then raise exception 'duration'; end if;
  insert into broadcast(starts,ends,programme)
   values(stamp,case when plan->'continuous'='true'::jsonb then 'infinity'::timestamptz else stamp+make_interval(hours=>(plan->>'hours')::int) end,plan)
   on conflict(slot) do update set id=excluded.id,starts=excluded.starts,ends=excluded.ends,programme=excluded.programme
   where broadcast.ends<=stamp returning * into current_show;
  if not found then return '{"conflict":true}'; end if;
 elsif cmd='duration' then
  -- Keep the start, ID and playlist. Reject expired shows and concurrent edits.
  update broadcast
   set ends=starts+make_interval(hours=>(plan->>'hours')::int),
       programme=jsonb_set(programme,'{hours}',plan->'hours')
   where id=expected and isfinite(ends) and ends>stamp and programme->'hours'=plan->'previousHours'
    and (plan->>'hours')::int in (3,6,12,24)
    and starts+make_interval(hours=>(plan->>'hours')::int)>stamp
   returning * into current_show;
  if not found then return '{"conflict":true}'; end if;
 elsif cmd='shuffle' then
  -- Edge supplies the immutable prefix. Compare both revision and day so
  -- a delayed studio action cannot rewind or replace a newer programme.
  update broadcast set programme=programme||
   jsonb_build_object('revision',coalesce((programme->>'revision')::bigint,0)+1,'mixed',true)||
   case when isfinite(ends) then jsonb_build_object('tracks',plan->'tracks','zone',plan->'zone')
    else jsonb_build_object('cursor',plan->'cursor') end
   where id=expected and ends>stamp and programme->'hours'=plan->'hours'
    and coalesce((programme->>'revision')::bigint,0)=(plan->>'revision')::bigint
    and coalesce((programme#>>'{cursor,sequence}')::bigint,0)=(plan->>'sequence')::bigint
    and (plan->>'before')::bigint>floor(extract(epoch from stamp)*1000)+60000
   returning * into current_show;
  if not found then return '{"conflict":true}'; end if;
 elsif cmd='checkpoint' then
  -- Edge-only cursor advancement. Never replace a stopped/restarted show
  -- or let a delayed reader rewind the current programme.
  update broadcast set programme=jsonb_set(programme,'{cursor}',plan->'cursor')
   where id=expected and ends='infinity'::timestamptz
    and coalesce((programme#>>'{cursor,sequence}')::bigint,0)=(plan->>'previous')::bigint
    and coalesce((programme->>'revision')::bigint,0)=coalesce((plan->>'revision')::bigint,0)
    and (plan#>>'{cursor,sequence}')::bigint>(plan->>'previous')::bigint
    and (plan#>>'{cursor,at}')::bigint<=floor(extract(epoch from stamp)*1000)
    and (plan#>>'{cursor,at}')::bigint>floor(extract(epoch from starts)*1000)
   returning * into current_show;
  if not found then return '{"conflict":true}'; end if;
 elsif cmd='stop' then
  delete from broadcast where id=expected;
  if not found then return '{"conflict":true}'; end if;
 elsif cmd in ('state','headline') then
  select * into current_show from broadcast where ends>stamp;
 else raise exception 'action';
 end if;
 if current_show.id is not null then
  result:=jsonb_build_object('id',current_show.id,'startedAt',floor(extract(epoch from current_show.starts)*1000),
   'endsAt',floor(extract(epoch from (case when isfinite(current_show.ends) then current_show.ends else stamp+interval '24 hours' end))*1000));
  if not isfinite(current_show.ends) then result:=result||'{"continuous":true}'::jsonb; end if;
  if current_show.programme?'revision' then result:=result||jsonb_build_object('revision',current_show.programme->'revision'); end if;
  if cmd<>'headline' then result:=result||current_show.programme; end if;
 end if;
 return jsonb_build_object('now',floor(extract(epoch from stamp)*1000),'live',result);
end $$;
revoke all on function salah_radio_private.programme(text,uuid,jsonb) from public,anon,authenticated;
