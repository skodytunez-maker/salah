// No profile, public listener ID or per-listener list is returned to the client.
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Content-Type':'application/json','X-Content-Type-Options':'nosniff'};
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
const topics=['radio','together','close','khutbah','ajr'],emojis=['❤️','👍','🤲','😍','👏'];
const uuid=s=>typeof s==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(s);
export function createNewsHandler({sql,url,key,request=fetch}){
 return async req=>{
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return reply({error:'method'},405);
  if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return reply({error:'type'},415);
  let p;
  try{
   const reader=req.body.getReader(),decoder=new TextDecoder();
   let size=0,raw='';
   for(;;){
    const {value,done}=await reader.read();if(done)break;
    if((size+=value.byteLength)>1024){await reader.cancel();return reply({error:'size'},413)}
    raw+=decoder.decode(value,{stream:true});
   }
   p=JSON.parse(raw+decoder.decode());
   if(p?.edition!==627||!(p.action==='read'||(p.action==='set'&&topics.includes(p.topic)&&(p.emoji===null||emojis.includes(p.emoji)))))throw Error();
  }catch{return reply({error:'invalid'},400)}
  const bearer=req.headers.get('authorization')||'';
  if(!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/i.test(bearer))return reply({error:'session'},401);
  try{
   const res=await request(url+'/auth/v1/user',{headers:{apikey:key,Authorization:bearer},redirect:'error',signal:AbortSignal.timeout(5000)});
   if(!res.ok)return reply({error:'auth'},res.status>=500||res.status===429?503:401);
   const user=await res.json();
   if(!uuid(user.id)||!user.email_confirmed_at||user.is_anonymous)return reply({error:'session'},401);
   let claims;
   try{claims=JSON.parse(atob(bearer.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))}catch{}
   if(claims?.sub!==user.id||!uuid(claims.session_id))return reply({error:'session'},401);
   const rows=await sql.begin(async tx=>{
    const [active]=await tx`select 1 from auth.sessions s join auth.users u on u.id=s.user_id
      where s.id=${claims.session_id}::uuid and s.user_id=${user.id}::uuid
      and (s.not_after is null or s.not_after>now()) and (u.banned_until is null or u.banned_until<=now())`;
    if(!active)return null;
    if(p.action==='set'){
     if(p.emoji===null)await tx`delete from salah_news_private.reactions
      where edition=${p.edition} and topic=${p.topic} and listener=${user.id}::uuid`;
     else await tx`insert into salah_news_private.reactions as r(edition,topic,listener,emoji)
      values(${p.edition},${p.topic},${user.id}::uuid,${p.emoji})
      on conflict (edition,topic,listener) do update set emoji=excluded.emoji where r.emoji<>excluded.emoji`;
    }
    return tx`select topic,emoji,count(*)::int as n,bool_or(listener=${user.id}::uuid) as mine
     from salah_news_private.reactions where edition=${p.edition} group by topic,emoji`;
   });
   return rows?reply({rows}):reply({error:'session'},401);
  }catch{return reply({error:'unavailable'},503)}
 };
}
