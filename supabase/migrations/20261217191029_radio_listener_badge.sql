-- Short-lived playback source on the existing private presence row.
-- Old clients and all pause packets default to the ordinary indicator.
alter table salah_competition_private.listener_presence
 add column is_radio boolean not null default false,
 add constraint listener_radio_requires_playback check (not is_radio or playing);
