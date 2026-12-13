create table salah_video_stories_private.story_views (
  story_id uuid not null references salah_video_stories_private.stories(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (story_id, user_id)
);
alter table salah_video_stories_private.story_views enable row level security;
revoke all on salah_video_stories_private.story_views from public, anon, authenticated, service_role;
create index story_views_person on salah_video_stories_private.story_views (user_id);
create index story_views_recent on salah_video_stories_private.story_views (story_id, viewed_at desc, user_id);
