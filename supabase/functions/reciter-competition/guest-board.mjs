import{publicListenerRows}from './listener-labels.mjs';
export async function combinedPublicBoard(sql,period,day,holders={},withTotals=false,{thin=false,shared=false}={}){
 const [snapshot]=await sql`with scores as(
 select user_id,reciter,seconds from public.competition_scores(${period},${day}::date)
 union all
 -- One non-reciter score per account, even for someone who also joined a group.
 select person,'@together',sum(seconds)::bigint from (
  select d.person,floor(sum(d.ms)/1000)::bigint as seconds from salah_together_private.days d
  where ${shared} and (${period}='all' or d.day between
   case ${period} when 'week' then date_trunc('week',${day}::timestamp)::date
    when 'month' then date_trunc('month',${day}::timestamp)::date else ${day}::date end and ${day}::date)
  group by d.person having sum(d.ms)>=1000
  union all
  select user_id,seconds from salah_competition_private.radio_progress
  where ${shared} and seconds>0 and case when ${period}='all' then day='-infinity'::date
   else day between case ${period} when 'week' then date_trunc('week',${day}::timestamp)::date
    when 'month' then date_trunc('month',${day}::timestamp)::date else ${day}::date end and ${day}::date end
 ) extra group by person
 ), source as(
 select s.user_id,v.public_id as id,v.mode,false as guest,s.reciter,s.seconds,f.reciter as preferred,
 upper(left(coalesce(nullif(btrim(u.raw_user_meta_data->>'nickname'),''),'Слушатель'),1))initial,
 upper(left(coalesce(nullif(btrim(u.raw_user_meta_data->>'nickname'),''),'Слушатель'),2))prefix,
 case when not ${thin} and v.mode='profile'then left(coalesce(nullif(btrim(u.raw_user_meta_data->>'nickname'),''),'Слушатель'),40)end nickname,
 case when not ${thin} and v.mode='profile'then exists(select 1 from storage.objects o where o.bucket_id='profile-avatars' and o.name=u.id::text||'/profile.jpg')else false end has_photo,
 greatest(presence.remaining,joined.remaining,0)active_for_seconds,coalesce(presence.is_radio,joined.is_radio,false)active_radio,coalesce(joined.remaining,0)together_for_seconds
 from scores s
 join salah_competition_private.preferences p using(user_id)join public.reciter_listener_visibility v using(user_id)join auth.users u on u.id=s.user_id
 left join lateral (
  select least(45,greatest(0,ceil(extract(epoch from(lp.reported_at+interval '45 seconds'-statement_timestamp())))))::int remaining,lp.is_radio
  from salah_competition_private.listener_presence lp join auth.sessions a on a.id=lp.session_id and a.user_id=lp.user_id where lp.user_id=s.user_id and lp.playing and lp.reported_at>statement_timestamp()-interval '45 seconds' and (a.not_after is null or a.not_after>statement_timestamp()) and (u.banned_until is null or u.banned_until<=statement_timestamp())
  order by lp.reported_at desc,lp.is_radio desc limit 1
 ) presence on true
 -- A joined listener has no local audio. Use the same active window as the
 -- room, only after measured progress. Never expose room or host identifiers.
 left join lateral (
  select ceil(extract(epoch from (least(r.progress+interval '12 seconds',r.created+interval '6 hours')-statement_timestamp())))::int remaining,
   r.source='radio' is_radio
  from salah_together_private.members m join salah_together_private.rooms r on r.id=m.room
  where ${shared} and m.person=s.user_id and r.measured>0
   and (r.owner_id<>m.person or exists(select 1 from salah_together_private.members peer where peer.room=r.id and peer.person<>m.person))
   and not r.paused and not r.stopped and r.progress>statement_timestamp()-interval '12 seconds'
   and r.created>statement_timestamp()-interval '6 hours'
   and (u.banned_until is null or u.banned_until<=statement_timestamp())
   and exists(select from auth.sessions a where a.user_id=m.person and (a.not_after is null or a.not_after>statement_timestamp()))
 ) joined on true
 left join salah_competition_private.favorite_state f on f.user_id=s.user_id and f.period=${period} and f.bucket=case ${period} when 'all'then '1970-01-01'::date when 'week'then date_trunc('week',${day}::timestamp)::date when 'month'then date_trunc('month',${day}::timestamp)::date else ${day}::date end
 where p.enabled and (s.reciter<>'@together' or u.banned_until is null or u.banned_until<=statement_timestamp()) and v.mode in('initial','profile') and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)
 union all
 select null::uuid,g.public_id,'profile',true,s.reciter,s.seconds,null::text,'Г','Г',coalesce(alias.nickname,'Гость'),false,
 coalesce((select least(45,greatest(0,ceil(extract(epoch from(max(a.reported_at)+interval '45 seconds'-statement_timestamp())))))::int from salah_visits_private.guest_activity_presence a where a.device_hash=g.activity_hash and a.kind='listening' and a.active and a.reported_at>statement_timestamp()-interval '45 seconds'),0),false,0
 from salah_competition_private.guest_scores(${period},${day}::date)s join salah_competition_private.guest_players g on g.public_id=s.guest_id left join salah_competition_private.guest_aliases alias on alias.guest_id=g.public_id where g.claimed_by is null
 ), heard as(
 select *,sum(seconds)over(partition by id)::bigint total_seconds,row_number()over(partition by id order by (reciter='@together'),seconds desc,case when reciter=preferred then 0 else 1 end,reciter)favorite from source
 ), ranked as (
 select *,rank()over(order by case when ${withTotals} then total_seconds else seconds end desc)place,
 row_number()over(order by case when ${withTotals} then total_seconds else seconds end desc,id)ordinal from heard where favorite=1 and (${withTotals} or reciter<>'@together')
 ), podium as(
 select h.id,json_agg(json_build_object('reciter',h.reciter,'seconds',h.seconds)order by h.favorite)reciters from heard h join ranked r using(id)where r.ordinal<=3 and h.reciter<>'@together' group by h.id
 ), result as(
 select r.*,p.reciters from ranked r left join podium p using(id)order by r.place,r.id limit 1000
 )
 select coalesce(jsonb_agg(to_jsonb(r)order by r.place,r.id),'[]'::jsonb)items,coalesce((select sum(seconds) from source),0)listening_total,
 floor(extract(epoch from statement_timestamp())*1000000)::bigint revision from result r`;
 const rows=snapshot.items,revision=Number(snapshot.revision),listeningTotal=Number(snapshot.listening_total);
 if(!Number.isSafeInteger(revision)||revision<=0||!Number.isSafeInteger(listeningTotal)||listeningTotal<0||!Array.isArray(rows))throw Error('invalid_board');
 if(thin)return{revision,listeningTotal,limited:rows.length===1000,items:rows.map(r=>({id:r.id,guest:r.guest===true,mode:r.mode,reciter:r.reciter,seconds:Number(r.seconds),rank:Number(r.place),totalSeconds:Number(r.total_seconds),reciters:Array.isArray(r.reciters)?r.reciters.map(x=>({reciter:x.reciter,seconds:Number(x.seconds)})):[],activeForSeconds:Number(r.active_for_seconds)||0,...(r.active_radio?{activeRadio:true}:{}),...(r.together_for_seconds>0?{togetherForSeconds:Number(r.together_for_seconds)}:{})}))};
 const labels=publicListenerRows(rows.filter(r=>!r.guest)),byId=new Map(labels.map(r=>[r.id,r]));
 // Old clients require the legacy nickname to retain their non-clickable guest flag.
 return{items:rows.map(r=>({...((r.guest)?{id:r.id,mode:'profile',initial:'Г',nickname:'Гость '+String(r.id).slice(0,6).toUpperCase(),guestDisplayName:r.nickname,hasPhoto:false,guest:true}:byId.get(r.id)),
 reciter:r.reciter,seconds:Number(r.seconds),rank:Number(r.place),activeForSeconds:Number(r.active_for_seconds)||0,...(r.active_radio?{activeRadio:true}:{}),...(r.together_for_seconds>0?{togetherForSeconds:Number(r.together_for_seconds)}:{}),
 ...(withTotals?{totalSeconds:Number(r.total_seconds),...(Array.isArray(r.reciters)?{reciters:r.reciters.map(x=>({reciter:x.reciter,seconds:Number(x.seconds)}))}:{})}:{}),
 awards:r.guest?[]:[...(holders.week===r.user_id?['week']:[]),...(holders.month===r.user_id?['month']:[])]})),
 revision,limited:rows.length===1000,listeningTotal};
}
