set local lock_timeout = '2s';
alter table salah_video_stories_private.engagement
  drop constraint engagement_reaction_check,
  add constraint engagement_reaction_check check (reaction in ('🤲','❤️','👍','✨','🔥','👏'));
