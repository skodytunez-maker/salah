-- Only the radio-quiz Edge Function's direct database connection can use this schema.
begin;
create schema salah_radio_private;
revoke all on schema salah_radio_private from public, anon, authenticated;
create table salah_radio_private.room (
 singleton boolean primary key default true check(singleton),
 game uuid, starts timestamptz, stopped boolean not null default false
);
insert into salah_radio_private.room default values;
create table salah_radio_private.answers (
 game uuid not null, round smallint not null check(round between 0 and 4),
 participant text not null check(length(participant)=64),
 choice smallint not null check(choice between 0 and 3),
 primary key(game,round,participant)
);
alter table salah_radio_private.room enable row level security;
alter table salah_radio_private.answers enable row level security;
revoke all on all tables in schema salah_radio_private from public,anon,authenticated;

create function salah_radio_private.play(cmd text, expected uuid, idx int, pick int, who text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
 r salah_radio_private.room%rowtype;
 elapsed numeric; stage int; phase text; deadline timestamptz;
 counts jsonb; mine jsonb; participants int;
begin
 if cmd in ('start','stop') then
   select * into strict r from salah_radio_private.room for update;
 else
   select * into strict r from salah_radio_private.room for share;
 end if;
 if cmd='start' then
   if r.game is distinct from expected or (not r.stopped and clock_timestamp()<r.starts+interval '150 seconds') then
      return '{"conflict":true}';
   end if;
   delete from salah_radio_private.answers;
   update salah_radio_private.room set game=gen_random_uuid(), starts=clock_timestamp()+interval '8 seconds', stopped=false returning * into r;
 elsif cmd='stop' then
   if r.game is distinct from expected then return '{"conflict":true}'; end if;
   update salah_radio_private.room set stopped=true returning * into r;
   delete from salah_radio_private.answers;
 end if;
 elapsed=extract(epoch from clock_timestamp()-r.starts);
 if r.game is null or r.stopped or elapsed>=750 then
   if elapsed>=750 then delete from salah_radio_private.answers where game=r.game; end if;
   return jsonb_build_object('phase','idle','game',r.game);
 end if;
 stage=greatest(0,least(4,floor(elapsed/30)::int));
 phase=case when elapsed<0 then 'waiting' when elapsed>=150 then 'finished'
            when elapsed-stage*30<22 then 'question' else 'reveal' end;
 deadline=r.starts+make_interval(secs=>case phase when 'waiting' then 0 when 'finished' then 750
   when 'question' then stage*30+22 else stage*30+30 end);
 if cmd='answer' and expected=r.game and phase='question' and idx=stage and pick between 0 and 3 and who is not null then
   insert into salah_radio_private.answers values(r.game,stage,who,pick) on conflict do nothing;
 end if;
 select jsonb_object_agg(round,choice) filter(where participant=who), count(distinct participant)
 into mine,participants from salah_radio_private.answers where game=r.game;
 if phase='reveal' then
   select jsonb_object_agg(choice,n) into counts from
   (select choice,count(*) n from salah_radio_private.answers where game=r.game and round=stage group by choice) c;
 end if;
 return jsonb_build_object('game',r.game,'phase',phase,'round',stage,'mine',coalesce(mine,'{}'::jsonb),
   'participants',participants,'counts',counts,'remaining',greatest(0,ceil(extract(epoch from deadline-clock_timestamp())*1000)));
end $$;
revoke all on function salah_radio_private.play(text,uuid,int,int,text) from public,anon,authenticated;
commit;
