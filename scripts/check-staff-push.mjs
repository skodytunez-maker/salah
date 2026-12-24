import assert from 'node:assert/strict';
import vm from 'node:vm';
import{readFile}from 'node:fs/promises';
import{createStaffPushClient}from '../dist/js/staff-push-core.js';
import{staffPushEvent,dispatchStaffPush}from '../supabase/functions/background-reminders/staff-push.mjs';
import{notification}from '../supabase/functions/background-reminders/core.mjs';
import{validateAction}from '../supabase/functions/staff-cabinet/core.mjs';
const user=crypto.randomUUID(),other=crypto.randomUUID(),device=crypto.randomUUID(),room=crypto.randomUUID(),message=crypto.randomUUID(),now=Date.now();
// The app starts a background refresh even with no signed-in staff account.
{
 let who=null,fail=true,clears=0,requests=0,lateFailure;
 const probe=createStaffPushClient({getUserId:()=>who,platform:'web',
  provider:{enable:async()=>({subscription:{endpoint:'fixture'}})},readDevice:()=>device,writeDevice:()=>true,
  request:async()=>{requests++;return {enabled:true};},
  workerAccount:async id=>{
   if(id===null)clears++;
   if(fail==='delay')await new Promise((_,reject)=>{lateFailure=reject;});
   else if(fail)throw new DOMException('Registration unavailable','SecurityError');
  }});
 const blocked=await probe.refresh();
 assert.equal(blocked.enabled,false);assert.equal(blocked.supported,false);
 fail=false;assert.equal((await probe.refresh()).supported,true);
 assert.equal(clears,2);assert.equal(requests,0);
 fail='delay';const stale=probe.refresh();who=user;fail=false;
 assert.equal((await probe.refresh()).enabled,true);
 lateFailure(Error('late worker timeout'));assert.equal((await stale).enabled,true);
 fail=true;await assert.rejects(probe.enable(),/Registration unavailable/);
 assert.equal(requests,1,'no registration without worker acknowledgement');
}
let actor=user,prompts=0,enabled=false,calls=[],markers=[],ids=new Map(),hold=null;
const provider={prepare:async()=>{},enable:()=>{prompts++;return Promise.resolve({subscription:{endpoint:'fixture'}});},registration:async()=>({subscription:{endpoint:'fixture'}})};
const client=createStaffPushClient({getUserId:()=>actor,platform:'web',provider,readDevice:u=>ids.get(u),writeDevice:(u,id)=>{ids.set(u,id);return true;},workerAccount:async u=>markers.push(u),request:async(action,args)=>{calls.push({action,args});if(hold)await hold;if(action==='chat.push.status')return{enabled,reason:enabled?'':'user'};enabled=action==='chat.push.register';return{enabled};}});
await client.refresh({renew:true});assert.equal(prompts,0);assert.equal(calls.length,0,'no device means no startup enrollment');
const enabling=client.enable();assert.equal(prompts,1,'permission starts synchronously in user gesture');await enabling;assert.equal(enabled,true);assert.equal(calls[0].args.account,user);assert.equal(markers.at(-1),user);
await client.refresh({renew:true});assert.equal(prompts,1);assert.equal(calls.at(-1).args.renew,true);
await client.disable();assert.equal(enabled,false);assert.equal(markers.at(-1),null);const saves=calls.filter(x=>x.action==='chat.push.register').length;await client.refresh({renew:true});assert.equal(calls.filter(x=>x.action==='chat.push.register').length,saves,'disabled device cannot auto-enable');
let release;hold=new Promise(r=>release=r);const refreshing=client.refresh({renew:true});await new Promise(r=>setImmediate(r));actor=other;const changed=client.refresh();release();await Promise.all([refreshing,changed]);assert.equal(markers.at(-1),null);hold=null;client.stop();
let permissionRelease,saveAfterLogout=0,current=user;const late=createStaffPushClient({getUserId:()=>current,platform:'web',provider:{enable:()=>new Promise(r=>permissionRelease=r)},readDevice:()=>device,writeDevice:()=>true,workerAccount:async()=>{},request:async()=>{saveAfterLogout++;return{enabled:true};}});const lateEnable=late.enable();current=null;permissionRelease({subscription:{}});await assert.rejects(lateEnable,/Аккаунт изменился/);assert.equal(saveAfterLogout,0);late.stop();
let nativeEnabled=false,nativePrompt=0;const native=createStaffPushClient({getUserId:()=>user,platform:'android',provider:{status:async()=>({staffMessages:true,staffEnabled:nativeEnabled}),registration:async()=>({device,token:'x'.repeat(160)}),enable:async()=>{nativePrompt++;nativeEnabled=true;return{device,token:'x'.repeat(160)};},disable:async()=>nativeEnabled=false},readDevice:()=>device,writeDevice:()=>true,request:async(a)=>({enabled:a!=='chat.push.remove',reason:''})});await native.refresh();assert.equal(nativePrompt,0);await native.enable();assert.equal(nativePrompt,1);await native.disable();assert.equal(nativeEnabled,false);
const key=Buffer.concat([Buffer.from([4]),Buffer.alloc(64)]).toString('base64url'),auth=Buffer.alloc(16).toString('base64url'),sub={endpoint:'https://web.push.apple.com/fixture',keys:{p256dh:key,auth}};
assert.equal(validateAction('chat.push.register',{device,account:user,platform:'web',subscription:sub}).subscription.endpoint,sub.endpoint);
for(const endpoint of ['https://127.0.0.1/a','https://web.push.apple.com.evil.test/a','http://fcm.googleapis.com/a','https://u:p@web.push.apple.com/a'])assert.throws(()=>validateAction('chat.push.register',{device,account:user,platform:'web',subscription:{...sub,endpoint}}));
assert.throws(()=>validateAction('chat.push.status',{device,userId:other}));assert.throws(()=>validateAction('chat.push.register',{device,account:user,platform:'web',subscription:sub,token:'x'.repeat(160)}));
const row={id:device,user_id:user,platform:'web',message_id:message,room_id:room,at:now-1000,body:'secret',author_name:'secret'},event=staffPushEvent(row,now),payload=notification(event,now);assert.equal(payload.body,'Новое сообщение команды');assert.equal(payload.url,'#staff?room='+room);assert.equal(payload.user,user);assert.ok(!JSON.stringify(payload).includes('secret'));assert.equal(staffPushEvent({...row,at:now+1},now),null);assert.equal(staffPushEvent({...row,at:now-86400000},now),null);
const deliveries=new Map();let active=true,sent=0,expired=0,readDuringClaim=false;const db={staffPushEvents:async()=>[row],staffPushActive:async()=>active,staffPushClaim:async(id,m)=>{if(deliveries.get(m)==='sent')return false;if(readDuringClaim)active=false;deliveries.set(m,'sending');return true;},staffPushComplete:async(id,m,state)=>deliveries.set(m,state),staffPushExpire:async()=>expired++};
const dispatch=send=>dispatchStaffPush({db,send,sender:null,clock:()=>now});assert.equal(await dispatch(async()=>{sent++;return'sent';}),1);assert.equal(await dispatch(async()=>{sent++;return'sent';}),0);assert.equal(sent,1);
deliveries.clear();readDuringClaim=true;assert.equal(await dispatch(async()=>{throw Error('must not send read message');}),0);assert.equal(deliveries.get(message),'expired');readDuringClaim=false;active=true;deliveries.clear();await dispatch(async()=>{throw Error('transport failure');});assert.equal(deliveries.get(message),'retry');await dispatch(async()=> 'expired');assert.equal(expired,1);
let nativeQuery=0;assert.equal(await dispatchStaffPush({db:{...db,staffPushEvents:async()=>[{...row,platform:'android'}],staffPushClaim:async()=>{nativeQuery++;return true;}},send:async()=>{throw Error('wrong transport');},sender:null,clock:()=>now}),0);assert.equal(nativeQuery,0,'unconfigured Firebase cannot consume deliveries');
const handlers={},cacheData=new Map(),shows=[],posts=[],opened=[];let windows=[];
const self={registration:{scope:'https://fixture.invalid/salah/',showNotification:async(title,options)=>shows.push({title,...options})},location:{origin:'https://fixture.invalid'},clients:{matchAll:async()=>windows,openWindow:async url=>opened.push(url)},addEventListener:(name,fn)=>handlers[name]=fn};
const cache={match:async key=>cacheData.get(String(key))?.clone(),put:async(key,value)=>cacheData.set(String(key),value.clone()),delete:async key=>cacheData.delete(String(key))};
vm.runInNewContext(await readFile(new URL('../dist/sw.js',import.meta.url),'utf8'),{self,caches:{open:async()=>cache},URL,Response,Request,Headers,Date,Number,Map,Set,Promise,Intl,console,setTimeout,clearTimeout,fetch:()=>{throw Error('no network permitted');}});
async function emit(name,data){let waiting=Promise.resolve();handlers[name]({...data,waitUntil:p=>waiting=p});await waiting;}
const marker=u=>emit('message',{source:{url:'https://fixture.invalid/salah/'},data:{type:'SALAH_STAFF_ACCOUNT',user:u},ports:[{postMessage:x=>posts.push(x)}]});
await marker(user);assert.equal(posts.at(-1).ok,true);
await emit('push',{data:{json:()=>({...payload,body:'SECRET BODY'})}});assert.equal(shows.length,1,'closed app still displays notification');assert.equal(shows[0].body,'Новое сообщение команды');assert.ok(!JSON.stringify(shows[0]).includes('SECRET'));
await emit('notificationclick',{notification:{data:shows[0].data,close(){}}});assert.equal(opened.at(-1),'https://fixture.invalid/salah/#staff?room='+room);
windows=[{url:'https://fixture.invalid/salah/#staff',focus:async()=>posts.push('focus'),postMessage:x=>posts.push(x),navigate:()=>{throw Error('must preserve existing draft');}}];await emit('notificationclick',{notification:{data:shows[0].data,close(){}}});assert.equal(posts.at(-1).type,'SALAH_STAFF_OPEN');assert.equal(posts.at(-1).room,room);
await emit('push',{data:{json:()=>({...payload,user:other})}});await emit('push',{data:{json:()=>({...payload,expiresAt:now-1})}});assert.equal(shows.length,1);
await marker(null);await emit('push',{data:{json:()=>payload}});await emit('notificationclick',{notification:{data:shows[0].data,close(){}}});assert.equal(shows.length,1);assert.equal(opened.length,1);
await emit('message',{source:{url:'https://evil.invalid/salah/'},data:{type:'SALAH_STAFF_ACCOUNT',user},ports:[]});await emit('push',{data:{json:()=>payload}});assert.equal(shows.length,1,'foreign client cannot enroll worker account');
await emit('push',{data:{json:()=>({kind:'support',body:'Откройте сообщения',expiresAt:Date.now()+10000,url:'#support?thread='+room})}});assert.equal(shows.at(-1).data.url,'#support?thread='+room,'existing support route preserved');
console.log('PASS staff push: explicit per-device permission, account-race protection, private payload, server rechecks, retries/dedupe, closed-app worker display, safe chat tap and existing support notifications');
