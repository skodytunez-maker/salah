-- Per-show random session digest only. No account, profile or device IDs.
create unlogged table salah_radio_private.audience (
 show_id uuid not null references salah_radio_private.studio(show_id) on delete cascade,
 client text not null check(length(client) between 32 and 64),
 seen timestamptz not null default now(),
 primary key (show_id,client)
);
create index on salah_radio_private.audience(show_id,seen);
revoke all on salah_radio_private.audience from public,anon,authenticated;
alter table salah_radio_private.audience enable row level security;
