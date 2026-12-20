import {continuousDay,measuredRadioLength,shuffleTail,radioVoiceAllowed} from './day.mjs';

function validStationZone(zone){
 if(typeof zone!=='string'||zone.length>80||!/^[-A-Za-z0-9_+/]+$/.test(zone))return false;
 try{new Intl.DateTimeFormat('en',{timeZone:zone});return true;}catch{return false;}
}

// No timer, external trigger or staff session is needed to keep the clock
// running. Cache a single immutable day per worker, never viewer state.
let cached;
function build(start,zone,cursor){
 const key=JSON.stringify([start,zone,cursor]);
 if(cached?.key!==key)cached={key,plan:continuousDay(start,zone,cursor)};
 return cached.plan;
}
// Same show and 30 s presence window as the studio. Reading never registers a listener.
export async function withAudience(sql,state){
 const id=state.live?.id;
 if(!id)return state;
 try{
  const [{listeners}]=await sql`select count(*)::int as listeners from salah_radio_private.audience
   where show_id=${id}::uuid and seen>now()-interval '30 seconds'`;
  return {...state,live:{...state.live,listeners}};
 }catch{
  // A missing count must not block playback or be mistaken for an empty audience.
  return state;
 }
}

// Older listeners can roll into another day before their next poll. Their
// local pool differs, but they already honour a server-frozen track list.
// Keep it off checkpoints and out of responses for the matching planner.
const followingTracks=new WeakMap();
function nextForListener(plan,start,zone,catalogue){
 if(catalogue===String(plan.next.catalogue))return plan.next;
 let prefix=followingTracks.get(plan);
 if(!prefix){
  prefix=continuousDay(start,zone,plan.next).tracks;
  followingTracks.set(plan,prefix);
 }
 return {...plan.next,prefix};
}

// The first checkpoint is written only at rollover. Until then, a show
// started before 648 still uses the 631 pool on reads AND on tail edits.
function broadcastCursor(live){
 return live.cursor??{at:live.startedAt,sequence:0,curated:live.curated===true,catalogue:live.initialCatalogue??631};
}
async function resolveDay(state,programme,catalogue){
 for(let attempt=0;attempt<3;attempt++){
  const live=state.live;
  if(!live?.continuous)return state;
  const {startedAt:start,zone}=live,day=86400000;
  let cursor=broadcastCursor(live);
  if(!live.mixed&&!cursor.mixed)cursor={...cursor,legacy:true};
  const previous=cursor.sequence;
  // Bound catch-up after multiple silent days. Replay the preceding day
  // as well, so an overnight reading can still cross today's boundary.
  const resume=Math.floor((state.now-start)/day)-1;
  if(resume>previous+1)cursor={at:start+resume*day,sequence:resume};
  let plan=build(start,zone,cursor);
  while(plan.until<=state.now){
   cursor=plan.next;
   plan=build(start,zone,cursor);
  }
  if(cursor.sequence!==previous){
   const saved=await programme('checkpoint',live.id,{previous,cursor,revision:live.revision??0});
   if(saved.conflict){
    state=await programme('state',null,null);
    continue;
   }
  }
  // Existing fixed-duration clients also understand a current-day clock.
  return {now:state.now,live:{...live,cursor:undefined,initialCatalogue:undefined,startedAt:cursor.at,originAt:start,endsAt:plan.until+300000,
   tracks:plan.tracks,dayUntil:plan.until,episode:plan.episode,nextCursor:nextForListener(plan,start,zone,catalogue)}};
 }
 throw Error('radio clock contention');
}

const sites=new Set(['https://skodytunez-maker.github.io','capacitor://localhost','http://localhost','https://localhost']);
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const keys=(obj,allowed)=>!!obj&&typeof obj==='object'&&Object.keys(obj).every(k=>allowed.includes(k));
// Compact day plans fit the same bounded request as a legacy short draft.
// Persist expanded tracks so listeners need neither a planner nor a new API.
function expandDay(b){
 if(!keys(b,['action','hours','voices','slots'])||b.action!=='start'||![3,6,12,24].includes(b.hours)||
    !Array.isArray(b.voices)||!b.voices.length||b.voices.length>100||
    !b.voices.every(id=>typeof id==='string'&&/^[a-zA-Z0-9_.-]{1,90}$/.test(id))||
    new Set(b.voices).size!==b.voices.length||!Array.isArray(b.slots)||b.slots.length>1400)return false;
 const seen=new Set(),tracks=[];
 let ms=4833,hour=3600000,long=false;
 for(const slot of b.slots){
  if(!Array.isArray(slot)||slot.length!==3||!slot.every(Number.isSafeInteger)||ms>=86400000)return false;
  const [voice,surah,length]=slot,reciter=b.voices[voice],key=voice+':'+surah;
  if(!reciter||!radioVoiceAllowed(reciter)||seen.has(key)||tracks.at(-1)?.reciter===reciter||length<10000)return false;
  if(surah===2){
   if(long||length>10800000||ms+length>86400000)return false;
   long=true;
  }else if(surah<1||surah>114||length>10800000||
    ((surah<50||length>300000)&&measuredRadioLength(reciter,surah)!==length))return false;
  seen.add(key);tracks.push({reciter,surah,duration:length/1000});
  ms+=length;
  if(ms>=hour){hour=(Math.floor((ms+2403)/3600000)+1)*3600000;ms+=2403;}
 }
 if(ms<86400000)return false;
 b.tracks=tracks;
 return true;
}
function valid(b){
 if(b?.action==='start'&&b.continuous===true)return keys(b,['action','hours','continuous','zone'])&&b.hours===24&&validStationZone(b.zone);
 if(b?.action==='start'&&'slots' in b)return expandDay(b);
 if(!b)return false;
 if(b.action==='state'||b.action==='headline')return keys(b,['action']);
 if(b.action==='shuffle')return keys(b,['action','id','revision','zone'])&&typeof b.id==='string'&&uuid.test(b.id)&&
  Number.isSafeInteger(b.revision)&&b.revision>=0&&validStationZone(b.zone);
 if(b.action==='duration')return keys(b,['action','id','hours','previousHours'])&&typeof b.id==='string'&&uuid.test(b.id)&&
  [3,6,12,24].includes(b.hours)&&[3,6,12,24].includes(b.previousHours);
 if(b.action==='stop')return keys(b,['action','id'])&&typeof b.id==='string'&&uuid.test(b.id);
 if(b.action==='alerts')return keys(b,['action','id','token','enabled'])&&typeof b.id==='string'&&uuid.test(b.id)&&
  typeof b.token==='string'&&/^[a-f0-9]{64}$/.test(b.token)&&typeof b.enabled==='boolean';
 if(b.action!=='start'||!keys(b,['action','hours','vocals','tracks'])||![3,6,12,24].includes(b.hours)||
    !Array.isArray(b.vocals)||b.vocals.length>1||!b.vocals.every(id=>id==='ya-mannan')||
    !Array.isArray(b.tracks)||!b.tracks.length||b.tracks.length>180)return false;
 const seen=new Set();
 return b.tracks.every(t=>{
  if(!keys(t,['reciter','surah','duration'])||typeof t.reciter!=='string'||!radioVoiceAllowed(t.reciter)||!/^[a-zA-Z0-9_.-]{1,90}$/.test(t.reciter)||
    !Number.isInteger(t.surah)||t.surah<78||t.surah>114||!Number.isFinite(t.duration)||t.duration<10||t.duration>240)return false;
  const key=t.reciter+':'+t.surah;
  if(seen.has(key))return false;
  seen.add(key);return true;
 });
}
export function createProgramHandler({gate,programme,alerts,notify}){
 return async req=>{
  const origin=req.headers.get('origin')||'';
  if(!sites.has(origin))return new Response(null,{status:403});
  const headers={'access-control-allow-origin':origin,'vary':'Origin','access-control-allow-methods':'POST, OPTIONS',
   'access-control-allow-headers':'apikey, authorization, content-type','cache-control':'no-store','content-type':'application/json'};
  const reply=(status,data={})=>new Response(JSON.stringify(data),{status,headers});
  if(req.method==='OPTIONS')return new Response(null,{headers,status:204});
  if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return reply(400);
  let b;
  try{
   const reader=req.body.getReader(),decoder=new TextDecoder();let bytes=0,body='';
   for(;;){const {done,value}=await reader.read();if(done)break;
    if((bytes+=value.length)>30000){await reader.cancel();return reply(413);}
    body+=decoder.decode(value,{stream:true});
   }
   b=JSON.parse(body+decoder.decode());
  }catch{return reply(400);}
  if(!valid(b))return reply(400);
  const catalogue=new URL(req.url).searchParams.get("catalogue");
  try{
   if(['start','stop','duration','shuffle'].includes(b.action)){
    const auth=req.headers.get('authorization')||'';
    if(!/^Bearer [A-Za-z0-9._-]{16,8192}$/.test(auth))return reply(403);
    const actor=await gate(auth,origin);
    if(!actor||actor.mfaRequired!==false||!(actor.owner===true&&actor.role==='owner'||actor.owner===false&&actor.role==='admin'))return reply(403);
   }
   if(b.action==='alerts')return await alerts(b)?reply(200,{enabled:b.enabled}):reply(403);
   // Temporarily keep nasheeds out of shared shows, including older clients' saved drafts.
   if(b.action==='shuffle'){
    const {now,live}=await programme('state',null,null);
    if(live?.id!==b.id||(live.revision??0)!==b.revision||live.vocals?.length||(!live.continuous&&!live.mixed))return reply(409);
    const change=shuffleTail(live.continuous?{...live,cursor:broadcastCursor(live)}:live,now,live.zone??b.zone);
    if(!change)return reply(409);
    const result=await programme('shuffle',b.id,{...change,revision:b.revision,hours:live.hours});
    if(result.conflict)return reply(409);
    return reply(200,await resolveDay(result,programme,catalogue));
   }
   const {hours,tracks}=b;
   const state=await programme(b.action,b.id??null,b.action==='start'?(b.continuous?{hours,continuous:true,mixed:true,curated:true,initialCatalogue:648,zone:b.zone,vocals:[]}:{hours,vocals:[],tracks,...(b.slots?{mixed:true}:{})}):b.action==='duration'?{hours,previousHours:b.previousHours}:null);
   if(state.conflict)return reply(409);
   if(b.action==='start'&&state.live)notify(state.live.id);
   return reply(200,b.action==='headline'?state:await resolveDay(state,programme,catalogue));
  }catch{return reply(503);}
 };
}
