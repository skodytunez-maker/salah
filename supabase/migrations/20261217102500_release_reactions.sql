-- One reaction per account and update card. Read only through the session-checked function.
create schema salah_news_private;
revoke all on schema salah_news_private from public,anon,authenticated;
create table salah_news_private.reactions(
 edition int not null check(edition>0),
 topic text not null check(topic in ('radio','together','close','khutbah','ajr')),
 listener uuid not null references auth.users(id) on delete cascade,
 emoji text not null check(emoji in ('❤️','👍','🤲','😍','👏')),
 primary key(edition,topic,listener)
);
create index news_reactions_listener on salah_news_private.reactions(listener);
alter table salah_news_private.reactions enable row level security;
revoke all on salah_news_private.reactions from public,anon,authenticated;
