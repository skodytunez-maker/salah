// Keep the same endpoint allowlist as background-reminders/core.mjs without bundling unrelated dispatchers.
export const PUSH_ORIGIN='https://skodytunez-maker.github.io';
export const PUBLIC_APP=PUSH_ORIGIN+'/salah/';
export class PushError extends Error {constructor(status,message){super(message);this.status=status;}}
const fail=(status,message)=>{throw new PushError(status,message);};
const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
export async function digest(value){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,'0')).join('');}
function base64Bytes(value,length){
 if(typeof value!=='string'||!/^[\w-]+$/.test(value)||value.length>100)fail(400,'Недопустимый ключ');
 let decoded;try{decoded=Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));}catch{fail(400,'Недопустимый ключ');}
 if(decoded.length!==length)fail(400,'Недопустимый ключ');return decoded;
}
export function subscription(value){
 if(!object(value)||typeof value.endpoint!=='string'||value.endpoint.length>4096)fail(400,'Недопустимый адрес доставки');
 let url;try{url=new URL(value.endpoint);}catch{fail(400,'Недопустимый адрес доставки');}
 const host=url.hostname;
 // Only official browser push gateways may receive a server request (SSRF guard).
 if(url.protocol!=='https:'||url.port&&url.port!=='443'||url.username||url.password||url.hash||!((host==='web.push.apple.com')||(host==='fcm.googleapis.com')||(host==='updates.push.services.mozilla.com')||(/^[a-z0-9-]+\.notify\.windows\.com$/.test(host))))fail(400,'Недопустимый адрес доставки');
 if(!object(value.keys)||base64Bytes(value.keys.p256dh,65)[0]!==4)fail(400,'Недопустимый ключ');base64Bytes(value.keys.auth,16);
 return {endpoint:url.href,keys:{p256dh:value.keys.p256dh,auth:value.keys.auth}};
}

export function notificationService(sql,webpush){
 async function alerts({id,token,enabled}){
  const hash=await digest(token);
  return sql.begin(async db=>{
   const [device]=await db`select enabled from salah_push_private.devices where id=${id}::uuid and token_hash=${hash} for update`;
   if(!device||enabled&&!device.enabled)return false;
   if(enabled)await db`insert into salah_radio_private.followers(device_id) values(${id}::uuid) on conflict do nothing`;
   else await db`delete from salah_radio_private.followers where device_id=${id}::uuid`;
   return true;
  });
 }
 async function dispatch(id){
  const [config]=await sql`select vapid from salah_push_private.config where id=1`;
  if(!config?.vapid)return;
  let cursor='00000000-0000-0000-0000-000000000000';
  for(;;){
   const devices=await sql`select d.id,d.subscription,d.preferences->>'language' as lang,b.starts
    from salah_radio_private.followers f join salah_push_private.devices d on d.id=f.device_id
    cross join salah_radio_private.broadcast b
    where b.id=${id}::uuid and b.ends>now() and b.starts>now()-interval '5 minutes'
     and d.id>${cursor}::uuid and d.enabled and d.subscription is not null order by d.id limit 10`;
   if(!devices.length)return;
   await Promise.allSettled(devices.map(async d=>{
    const expiresAt=new Date(d.starts).getTime()+300000;
    const TTL=Math.floor((expiresAt-Date.now())/1000);
    if(TTL<=0)return;
    await webpush.sendNotification(subscription(d.subscription),JSON.stringify({kind:'radio-start',id,expiresAt,lang:d.lang}),
     {vapidDetails:{subject:PUBLIC_APP,publicKey:config.vapid.publicKey,privateKey:config.vapid.privateKey},TTL,urgency:'normal',timeout:8000});
   }));
   cursor=devices[devices.length-1].id;
  }
 }
 return {alerts,dispatch};
}
