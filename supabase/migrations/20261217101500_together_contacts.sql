-- Opaque handles last for one membership. Older clients never opted into showing a nickname.
alter table salah_together_private.members
 add column handle uuid not null default gen_random_uuid() unique,
 add column display_name text;
create table salah_together_private.contact_requests (
 sender uuid not null references salah_together_private.members(handle) on delete cascade,
 recipient uuid not null references salah_together_private.members(handle) on delete cascade,
 dismissed boolean not null default false,
 check(sender<>recipient),
 primary key(sender,recipient)
);
alter table salah_together_private.contact_requests enable row level security;
revoke all on salah_together_private.contact_requests from public,anon,authenticated;

-- Keep the existing accounting, authentication, room lock and expiration logic in run().
create function salah_together_private.with_contacts(payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid();
 op text:=payload->>'op';
 social boolean:=op in ('ask','accept','dismiss');
 current_room uuid;
 self_row salah_together_private.members%rowtype;
 peer salah_together_private.members%rowtype;
 answer jsonb;
 rows_json jsonb;
 dest uuid;
begin
 if coalesce(payload->'circle','false'::jsonb) <> 'true'::jsonb then
  return salah_together_private.run(payload);
 end if;
 if social or op='invite' then
  answer:=salah_together_private.run(payload||'{"op":"status"}'::jsonb);
 else
  answer:=salah_together_private.run(payload);
 end if;
 if answer ? 'error' or answer ? 'preview' then return answer; end if;
 current_room:=(answer#>>'{room,id}')::uuid;
 if social or op='invite' then
  if current_room is null or current_room is distinct from (payload->>'room')::uuid then
   return jsonb_build_object('error','inactive');
  end if;
 end if;
 if current_room is null then return answer; end if;

 if op in ('start','join') then
  update salah_together_private.members set display_name=coalesce(nullif(left(trim(payload->>'nick'),40),''),'Слушатель')
   where person=me and room=current_room and display_name is null;
 end if;
 select * into self_row from salah_together_private.members where person=me and room=current_room;
 if self_row.person is null then return jsonb_build_object('error','inactive'); end if;
 if op='invite' then
  if not (answer#>>'{room,control}')::boolean then return jsonb_build_object('error','inactive'); end if;
  select case when a=me then b else a end into dest from salah_together_private.contacts
   where id=(payload->>'contact')::uuid and me in(a,b);
  if exists(select 1 from salah_together_private.members where room=current_room and person=dest) then
   return jsonb_build_object('error','present');
  end if;
  if (answer#>>'{room,count}')::int>=10 then return jsonb_build_object('error','full'); end if;
  answer:=salah_together_private.run(payload);
  if answer ? 'error' then return answer; end if;
 elsif social then
  select * into peer from salah_together_private.members where room=current_room and person<>me
    and handle=(payload->>'member')::uuid and display_name is not null;
  if peer.person is null or self_row.display_name is null then return jsonb_build_object('error','gone'); end if;
  if exists(select 1 from salah_together_private.contacts where a=least(me,peer.person) and b=greatest(me,peer.person)) then
   return jsonb_build_object('error','known');
  end if;
  if op='ask' then
   -- The room lock serializes reciprocal requests. Never treat a crossed request as consent.
   if not exists(select 1 from salah_together_private.contact_requests where sender=peer.handle and recipient=self_row.handle and not dismissed) then
    insert into salah_together_private.contact_requests(sender,recipient) values(self_row.handle,peer.handle)
     on conflict do nothing;
   end if;
  elsif op='dismiss' then
   update salah_together_private.contact_requests set dismissed=true
    where sender=peer.handle and recipient=self_row.handle and not dismissed;
  else
   delete from salah_together_private.contact_requests where sender=peer.handle and recipient=self_row.handle and not dismissed;
   if not found then return jsonb_build_object('error','gone'); end if;
   insert into salah_together_private.contacts(a,b,name_a,name_b)
    values(least(me,peer.person),greatest(me,peer.person),
           case when me<peer.person then self_row.display_name else peer.display_name end,
           case when me<peer.person then peer.display_name else self_row.display_name end)
    on conflict do nothing;
   delete from salah_together_private.contact_requests where sender=self_row.handle and recipient=peer.handle;
  end if;
 end if;

 -- Return only my contacts and my own incoming/outgoing requests. No account IDs or photos.
 select coalesce(jsonb_agg(jsonb_build_object(
   'id',c.id,'nick',case when c.a=me then c.name_b else c.name_a end,
   'here',m.person is not null,'invited',i.recipient is not null)
   order by (m.person is not null) desc,c.name_a,c.name_b,c.id),'[]') into rows_json
 from salah_together_private.contacts c
 left join salah_together_private.members m on m.person=case when c.a=me then c.b else c.a end and m.room=current_room
 left join salah_together_private.invites i on i.contact=c.id and i.room=current_room and i.recipient<>me
    and i.sent>statement_timestamp()-interval '10 minutes'
 where me in(c.a,c.b);
 answer:=answer||jsonb_build_object('contacts',rows_json);
 select coalesce(jsonb_agg(jsonb_build_object('id',m.handle,'nick',m.display_name,'state',
   case when incoming.sender is not null then 'incoming' when outgoing.sender is not null then 'sent' else 'available' end)
   order by (incoming.sender is not null) desc,m.since,m.handle),'[]') into rows_json
 from salah_together_private.members m
 left join salah_together_private.contact_requests incoming on incoming.sender=m.handle and incoming.recipient=self_row.handle and not incoming.dismissed
 left join salah_together_private.contact_requests outgoing on outgoing.sender=self_row.handle and outgoing.recipient=m.handle
 where m.room=current_room and m.person<>me and m.display_name is not null and self_row.display_name is not null
 and not exists(select 1 from salah_together_private.contacts c where c.a=least(me,m.person) and c.b=greatest(me,m.person));
 return answer||jsonb_build_object('peers',rows_json);
end;$$;
revoke all on function salah_together_private.with_contacts(jsonb) from public,anon,authenticated;
grant execute on function salah_together_private.with_contacts(jsonb) to authenticated;
create or replace function public.salah_listen_together(payload jsonb) returns jsonb
language sql security invoker set search_path='' as $$select salah_together_private.with_contacts(payload)$$;

