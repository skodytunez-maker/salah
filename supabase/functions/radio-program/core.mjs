const sites=new Set(['https://skodytunez-maker.github.io','capacitor://localhost','http://localhost','https://localhost']);
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const keys=(obj,allowed)=>!!obj&&typeof obj==='object'&&Object.keys(obj).every(k=>allowed.includes(k));
function valid(b){
 if(!b)return false;
 if(b.action==='state'||b.action==='headline')return keys(b,['action']);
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
  if(!keys(t,['reciter','surah','duration'])||typeof t.reciter!=='string'||!/^[a-zA-Z0-9_.-]{1,90}$/.test(t.reciter)||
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
  try{
   if(['start','stop','duration'].includes(b.action)){
    const auth=req.headers.get('authorization')||'';
    if(!/^Bearer [A-Za-z0-9._-]{16,8192}$/.test(auth))return reply(403);
    const actor=await gate(auth,origin);
    if(!actor||actor.mfaRequired!==false||!(actor.owner===true&&actor.role==='owner'||actor.owner===false&&actor.role==='admin'))return reply(403);
   }
   if(b.action==='alerts')return await alerts(b)?reply(200,{enabled:b.enabled}):reply(403);
   // Temporarily keep nasheeds out of shared shows, including older clients' saved drafts.
   const {hours,tracks}=b;
   const state=await programme(b.action,b.id??null,b.action==='start'?{hours,vocals:[],tracks}:b.action==='duration'?{hours,previousHours:b.previousHours}:null);
   if(state.conflict)return reply(409);
   if(b.action==='start'&&state.live)notify(state.live.id);
   return reply(200,state);
  }catch{return reply(503);}
 };
}
