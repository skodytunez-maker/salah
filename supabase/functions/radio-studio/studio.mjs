const staffActions=new Set(['desk','ident','mic','close','accept','decline','remove','chat','hour','day','ban','restore','announce']);
const accountActions=new Set(['post','call','confirm']);
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
export const access=action=>staffActions.has(action)?'staff':accountActions.has(action)?'account':['view','listen','leave','pulse'].includes(action)?'guest':null;
export function validate(b){
 if(!b||!access(b.action)||typeof b.id!=='string'||!uuid.test(b.id)||typeof b.secret!=='string'||!uuid.test(b.secret))return false;
 if((b.action==='pulse'||b.audible!==undefined)&&typeof b.audible!=='boolean')return false;
 if(['post','announce'].includes(b.action))return typeof b.body==='string'&&b.body.trim().length>0&&b.body.length<=300&&!/[\u0000-\u0008\u000b-\u001f\u202a-\u202e\u2066-\u2069]/u.test(b.body);
 if(['remove','hour','day','ban','restore'].includes(b.action))return Number.isSafeInteger(b.target)&&b.target>0;
 if(['accept','decline','confirm'].includes(b.action))return typeof b.ticket==='string'&&uuid.test(b.ticket);
 if(b.action==='chat')return typeof b.enabled==='boolean';
 return true;
}
// Resolve only public profile nicknames. Do not copy email or account IDs
// into the radio payload, and never trust display names from chat requests.
function publicNick(raw){
 if(typeof raw!=='string')return '';
 const name=raw.replace(/[\u0000-\u001f\u007f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,'').trim();
 if(/[^ ]+[@＠]/u.test(name)||/^\+?[\d ()-]{7,}$/u.test(name))return '';
 return Array.from(name).slice(0,40).join('');
}
export async function execute(sql,b,{client,account,media}){
 const {id,action}=b,staff=staffActions.has(action);
 const [show]=await sql`select id from salah_radio_private.broadcast where id=${id} and ends>now() for share`;
 if(!show)return {ended:true};
 await sql`insert into salah_radio_private.studio(show_id) values(${id}) on conflict do nothing`;
 const [s]=await sql`select * from salah_radio_private.studio where show_id=${id} for update`;
 // The key is the existing per-mount, per-show digest. Only return the total.
 if(['view','desk','pulse'].includes(action)){
  if(b.audible===true){
   await sql`insert into salah_radio_private.audience as a(show_id,client) values(${id},${client})
    on conflict(show_id,client) do update set seen=now() where a.seen<now()-interval '8 seconds'`;
  }else if(b.audible===false){
   await sql`delete from salah_radio_private.audience where show_id=${id} and client=${client}`;
  }
  if(action==='pulse')return {ok:true};
 }
 const drop={};
 // The studio row lock serializes simultaneous commands from multiple hosts.
 // Retain a short-lived cue across several 4 s polls, never a queue of copies.
 if(action==='ident'&&!s.room){
  const [updated]=await sql`update salah_radio_private.studio set ident_at=now()
   where show_id=${id} and (ident_at is null or ident_at<now()-interval '16 seconds')
   returning ident_at`;
  if(updated)s.ident_at=updated.ident_at;
 }
 const reject=reason=>({reason});
 const close=async()=>{
  if(s.room)drop.room=s.room;
  s.presenter=null;s.room=null;
  await sql`update salah_radio_private.studio set room=null,presenter=null,seen=null where show_id=${id}`;
  await sql`delete from salah_radio_private.calls where show_id=${id}`;
 };
 if(s.room&&Date.now()-new Date(s.seen).getTime()>25000)await close();
 const expired=await sql`delete from salah_radio_private.calls where show_id=${id} and seen<now()-interval '25 seconds' returning ticket,phase`;
 const stale=expired.find(c=>c.phase==='onair');if(stale)drop.caller=stale.ticket;
 if(s.presenter===client&&action==='desk')await sql`update salah_radio_private.studio set seen=now() where show_id=${id}`;
 if(action==='view')await sql`update salah_radio_private.calls set seen=now() where show_id=${id} and client=${client}`;
 if(action==='mic'){
  if(!media)return reject('unavailable');
  if(s.room&&s.presenter!==client)return reject('busy');
  s.room=s.room||crypto.randomUUID();s.presenter=client;
  await sql`update salah_radio_private.studio set room=${s.room},presenter=${client},seen=now() where show_id=${id}`;
 }
 if(action==='close'||action==='leave'&&s.presenter===client)await close();
 if(action==='chat'){
  s.chat=b.enabled;
  await sql`update salah_radio_private.studio set chat=${s.chat} where show_id=${id}`;
 }
 if(action==='remove')await sql`delete from salah_radio_private.messages where show_id=${id} and id=${b.target}`;
 if(['hour','day','ban','restore'].includes(action)){
  const hours=action==='hour'?1:action==='day'?24:0;
  await sql`update salah_radio_private.participants set banned=${action==='ban'},
   restricted_until=case when ${hours}::int>0 then now()+make_interval(hours=>${hours}::int) end
   where number=${b.target} and (not banned or ${action==='restore'})`;
  if(action!=='restore'){
   const [removed]=await sql`delete from salah_radio_private.calls where show_id=${id} and author=${b.target} returning ticket,phase`;
   if(removed?.phase==='onair')drop.caller=removed.ticket;
  }
 }
 let member;
 if(accountActions.has(action)){
  if(!account)return reject('account');
  await sql`insert into salah_radio_private.participants(account) values(${account}) on conflict do nothing`;
  [member]=await sql`select number,banned,restricted_until>now() as muted from salah_radio_private.participants where account=${account} for update`;
  if(member.banned||member.muted)return reject(member.banned?'banned':'muted');
 }
 if(action==='announce'||action==='post'){
  if(!s.chat)return reject('closed');
  if(member){
   const [ok]=await sql`update salah_radio_private.participants set last_post=now() where number=${member.number} and (last_post is null or last_post<now()-interval '3 seconds') returning number`;
   if(!ok)return reject('slow');
  }
  await sql`insert into salah_radio_private.messages(show_id,author,body) values(${id},${member?.number??null},${b.body.trim()})`;
  await sql`delete from salah_radio_private.messages where show_id=${id} and id in (select id from salah_radio_private.messages where show_id=${id} order by id desc offset 150)`;
 }
 if(action==='call'){
  if(!s.room)return reject('closed');
  const [ok]=await sql`update salah_radio_private.participants set last_call=now() where number=${member.number}
   and (last_call is null or last_call<now()-interval '30 seconds')
   and (select count(*) from salah_radio_private.calls where show_id=${id})<30 returning number`;
  if(!ok)return reject('slow');
  await sql`insert into salah_radio_private.calls(show_id,author,client,phase) values(${id},${member.number},${client},'waiting') on conflict do nothing`;
 }
 if(action==='accept'){
  if(!s.room||s.presenter!==client)return reject('busy');
  const [ok]=await sql`update salah_radio_private.calls set phase='invited' where show_id=${id} and ticket=${b.ticket} and phase='waiting'
   and not exists(select 1 from salah_radio_private.calls where show_id=${id} and phase<>'waiting') returning ticket`;
  if(!ok)return reject('busy');
 }
 if(action==='decline'||action==='leave'){
  const [removed]=action==='leave'
   ?await sql`delete from salah_radio_private.calls where show_id=${id} and client=${client} returning ticket,phase`
   :await sql`delete from salah_radio_private.calls where show_id=${id} and ticket=${b.ticket} returning ticket,phase`;
  if(removed?.phase==='onair')drop.caller=removed.ticket;
 }
 if(action==='confirm'){
  const [ok]=await sql`update salah_radio_private.calls set phase='onair',seen=now() where show_id=${id}
   and ticket=${b.ticket} and author=${member.number} and client=${client} and phase='invited' returning ticket`;
  if(!ok)return reject('closed');
 }
 const messages=await sql`select id::int,author::int,body from salah_radio_private.messages where show_id=${id} order by id desc limit 50`;
 const queue=await sql`select ticket,author::int,phase,client=${client} as mine from salah_radio_private.calls where show_id=${id} order by queued`;
 const mine=queue.find(c=>c.mine),caller=queue.find(c=>c.phase==='onair')?.ticket||null;
 const blocked=staff?await sql`select number::int,banned,restricted_until as until from salah_radio_private.participants where banned or restricted_until>now() order by number`:undefined;
 const speaker=queue.find(c=>c.phase==='onair');
 const visible=[...messages,...(staff?queue:[mine,speaker]),...(blocked||[])].filter(Boolean);
 const ids=[...new Set(visible.map(row=>row.author??row.number).filter(Boolean))];
 if(ids.length){
  const names=await sql`select p.number::int,
   case when jsonb_typeof(u.raw_user_meta_data->'nickname')='string' then left(u.raw_user_meta_data->>'nickname',160) end as nickname
   from salah_radio_private.participants p join auth.users u on u.id=p.account
   where p.number in (select value::bigint from jsonb_array_elements_text(${JSON.stringify(ids)}::text::jsonb))`;
  const byId=new Map(names.map(row=>[row.number,publicNick(row.nickname)]));
  for(const row of visible)if(row.author||row.number)row.nickname=byId.get(row.author??row.number)||'';
 }
 const issued=s.ident_at?new Date(s.ident_at).getTime():0;
 const ident=issued&&Date.now()-issued<16000?issued:0;
 await sql`delete from salah_radio_private.audience where show_id=${id} and seen<=now()-interval '30 seconds'`;
 const [{listeners}]=await sql`select count(*)::int as listeners from salah_radio_private.audience
  where show_id=${id} and seen>now()-interval '30 seconds'`;
 const state={listeners,ident,room:s.room,host:s.presenter===client,caller,speaker:speaker?{author:speaker.author,nickname:speaker.nickname}:null,
  chat:s.chat,messages:messages.reverse(),mine,queue:staff?queue:undefined,blocked,media};
 if(s.room&&media&&['listen','mic','confirm'].includes(action)){
  const identity=action==='mic'?'host':action==='confirm'?caller:crypto.randomUUID();
  state.grant={identity,publish:action!=='listen'};
 }
 return {state,drop};
}

