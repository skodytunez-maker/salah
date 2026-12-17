import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs/promises';
const handlers={},cacheData=new Map(),shows=[],opened=[],navigated=[];
let windows=[];const self={registration:{scope:'https://fixture.invalid/salah/',showNotification:async(title,options)=>shows.push({title,...options})},location:{origin:'https://fixture.invalid'},clients:{matchAll:async()=>windows,openWindow:async url=>opened.push(url)},addEventListener:(name,fn)=>handlers[name]=fn};
const cache={match:async key=>cacheData.get(String(key))?.clone(),put:async(key,value)=>cacheData.set(String(key),value.clone()),delete:async key=>cacheData.delete(String(key))};
vm.runInNewContext(await fs.readFile(new URL('../dist/sw.js',import.meta.url),'utf8'),{self,caches:{open:async()=>cache},URL,Response,Request,Headers,Date,Number,Map,Set,Promise,Intl,console,setTimeout,clearTimeout,fetch:()=>{throw Error('no network');}});
async function emit(name,data){let waiting=Promise.resolve();handlers[name]({...data,waitUntil:p=>waiting=p});await waiting;}
const payload={kind:'quran-morning',at:Date.now(),expiresAt:Date.now()+120000,title:'Ежедневное напоминание',body:'Послушайте Коран хотя бы минуту, чтобы сохранить ударную серию.',tag:'salah-push-quran-morning-2026-12-17'};
const push=async (patch={})=>emit('push',{data:{json:()=>({...payload,...patch})}});
const set=async marker=>cache.put('https://fixture.invalid/salah/morning-state',new Response(JSON.stringify(marker)));
await set({heardDay:'2026-12-17'});await push();
await set({disabled:true});await push();
await set({heardDay:'2026-12-16'});await push({expiresAt:Date.now()-1});
assert.equal(shows.length,0);
await push();
assert.equal(shows.length,1);assert.equal(shows[0].title,payload.title);assert.equal(shows[0].body,payload.body);
await emit('notificationclick',{notification:{data:shows[0].data,close(){}}});
assert.equal(opened[0],'https://fixture.invalid/salah/#quran?view=reciters');
console.log('PASS morning web push, local listening day, disable, expiry, tap');
