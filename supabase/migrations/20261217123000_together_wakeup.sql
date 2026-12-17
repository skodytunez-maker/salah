-- Only a wake-up hint. The authenticated listening endpoint remains authoritative.
create policy salah_together_receive_hint on realtime.messages
 for select to authenticated using (
  extension='broadcast' and topic=(select realtime.topic()) and
  (select realtime.topic())='salah-together:' || (select auth.uid())::text
 );

create function salah_together_private.notify_listener()
returns trigger language plpgsql security definer set search_path='' as $$
declare dest uuid;
begin
 if tg_table_name='invites' then
  dest:=new.recipient;
 else
  select r.owner_id into dest from salah_together_private.rooms r
   where r.id=new.room and r.owner_id<>new.person;
 end if;
 if dest is not null then
  perform realtime.send('{}'::jsonb,'refresh','salah-together:'||dest::text,true);
 end if;
 return new;
exception when others then
 -- Failure to wake the client must not cancel an invitation or a join.
 return new;
end;$$;
revoke all on function salah_together_private.notify_listener() from public,anon,authenticated;

create trigger together_invite_wakeup after insert or update of sent
 on salah_together_private.invites for each row
 execute function salah_together_private.notify_listener();
create trigger together_join_wakeup after insert
 on salah_together_private.members for each row
 execute function salah_together_private.notify_listener();
