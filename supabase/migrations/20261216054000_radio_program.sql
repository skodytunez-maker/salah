-- One simultaneous programme. No listener identities in the public response.
create table salah_radio_private.broadcast (
 slot boolean primary key default true check(slot),
 id uuid not null default gen_random_uuid(),
 starts timestamptz not null,
 ends timestamptz not null,
 programme jsonb not null,
 check(ends>starts and ends<=starts+interval '24 hours')
);
create table salah_radio_private.followers (
 device_id uuid primary key references salah_push_private.devices(id) on delete cascade
);
revoke all on salah_radio_private.broadcast,salah_radio_private.followers from public,anon,authenticated;

create function salah_radio_private.programme(cmd text, expected uuid, plan jsonb)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,salah_radio_private as $$
declare
 stamp timestamptz := statement_timestamp();
 current_show broadcast%rowtype;
 result jsonb;
begin
 if cmd='start' then
  if (plan->>'hours')::int not in (3,6,12,24) then raise exception 'duration'; end if;
  insert into broadcast(starts,ends,programme)
   values(stamp,stamp+make_interval(hours=>(plan->>'hours')::int),plan)
   on conflict(slot) do update set id=excluded.id,starts=excluded.starts,ends=excluded.ends,programme=excluded.programme
   where broadcast.ends<=stamp returning * into current_show;
  if not found then return '{"conflict":true}'; end if;
 elsif cmd='duration' then
  -- Keep the start, ID and playlist. Reject expired shows and concurrent edits.
  update broadcast
   set ends=starts+make_interval(hours=>(plan->>'hours')::int),
       programme=jsonb_set(programme,'{hours}',plan->'hours')
   where id=expected and ends>stamp and programme->'hours'=plan->'previousHours'
    and (plan->>'hours')::int in (3,6,12,24)
    and starts+make_interval(hours=>(plan->>'hours')::int)>stamp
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
   'endsAt',floor(extract(epoch from current_show.ends)*1000));
  if cmd<>'headline' then result:=result||current_show.programme; end if;
 end if;
 return jsonb_build_object('now',floor(extract(epoch from stamp)*1000),'live',result);
end $$;
revoke all on function salah_radio_private.programme(text,uuid,jsonb) from public,anon,authenticated;
