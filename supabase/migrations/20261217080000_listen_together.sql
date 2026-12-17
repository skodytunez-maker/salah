-- Shared listening is private. No writes to rankings, reciter history or public profiles.
create schema salah_together_private;
revoke all on schema salah_together_private from public, anon, authenticated;
grant usage on schema salah_together_private to authenticated;

create table salah_together_private.rooms (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users on delete cascade,
 controller uuid not null,
 source text not null check(source in ('quran','radio')),
 alias text not null,
 allow_save boolean not null,
 created timestamptz not null default now(),
 beat timestamptz not null default now(),
 progress timestamptz not null default now(),
 measured bigint not null default 0,
 paused boolean not null default false,
 stopped boolean not null default false
);
create index together_owner on salah_together_private.rooms(owner_id);
create index together_expiry on salah_together_private.rooms(created);
create table salah_together_private.members (
 person uuid primary key references auth.users on delete cascade,
 room uuid not null references salah_together_private.rooms on delete cascade,
 since timestamptz not null default now(),
 zone text not null
);
create index together_room on salah_together_private.members(room);
-- Keep only the not-yet-reported end of a guest's interval until the next host checkpoint.
create table salah_together_private.tails (
 room uuid not null references salah_together_private.rooms on delete cascade,
 person uuid not null references auth.users on delete cascade,
 zone text not null, since timestamptz not null, until_at timestamptz not null
);
create index together_tail_room on salah_together_private.tails(room);
create index together_tail_person on salah_together_private.tails(person);
alter table salah_together_private.tails enable row level security;
create table salah_together_private.contacts (
 id uuid primary key default gen_random_uuid(),
 a uuid not null references auth.users on delete cascade,
 b uuid not null references auth.users on delete cascade,
 name_a text not null, name_b text not null,
 check(a<b), unique(a,b)
);
create index together_contact_b on salah_together_private.contacts(b);
create table salah_together_private.invites (
 recipient uuid primary key references auth.users on delete cascade,
 contact uuid not null references salah_together_private.contacts on delete cascade,
 room uuid not null references salah_together_private.rooms on delete cascade,
 sent timestamptz not null default now(),
 declined boolean not null default false
);
create index together_invite_contact on salah_together_private.invites(contact);
create index together_invite_room on salah_together_private.invites(room);
create table salah_together_private.days (
 person uuid not null references auth.users on delete cascade,
 day date not null, ms bigint not null check(ms>0), primary key(person,day)
);
alter table salah_together_private.rooms enable row level security;
alter table salah_together_private.members enable row level security;
alter table salah_together_private.contacts enable row level security;
alter table salah_together_private.invites enable row level security;
alter table salah_together_private.days enable row level security;
revoke all on all tables in schema salah_together_private from public, anon, authenticated;

create function salah_together_private.run(payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 me uuid := auth.uid();
 op text := payload->>'op';
 target uuid := (payload->>'room')::uuid;
 device uuid := (payload->>'device')::uuid;
 nick text := coalesce(nullif(left(trim(payload->>'nick'),40),''),'Слушатель');
 tz text := coalesce(payload->>'zone','UTC');
 r salah_together_private.rooms%rowtype;
 c salah_together_private.contacts%rowtype;
 t timestamptz := clock_timestamp();
 dest uuid;
 delta bigint;
 reading bigint;
 answer jsonb := '{}';
begin
 if me is null or device is null or not exists(select 1 from auth.users where id=me and email_confirmed_at is not null and is_anonymous is false) then
  raise exception 'sign in required' using errcode='42501';
 end if;
 if op is null or op not in ('status','start','preview','join','pulse','leave','decline','invite','forget') then raise exception 'invalid action'; end if;
 perform pg_advisory_xact_lock(hashtextextended('salah-together-'||me,0));
 select x.* into r from salah_together_private.members m join salah_together_private.rooms x on x.id=m.room
 where m.person=me for update of x;
 t:=clock_timestamp();
 if r.id is not null and (r.stopped or r.beat < t-interval '2 minutes' or r.progress<t-interval '10 minutes' or r.created<t-interval '6 hours') then
  update salah_together_private.rooms set stopped=true where id=r.id;
  delete from salah_together_private.members where room=r.id;
  r:=null;
 end if;

 if op='forget' then
  delete from salah_together_private.contacts where id=(payload->>'contact')::uuid and me in(a,b);
 elsif op='decline' then
  update salah_together_private.invites set declined=true where recipient=me and room=target;
 elsif op='start' and r.id is null then
  delete from salah_together_private.rooms where created<t-interval '1 day';
  insert into salah_together_private.rooms(owner_id,controller,source,alias,allow_save,created,beat,progress)
  values(me,device,payload->>'source',nick,coalesce((payload->>'save')::boolean,false),t,t,t) returning * into r;
  insert into salah_together_private.members values(me,r.id,t,'UTC');
 elsif op in ('preview','join') and r.id is null then
  select * into r from salah_together_private.rooms x where x.id=target and x.owner_id<>me for update;
  t:=clock_timestamp();
  if r.id is null or r.stopped or r.beat<t-interval '2 minutes' or r.progress<t-interval '10 minutes' or r.created<t-interval '6 hours'
     or (r.created<t-interval '10 minutes' and not exists(select 1 from salah_together_private.invites
         where recipient=me and room=r.id and not declined and sent>t-interval '10 minutes')) then
    return jsonb_build_object('error','expired');
  end if;
  if op='preview' then return jsonb_build_object('preview',jsonb_build_object('id',r.id,'nick',r.alias,'source',r.source,'save',r.allow_save)); end if;
  if (select count(*) from salah_together_private.members where room=r.id)>=10 then return jsonb_build_object('error','full'); end if;
  if length(tz)>80 or not exists(select 1 from pg_catalog.pg_timezone_names where name=tz) then tz:='UTC'; end if;
  insert into salah_together_private.members values(me,r.id,t,tz);
  delete from salah_together_private.invites where recipient=me;
  if r.allow_save and (payload->>'save')::boolean then
   insert into salah_together_private.contacts(a,b,name_a,name_b)
   values(least(me,r.owner_id),greatest(me,r.owner_id),case when me<r.owner_id then nick else r.alias end,
          case when me<r.owner_id then r.alias else nick end)
   on conflict(a,b) do update set name_a=excluded.name_a,name_b=excluded.name_b;
  end if;
 elsif op='invite' then
  if r.id is null or r.id is distinct from target or me<>r.owner_id or device<>r.controller then return jsonb_build_object('error','inactive'); end if;
  select * into c from salah_together_private.contacts where id=(payload->>'contact')::uuid and me in(a,b) for update;
  if c.id is null then return jsonb_build_object('error','unknown'); end if;
  dest:=case when me=c.a then c.b else c.a end;
  insert into salah_together_private.invites as i(recipient,contact,room,sent) values(dest,c.id,r.id,t)
  on conflict(recipient) do update set contact=excluded.contact,room=excluded.room,sent=t,declined=false
  where i.sent<t-interval '1 minute' and (not i.declined or i.room<>excluded.room);
  if not found then return jsonb_build_object('error','wait'); end if;
 end if;

 if op in ('pulse','leave') and target=r.id then
  if me=r.owner_id and device=r.controller then
   reading:=coalesce((payload->>'ms')::bigint,r.measured);
   if reading>=r.measured and reading<=21600000 then
    delta:=reading-r.measured;
    if delta>0 then
     -- Each recipient gets only the intersection with their membership.
     -- Slice at their local midnight, including after a delayed heartbeat.
     with intervals as (
      select person,zone,since,t as finish from salah_together_private.members where room=r.id and person<>me
      union all
      select person,zone,since,until_at from salah_together_private.tails where room=r.id
     ), spans as (
      select person,zone,finish,(finish at time zone (zone))::date as today,
       greatest(0,floor(extract(epoch from (finish-greatest(r.beat,since,t-delta*interval '1 millisecond')))*1000)::bigint) as earned
      from intervals
     ), parts as (
      select *,least(earned,greatest(0,floor(extract(epoch from (finish-(today::timestamp at time zone (zone))))*1000)::bigint)) as recent from spans
     ), credits as (
      select person,today as day,recent as amount from parts where recent>0
      union all select person,today-1,earned-recent from parts where earned>recent
     )
     insert into salah_together_private.days as d(person,day,ms)
      select person,day,sum(amount)::bigint from credits group by person,day
      on conflict(person,day) do update set ms=d.ms+excluded.ms;
    end if;
    delete from salah_together_private.tails where room=r.id;
    update salah_together_private.rooms set beat=t,progress=case when delta>0 then t else progress end,
      paused=coalesce((payload->>'paused')::boolean,false),measured=reading where id=r.id returning * into r;
   end if;
  end if;
  if op='leave' then
   if me=r.owner_id then
    update salah_together_private.rooms set stopped=true where id=r.id;
    delete from salah_together_private.members where room=r.id;
   else
    insert into salah_together_private.tails(room,person,zone,since,until_at)
     select room,person,zone,since,t from salah_together_private.members where person=me and room=r.id;
    delete from salah_together_private.members where person=me and room=r.id;
   end if;
   r:=null;
  end if;
 end if;
 if r.id is not null then
  answer:=jsonb_build_object('room',jsonb_build_object('id',r.id,'source',r.source,'nick',r.alias,
    'host',me=r.owner_id,'control',me=r.owner_id and device=r.controller,'active',not r.paused and r.progress>t-interval '12 seconds',
    'link',me=r.owner_id and r.created>t-interval '10 minutes','save',r.allow_save,
    'count',(select count(*) from salah_together_private.members where room=r.id)));
 else
  select answer||jsonb_build_object('invitation',jsonb_build_object('id',x.id,'source',x.source,'nick',x.alias,'save',x.allow_save))
   into answer from salah_together_private.invites i join salah_together_private.rooms x on x.id=i.room
   where i.recipient=me and not i.declined and i.sent>t-interval '10 minutes' and not x.stopped
   and x.beat>t-interval '2 minutes' and x.progress>t-interval '10 minutes' and x.created>t-interval '6 hours';
  answer:=coalesce(answer,'{}');
 end if;
 if op<>'pulse' or r.id is null then
  answer:=answer||jsonb_build_object(
   'contacts',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'nick',case when a=me then name_b else name_a end)),'[]')
     from salah_together_private.contacts where me in(a,b)),
   'total',(select coalesce(sum(ms),0) from salah_together_private.days where person=me),
   'days',(select coalesce(jsonb_object_agg(day,ms),'{}') from salah_together_private.days where person=me and day>=current_date-94));
 end if;
 return answer;
end;$$;
revoke all on function salah_together_private.run(jsonb) from public, anon, authenticated;
grant execute on function salah_together_private.run(jsonb) to authenticated;
create function public.salah_listen_together(payload jsonb) returns jsonb
language sql security invoker set search_path='' as $$select salah_together_private.run(payload)$$;
revoke all on function public.salah_listen_together(jsonb) from public, anon, authenticated;
grant execute on function public.salah_listen_together(jsonb) to authenticated;

