import postgres from 'npm:postgres@3.4.9';
import * as kit from 'npm:livekit-server-sdk@2.19.1';
import {validate,access,execute} from './studio.mjs';
import {voiceToken} from './media.mjs';
const sql=postgres(Deno.env.get('SUPABASE_DB_URL')!,{max:2,prepare:false,idle_timeout:15,connect_timeout:6});
const gate=async(authorization:string,origin:string)=>{
 const response=await fetch('https://kbltwszfvphgbxdbczsb.supabase.co/functions/v1/staff-cabinet',{
  method:'POST',headers:{authorization,origin,'Content-Type':'application/json',apikey:'sb_publishable_D2OGfXHyZCN_DQJpR9LTNg_mOD03jnR'},
  body:JSON.stringify({action:'gate',args:{}}),redirect:'error',signal:AbortSignal.timeout(6000)
 });
 return response.ok?(await response.json()).data:null;
};

const sites=new Set(['https://skodytunez-maker.github.io','capacitor://localhost','http://localhost','https://localhost']);
const config={url:Deno.env.get('RADIO_LIVEKIT_URL')||'',key:Deno.env.get('RADIO_LIVEKIT_KEY')||'',secret:Deno.env.get('RADIO_LIVEKIT_SECRET')||''};
const media=!!(config.key&&config.secret&&/^wss:\/\/[a-z\d-]+\.livekit\.cloud$/.test(config.url));
const rooms=media?new kit.RoomServiceClient(config.url.replace('wss:','https:'),config.key,config.secret,{requestTimeout:5}):null;
Deno.serve(async req=>{
  const origin=req.headers.get('origin')||'';
  if(!sites.has(origin))return new Response(null,{status:403});
  const headers={'access-control-allow-origin':origin,'vary':'Origin','access-control-allow-methods':'POST, OPTIONS',
   'access-control-allow-headers':'apikey, authorization, content-type','cache-control':'no-store','content-type':'application/json'};
  const reply=(status:number,data:unknown={})=>new Response(JSON.stringify(data),{status,headers});
  if(req.method==='OPTIONS')return new Response(null,{headers,status:204});
  if(!req.body||req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return reply(400);
  let b;
  try{
   const reader=req.body.getReader(),decoder=new TextDecoder();let bytes=0,body='';
   for(;;){const {done,value}=await reader.read();if(done)break;
    if((bytes+=value.length)>4096){await reader.cancel();return reply(413);}
    body+=decoder.decode(value,{stream:true});
   }
   b=JSON.parse(body+decoder.decode());
  }catch{return reply(400);}
  if(!validate(b))return reply(400);
  try{
   const kind=access(b.action);
   const auth=req.headers.get('authorization')||'';
   let account=null;
   if(kind==='staff'){
    if(!/^Bearer [A-Za-z0-9._-]{16,8192}$/.test(auth))return reply(403);
    const actor=await gate(auth,origin);
    if(!actor||actor.mfaRequired!==false||!(actor.owner===true&&actor.role==='owner'||actor.owner===false&&actor.role==='admin'))return reply(403);
   }
   if(kind==='account'){
    if(!/^Bearer [A-Za-z0-9._-]{16,8192}$/.test(auth))return reply(401);
    const response=await fetch(Deno.env.get('SUPABASE_URL')!+'/auth/v1/user',{redirect:'error',headers:{
     authorization:auth,apikey:Deno.env.get('SUPABASE_ANON_KEY')!
    },signal:AbortSignal.timeout(6000)});
    if(!response.ok)return reply(401);
    const user=await response.json();
    if(!user.id||user.is_anonymous||!user.email_confirmed_at)return reply(401);
    account=user.id;
   }
   const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(b.id+':'+b.secret));
   const client=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
   const result=await sql.begin(async db=>execute(db,b,{account,client,media}));
   if(!result.state)return reply(200,result);
   const {state,drop}=result;
   if(rooms&&drop.room)await rooms.deleteRoom('radio-'+drop.room).catch(()=>{});
   else if(rooms&&drop.caller&&state.room)await rooms.removeParticipant('radio-'+state.room,drop.caller).catch(()=>{});
   if(state.grant){
    const token=await voiceToken(kit,config,state.room,state.grant);
    delete state.grant;
    return reply(200,{...state,token,url:config.url});
   }
   return reply(200,state);
  }catch{return reply(503);}
});
