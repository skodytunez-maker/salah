// Only aggregate already reconciled scores; never expose user IDs or raw snapshots.
export async function readListeningTotals(sql,day){
 const rows=await sql`select periods.period,coalesce(sum(s.seconds)filter(where p.enabled and v.mode<>'hidden' and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)),0)::text as seconds
 from(values('day'),('week'),('month'),('all'))periods(period)
 left join lateral public.competition_scores(periods.period,${day}::date)s on true
 left join salah_competition_private.preferences p using(user_id)
 left join public.reciter_listener_visibility v using(user_id)
 left join auth.users u on u.id=s.user_id group by periods.period`;
 const totals={};for(const row of rows){const n=Number(row.seconds);if(!['day','week','month','all'].includes(row.period)||!Number.isSafeInteger(n)||n<0)throw Error('invalid_total');totals[row.period]=n;}
 if(Object.keys(totals).length!==4)throw Error('incomplete_totals');return totals;
}

// Use the same eligible listeners as the combined public board.
export async function readCommunityListeningByReciter(sql,reciters=null,{includeShared=false}={}){
 const filter=reciters===null?null:JSON.stringify(reciters);
 const rows=await sql`with account_scores as (
  select user_id,reciter,seconds from public.competition_scores('all',current_date)
  union all
  -- Match the shared board. Round after adding days per person, and use only
  -- the lifetime radio bucket. Neither source belongs to an individual voice.
  select d.person,'@together',floor(sum(d.ms)/1000)::bigint from salah_together_private.days d
  where ${includeShared} group by d.person having sum(d.ms)>=1000
  union all
  select user_id,'@together',seconds from salah_competition_private.radio_progress
  where ${includeShared} and day='-infinity'::date and seconds>0
 ), credited as (
  select s.reciter,s.seconds from account_scores s
  join salah_competition_private.preferences p using(user_id)
  join public.reciter_listener_visibility v using(user_id)
  join auth.users u on u.id=s.user_id
  where p.enabled and v.mode in ('initial','profile')
   and (s.reciter<>'@together' or u.banned_until is null or u.banned_until<=statement_timestamp())
   and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)
  union all
  select s.reciter,s.seconds from salah_competition_private.guest_scores('all',current_date) s
  join salah_competition_private.guest_players g on g.public_id=s.guest_id
  where g.claimed_by is null
 )
 select reciter,sum(seconds)::text as seconds from credited
 where (${filter}::jsonb is null or ${filter}::jsonb ? reciter)
 group by reciter`;
 return new Map(rows.map(row=>{
  const seconds=Number(row.seconds);
  if(!Number.isSafeInteger(seconds)||seconds<0)throw Error('invalid_listening_total');
  return [row.reciter,seconds];
 }));
}
export function createListeningTotalsLoader({now=Date.now,ttl=10000}={}){
 const cached=new Map(),pending=new Map();
 return async(sql,day)=>{const saved=cached.get(day);if(saved&&now()-saved.at<ttl)return {...saved.value};if(pending.has(day))return {...await pending.get(day)};
  const task=readListeningTotals(sql,day);pending.set(day,task);
  try{const value=await task;cached.set(day,{at:now(),value});while(cached.size>3)cached.delete(cached.keys().next().value);return {...value};}finally{if(pending.get(day)===task)pending.delete(day);}
 };
}
