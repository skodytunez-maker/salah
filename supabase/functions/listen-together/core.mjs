// The project has no exposed PostgREST schemas. Keep the existing RPC private.
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Content-Type':'application/json','X-Content-Type-Options':'nosniff'};
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
const actions=new Set(['status','start','preview','join','pulse','leave','decline','invite','forget','renew','ask','accept','dismiss']);
function valid(p){
 if(!actions.has(p?.op)||!uuid(p.device))return false;
 if(p.circle!=null&&typeof p.circle!=='boolean')return false;
 if(['ask','accept','dismiss'].includes(p.op)&&(!p.circle||!uuid(p.room)||!uuid(p.member)))return false;
 if(p.room!=null&&!uuid(p.room))return false;
 if(['join','preview','leave','pulse','decline','invite','renew'].includes(p.op)&&!uuid(p.room))return false;
 if(['invite','forget'].includes(p.op)&&!uuid(p.contact))return false;
 if(p.op==='start'&&!['quran','radio'].includes(p.source))return false;
 if(['leave','pulse'].includes(p.op)&&(!Number.isSafeInteger(p.ms)||p.ms<0))return false;
 return (p.paused==null||typeof p.paused==='boolean')&&(p.save==null||typeof p.save==='boolean')&&
  (p.nick==null||typeof p.nick==='string')&&(p.zone==null||typeof p.zone==='string');
}

async function verified(bearer,url,key,request){
 if(!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/i.test(bearer))return null;
 const res=await request(url+'/auth/v1/user',{headers:{apikey:key,Authorization:bearer},redirect:'error',signal:AbortSignal.timeout(5000)});
 if(!res.ok){
  if(res.status>=500||res.status===429)throw Error('auth unavailable');
  return null;
 }
 const user=await res.json();
 if(!uuid(user.id)||!user.email_confirmed_at||user.is_anonymous===true)return null;
 // Only read claims after Auth has validated this exact bearer.
 try{
  const claims=JSON.parse(atob(bearer.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
  if(claims.sub===user.id&&uuid(claims.session_id))return {id:user.id,session:claims.session_id};
 }catch{}
 return null;
}

export function createTogetherHandler({sql,url,key,request=fetch}){
 return async req=>{
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return reply({error:'method'},405);
  if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return reply({error:'type'},415);
  if(Number(req.headers.get('content-length'))>4096)return reply({error:'size'},413);
  let p;
  try{
   const reader=req.body.getReader(),decoder=new TextDecoder();
   let size=0,raw='';
   for(;;){
    const {value,done}=await reader.read();
    if(done)break;
    if((size+=value.byteLength)>4096){await reader.cancel();return reply({error:'size'},413);}
    raw+=decoder.decode(value,{stream:true});
   }
   p=JSON.parse(raw+decoder.decode()).payload;
   if(!valid(p)||raw.includes('\\u0000'))throw Error('invalid');
  }catch{return reply({error:'invalid'},400);}
  try{
   const user=await verified(req.headers.get('authorization')||'',url,key,request);
   if(!user)return reply({error:'session'},401);
   const result=await sql.begin(async tx=>{
    const [active]=await tx`select 1 from auth.sessions s join auth.users u on u.id=s.user_id
      where s.id=${user.session}::uuid and s.user_id=${user.id}::uuid
      and (s.not_after is null or s.not_after>now()) and (u.banned_until is null or u.banned_until<=now())`;
    if(!active)return null;
    // Do not leak account identity or role across pooled connections.
    await tx`set local role authenticated`;
    await tx`select set_config('request.jwt.claim.sub',${user.id},true)`;
    const [row]=await tx`select public.salah_listen_together(${JSON.stringify(p)}::text::jsonb) as result`;
    return row.result;
   });
   return result?reply(result):reply({error:'session'},401);
  }catch{return reply({error:'unavailable'},503);}
 };
}
