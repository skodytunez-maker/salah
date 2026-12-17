-- Cumulative per-device radio time. No reciter or contact identities.
-- The -infinity bucket holds the all-time counter, never a second daily credit.
create table salah_competition_private.radio_progress (
 user_id uuid not null references auth.users(id) on delete cascade,
 device_id uuid not null,
 day date not null,
 seconds bigint not null check (seconds between 0 and case when day='-infinity'::date then 315360000 else 86400 end),
 updated_at timestamptz not null default now(),
 primary key(user_id,device_id,day)
);
alter table salah_competition_private.radio_progress enable row level security;
revoke all on salah_competition_private.radio_progress from public,anon,authenticated;
grant select,insert,update on salah_competition_private.radio_progress to service_role;
create index competition_radio_period on salah_competition_private.radio_progress(day,user_id);
