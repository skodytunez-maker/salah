-- Ephemeral show data is separate from persistent, radio-only moderation.
create table salah_radio_private.participants (
 number bigint generated always as identity primary key,
 account uuid unique not null references auth.users(id) on delete cascade,
 restricted_until timestamptz,
 banned boolean not null default false,
 last_post timestamptz, last_call timestamptz
);
create table salah_radio_private.studio (
 show_id uuid primary key,
 room uuid, presenter text, seen timestamptz,
 ident_at timestamptz,
 chat boolean not null default true
);
create table salah_radio_private.messages (
 id bigint generated always as identity primary key,
 show_id uuid not null references salah_radio_private.studio on delete cascade,
 author bigint references salah_radio_private.participants on delete cascade,
 body text not null check(length(body) between 1 and 300),
 posted timestamptz not null default now()
);
create index on salah_radio_private.messages(show_id,id desc);
create table salah_radio_private.calls (
 show_id uuid not null references salah_radio_private.studio on delete cascade,
 author bigint not null references salah_radio_private.participants on delete cascade,
 client text not null,
 ticket uuid not null unique default gen_random_uuid(),
 queued timestamptz not null default now(),
 seen timestamptz not null default now(),
 phase text not null check(phase in ('waiting','invited','onair')),
 primary key(show_id,author)
);
create unique index on salah_radio_private.calls(show_id) where phase<>'waiting';
revoke all on salah_radio_private.participants,salah_radio_private.studio,salah_radio_private.messages,salah_radio_private.calls from public,anon,authenticated;
create function salah_radio_private.clear_studio() returns trigger
 language plpgsql security invoker set search_path=pg_catalog,salah_radio_private as $$
begin
 if tg_op='DELETE' or old.id is distinct from new.id then
  delete from studio where show_id=old.id;
 end if;
 return null;
end $$;
create trigger end_studio after update or delete on salah_radio_private.broadcast
 for each row execute function salah_radio_private.clear_studio();
revoke all on function salah_radio_private.clear_studio() from public,anon,authenticated;
