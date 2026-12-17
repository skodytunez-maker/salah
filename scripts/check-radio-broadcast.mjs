import {PGlite} from '../tests/staff/node_modules/@electric-sql/pglite/dist/index.js';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createProgramHandler} from '../supabase/functions/radio-program/core.mjs';
import {mountBroadcast,watchRadioHome,prepareRadioState} from '../dist/js/radio-broadcast.js';
import {mountStudio} from '../dist/js/radio-studio.js';
import {mountRadioStation} from '../dist/js/radio-station.js';
import {setInterfaceLanguage} from '../dist/js/i18n.js';
import vm from 'node:vm';
import {notificationService} from '../supabase/functions/radio-program/notifications.mjs';
setInterfaceLanguage('ru');
const db=new PGlite();
await db.exec('create role anon;create role authenticated;create schema salah_radio_private;create schema salah_push_private;create table salah_push_private.devices(id uuid primary key);');
await db.exec(await readFile(new URL('../supabase/migrations/20261216054000_radio_program.sql',import.meta.url),'utf8'));
await db.exec('set role anon');
await assert.rejects(db.query('select * from salah_radio_private.broadcast'),/permission denied/);
await db.exec('reset role');
let role='owner',mfaRequired=false;
// Exercise the real edge query, including postgres.js JSON parameter encoding.
const entry=await readFile(new URL('../supabase/functions/radio-program/index.ts',import.meta.url),'utf8');
const query=entry.split('await sql'+String.fromCharCode(96))[1].split(String.fromCharCode(96))[0];
let param=0;
const statement=query.replace(/[$][{][^}]+[}]/g,()=>'$'+(++param));
assert.equal(param,3);
const encoded=JSON.stringify({hours:3,tracks:[]});
await assert.rejects(db.query('select salah_radio_private.programme($1,$2,$3::jsonb)',['start',null,JSON.stringify(encoded)]),/null value in column "ends"/);
const notices=[],programme=async(action,id,plan)=>{
 const serialized=plan?JSON.stringify(plan):null;
 const bound=serialized&&statement.includes('$3::jsonb')?JSON.stringify(serialized):serialized;
 return (await db.query(statement,[action,id,bound])).rows[0].result;
};
const handler=createProgramHandler({gate:async()=>({role,owner:role==='owner',mfaRequired}),programme,alerts:b=>b.token==='a'.repeat(64),notify:id=>notices.push(id)});
const post=(body,auth=true)=>handler(new Request('https://example.test',{method:'POST',headers:{origin:'https://skodytunez-maker.github.io','content-type':'application/json',authorization:auth?'Bearer '+ 'x'.repeat(30):''},body:JSON.stringify(body)}));
const request=async b=>{const res=await post(b);assert.equal(res.status,200);return res.json();};
const item={reciter:'ar.alafasycontinuous',duration:44,surah:114};
const plan={action:'start',hours:24,vocals:['ya-mannan'],tracks:[item]};
assert.equal((await post(plan,false)).status,403);
role='teacher';assert.equal((await post(plan)).status,403);
role='admin';mfaRequired=true;assert.equal((await post(plan)).status,403);mfaRequired=false;
for(const patch of [{hours:1},{hours:25},{tracks:[]},{tracks:[{...item,url:'file:///x'}]},{vocals:['local']},{tracks:[item,item]}])assert.equal((await post({...plan,...patch})).status,400);
const device={action:'alerts',id:crypto.randomUUID(),token:'a'.repeat(64),enabled:true};
assert.equal((await post({...device,token:'b'.repeat(64)})).status,403);
assert.equal((await request(device)).enabled,true);
for(const hours of [3,6,12,24]){
 const results=await Promise.all([post({...plan,hours}),post({...plan,hours})]);
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
 const {live}=await request({action:'state'});
 assert.deepEqual(live.vocals,[],'A saved nasheed from an older client cannot enter a shared broadcast');
 assert.deepEqual(live.tracks,[item]);
 assert.equal(live.endsAt-live.startedAt,hours*3600000);
 assert.equal(notices.at(-1),live.id);
 assert.equal((await post({action:'stop',id:crypto.randomUUID()})).status,409);
 assert.ok(!(await request({action:'headline'})).live.tracks);
 assert.equal((await request({action:'stop',id:live.id})).live,null);
}
assert.equal(notices.length,4);
const {live:show}=await request(plan);
const resize={action:'duration',id:show.id,previousHours:24,hours:6};
assert.equal((await post(resize,false)).status,403);
role='teacher';assert.equal((await post(resize)).status,403);
role='admin';mfaRequired=true;assert.equal((await post(resize)).status,403);mfaRequired=false;
assert.equal((await post({...resize,hours:1})).status,400);
assert.equal((await post({...resize,id:crypto.randomUUID()})).status,409);
const {live:shorter}=await request(resize);
assert.equal(shorter.startedAt,show.startedAt);
assert.equal(shorter.id,show.id);assert.equal(shorter.endsAt,show.startedAt+21600000);
assert.deepEqual(shorter.tracks,show.tracks);assert.deepEqual(shorter.vocals,show.vocals);
assert.equal((await post({...resize,hours:12})).status,409);
await db.exec("update salah_radio_private.broadcast set starts=starts-interval '4 hours',ends=ends-interval '4 hours'");
assert.equal((await post({...resize,previousHours:6,hours:3})).status,409);
assert.equal((await request({...resize,previousHours:6,hours:12})).live.hours,12);
assert.equal(notices.length,5);
await db.exec("update salah_radio_private.broadcast set starts=starts-interval '25 hours',ends=ends-interval '25 hours'");
assert.equal((await request({action:'state'})).live,null);
assert.equal((await post({...resize,previousHours:12,hours:24})).status,409);
const win=new Window(),doc=win.document;
globalThis.document=doc;
const flush=()=>new Promise(resolve=>setTimeout(resolve,30));
const root=doc.createElement('main');doc.body.append(root);
const find=s=>root.querySelector(s),heard=[];
let player,starts=0,time=0;
const duration=src=>({part1:15,part2:25,second:42.5,sample:item.duration})[src]||
 (src.endsWith('opening.mp3')?4.833:/station(?:-[a-z]+)?\.mp3$/.test(src)?2.403:154.802);
const audio=()=>({currentTime:0,pause(){this.paused=true;},removeAttribute(){},load(){this.currentTime=0;},
 play(){
  player=this;heard.push(this.src);this.paused=false;this.duration=duration(this.src);
  this.onloadedmetadata?.();this.onplaying();return Promise.resolve();
 }});
function finish(el=player){
 time+=Math.round((el.duration-el.currentTime)*1000);
 el.currentTime=el.duration;el.onended();
}
const restoreTracks=list=>list.map(t=>({...t,kind:'quran',src:'sample',title:'Ан-Нас',artist:'Мишари'}));
function mount(staff,send=request,opening=null,restore=restoreTracks){
 time=0;
 root.innerHTML='<div class="radio-pages"></div>';
 const station=mountRadioStation(root,{initial:staff?restoreTracks([item]):[],host:{voice:()=>'warm',stop(){}},allowed:()=>true,readClock:()=>({}),createAudio:audio,listener:!staff,now:()=>time});
 const broadcast=mountBroadcast(root,{opening,studioFactory:()=>null,station,staff,allowed:()=>true,restoreTracks:restore,request:async b=>{
  if(b.action==='start')starts++;
  const result=await send(b);
  // Keep the database fixture and the synthetic player clock in lockstep.
  return send===request&&result.live?{...result,now:result.live.startedAt+time}:result;
 }});
 return ()=>{broadcast.dispose();station.dispose();};
}
{
 let reads=0;
 const close=mount(false,async b=>{
  assert.equal(b.action,'state');reads++;
  return {now:12000,live:{id:'retry',startedAt:1000,endsAt:300000,vocals:[],tracks:[item]}};
 },null,rows=>reads===1?[]:restoreTracks(rows));
 await flush();
 const retry=find('[data-rb-retry]');
 assert.equal(retry.hidden,false);
 assert.doesNotMatch(find('[data-heading]').textContent,/Открываем/);
 retry.click();retry.click();await flush();
 assert.equal(reads,2);assert.equal(retry.hidden,true);
 assert.equal(find('[data-rb-status]').textContent,'');
 assert.ok(find('.rs-broadcast.on-air'));close();
}
let firstReads=0;
const readFirst=async b=>{firstReads++;assert.equal(b.action,'state');return {now:12000,live:{id:'public',startedAt:1000,endsAt:300000,vocals:[],tracks:[item]}};};
const opening=prepareRadioState(win,readFirst);
const sample=await opening.result;
sample.at-=2000;
const closeFirst=mount(false,readFirst,opening);await flush();
assert.equal(firstReads,1);
find('[data-track=stream]').click();
assert.ok(player.currentTime>=8.167&&player.currentTime<9.167);
closeFirst();heard.length=0;
const pending=prepareRadioState(win,(_,signal)=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('cancelled')))));
pending.cancel();assert.equal((await pending.result).error.message,'cancelled');
let dispose=mount(true);await flush();
assert.ok(find('[data-hours="24"][aria-pressed=true]'));
find('[data-rs-preview]').click();
assert.match(heard.at(-1),/ya-mannan/);assert.equal(notices.length,5);
find('[data-rs-preview]').click();
assert.equal(find('[data-vocal-id]').disabled,true);
assert.equal(find('[data-vocal-id]').checked,false);
find('[data-hours="6"]').click();find('[data-vocal-id]').click();
dispose();dispose=mount(true);await flush();
assert.equal(find('[data-vocal-id]').checked,false);
assert.ok(find('[data-hours="6"][aria-pressed=true]'));
assert.ok(find('.rb-plan').open);
assert.ok(find('.rs-studio>.rb-listener-alerts [data-alerts]'));
const start=find('[data-broadcast]');start.click();start.click();await flush();
assert.equal(find('.rb-plan').open,false);
assert.ok(find('.rb-deck .rs-stream .rs-meter i'));
assert.ok(find('.rb-deck .rs-stream > .rs-panorama + .rs-song'));
assert.equal(find('.rs-panorama').childElementCount,0,'Keep text, bars and controls out of the picture');
assert.ok(find('.rs-dial summary .rs-mosque'));
assert.equal(find('.rs-dial .rs-meter'),null);
assert.equal(find('details.rs-dial').open,false);
assert.ok(find('.rs-dial summary [data-next]'));
find('.rs-dial').open=true;
assert.equal(root.querySelectorAll('.rs-dial [data-muezzin]').length,5);
find('.rs-dial').open=false;
assert.equal(find('.rb-deck .rb-plan,.rb-deck [data-broadcast]'),null);
assert.ok(find('.rs-stream').compareDocumentPosition(find('.rb-plan'))&4);
assert.equal(starts,1);assert.equal(notices.length,6);
assert.match(heard.at(-1),/opening\.mp3/);
finish();assert.equal(heard.at(-1),'sample');
finish();assert.equal(heard.at(-1),'sample');
const before=heard.length;
assert.ok(!find('[data-hours="12"]').disabled);
find('[data-hours="12"]').click();await flush();
assert.ok(find('[data-hours="12"][aria-pressed=true]'));
assert.match(find('[data-left]').textContent,/До конца эфира/);
assert.match(find('[data-left] bdi').textContent,/^11:59:1[12]$/);
find('[data-hours="6"]').click();await flush();
assert.ok(find('[data-hours="6"][aria-pressed=true]'));
assert.equal(heard.length,before);assert.equal(notices.length,6);
dispose();
const state=await request({action:'state'});
assert.equal(state.live.hours,6);assert.deepEqual(state.live.vocals,[]);
let count=heard.length;
dispose=mount(false);await flush();
assert.equal(heard.length,count);assert.equal(find('[data-broadcast]'),null);
find('[data-track=stream]').click();assert.match(heard.at(-1),/opening\.mp3/);
finish();assert.equal(heard.at(-1),'sample');
const current=player,playingCount=heard.length;
time+=41000;current.currentTime=41;
const lock=hidden=>{
 Object.defineProperty(doc,'hidden',{configurable:true,value:hidden});
 doc.dispatchEvent(new win.Event('visibilitychange'));
};
lock(true);lock(true);
assert.equal(typeof current.onended,'function','Locking a playing station must retain its live source');
assert.equal(current.currentTime,41);
assert.equal(heard.length,playingCount,'Lock must not restart the surah');
finish(current);
assert.equal(heard.length,playingCount+1,'Continue the programme while locked');
assert.equal(player,current,'Use the same media element');
lock(false);await flush();
assert.equal(heard.length,playingCount+1,'Unlock must not restart the programme');
assert.equal(find('[data-muezzin],[data-skip],[data-auto],[data-vocal],[data-upcoming],[data-host-voice],.rs-file,.rs-dial'),null);
assert.ok(find('.rs-live-player > .rs-panorama + .rs-song'));
assert.ok(find('[data-alerts]'));
assert.ok(root.lastElementChild.matches('.rb-listener-alerts'));
assert.ok(root.lastElementChild.querySelector('[data-alerts]'));
assert.doesNotMatch(find('.rs-stream').textContent,/1 \/ 1|Дальше/);
lock(true);current.paused=true;current.onpause();lock(false);await flush();
assert.equal(heard.length,playingCount+1,'A genuine native pause remains stopped');
assert.equal(find('[data-track=stream]').getAttribute('aria-pressed'),'false');
dispose();delete doc.hidden;
// A programme revision must be noticed even when the show ID is unchanged.
let songs=['ya-mannan'];
dispose=mount(false,async()=>({...state,now:state.live.startedAt+54000,live:{...state.live,vocals:songs}}));await flush();
find('[data-track=stream]').click();assert.match(heard.at(-1),/ya-mannan/);
const beforeRevision=heard.length;
songs=[];win.dispatchEvent(new win.Event('online'));await flush();
assert.equal(heard.at(-1),'sample','A removed nasheed cannot remain in the queue');
assert.equal(heard.length,beforeRevision+1);
win.dispatchEvent(new win.Event('online'));await flush();
assert.equal(heard.length,beforeRevision+1,'Identical polls must not reload the player');
dispose();
{
 const home=doc.createElement('div');root.append(home);
 home.innerHTML='<a class="home-radio-beacon"></a>';
 let info={now:900000,live:{id:'all-day',startedAt:1,endsAt:1000000,listeners:3}};
 const closeHome=watchRadioHome(home,async body=>{assert.deepEqual(body,{action:'headline'});return info;});
 await flush();
 const number=()=>home.querySelector('.radio-audience-count')?.lastElementChild.textContent;
 assert.equal(number(),'3','Show the audience long after the launch announcement expires');
 assert.equal(doc.querySelector('.rs-announcement'),null);
 const tick=async()=>{doc.dispatchEvent(new win.Event('visibilitychange'));await flush();};
 info.live.listeners=0;await tick();assert.equal(number(),'0');
 delete info.live.listeners;await tick();assert.equal(number(),undefined);
 info.live.listeners=14;await tick();assert.equal(number(),'14');
 info.live=null;await tick();assert.equal(number(),undefined);
 closeHome();home.remove();
}
const unwatch=watchRadioHome(root,request);await flush();
assert.equal(doc.querySelector('.rs-announcement').getAttribute('href'),'#radio?listen=1');unwatch();
const stop=watchRadioHome(root,request);await flush();
assert.equal(doc.querySelector('.rs-announcement'),null);stop();
dispose=mount(true,async()=>({...state,now:state.live.startedAt+4*3600000}));await flush();
assert.ok(find('[data-hours="3"]').disabled);
assert.ok(!find('[data-hours="12"]').disabled);
dispose();
dispose=mount(false,async()=>({...state,now:state.live.endsAt-100}));await flush();
assert.equal(find('[data-end]').hidden,false);
find('[data-track=stream]').click();lock(true);
await new Promise(r=>setTimeout(r,140));assert.equal(find('[data-end]').hidden,true);
assert.equal(find('.rs-stream').hidden,true,'An expired show never becomes a local playlist');
assert.equal(find('[data-track=stream]').disabled,true);
assert.equal(player.onended,null);
dispose();delete doc.hidden;
// A single cue is consumed after the complete multipart surah, never mid-verse.
root.innerHTML='<div class="radio-pages"></div>';
const startTime=100000;
time=startTime;
let voice='clear';
const desk=mountRadioStation(root,{initial:[],host:{voice:()=>voice,stop(){}},allowed:()=>true,readClock:()=>({}),now:()=>time,createAudio:audio});
const run={id:'one',elapsed:0,vocals:[],tracks:[{...restoreTracks([item])[0],duration:40,urls:['part1','part2']},{...restoreTracks([item])[0],duration:42.5,src:'second'}]};
desk.setBroadcast(run,true);
finish();assert.equal(player.src,'part1');
assert.equal(desk.audible('one'),false);
time+=1000;player.paused=false;player.currentTime=1;
assert.equal(desk.audible('other'),false);
assert.equal(desk.audible('one'),true);
assert.equal(desk.audible('one'),false,'stalled playback');
time+=1000;player.currentTime=2;player.muted=true;assert.equal(desk.audible('one'),false);
player.muted=false;player.paused=true;assert.equal(desk.audible('one'),false);
// The owner opens Programme during a live surah and comes back.
time+=3800;player.paused=false;player.currentTime=5.8;
const monitoring=player,monitorEnd=player.onended,monitorStarts=heard.length;
for(const tab of ['program','air','program','quiz','air']){
 desk.tab(tab);
 assert.equal(desk.listening(),true,'Live radio must continue on '+tab);
 assert.equal(player,monitoring);
 assert.equal(player.onended,monitorEnd);
 assert.equal(player.currentTime,5.8);
 assert.equal(heard.length,monitorStarts,'No restart on tab change');
}
desk.tab('program');
time+=1200;player.currentTime=7;
assert.equal(desk.audible('one'),true);
desk.queueIdent('other');assert.equal(desk.identPending(),false);
desk.queueIdent('one');desk.queueIdent('one');
assert.equal(player.src,'part1');
finish();assert.equal(player.src,'part2');
desk.tab('quiz');
finish();assert.match(player.src,/clear-station.mp3$/);
assert.equal(desk.identPending(),false);
finish();assert.equal(player.src,'second');
desk.tab('air');assert.ok(desk.listening());
// The first hourly cue falls after the second track, the next after
// the multipart one. Paused clients must follow the broadcast clock.
desk.toggleListening();time=startTime+3599500;desk.toggleListening();
assert.equal(player.src,'second');
finish();assert.match(player.src,/clear-station.mp3$/,'manual cue preserves hourly schedule');
finish();assert.equal(player.src,'part1');
desk.toggleListening();time=startTime+7190000;desk.toggleListening();
assert.equal(player.src,'part1');
desk.queueIdent('one');finish();assert.equal(player.src,'part2');finish();
assert.match(player.src,/clear-station-welcome\.mp3$/,'the second shared hourly ID wins over a simultaneous manual cue');
finish();assert.equal(player.src,'second','hourly and manual coalesce');
time+=22000;player.currentTime=22;voice='off';desk.queueIdent('one');assert.equal(desk.identPending(),false);
voice='clear';desk.queueIdent('one');assert.equal(desk.identPending(),true);
desk.setBroadcast({...run,id:'two'});assert.equal(desk.identPending(),false);
desk.tab('program');
desk.setBroadcast(null);
assert.equal(desk.listening(),false,'Ending the broadcast stops hidden playback');
desk.tab('air');assert.equal(desk.listening(),false);
desk.dispose();
console.log('PASS: ID between full surahs, hourly cadence, duplicate suppression, voice off, show isolation.');
// Hold the same server cue while audio loads, plays and ends locally.
root.innerHTML='<div class="radio-pages"></div>';
let issued=0,refresh,failed=false;
const fakeAudio={currentTime:0,pause(){},removeAttribute(){},load(){this.currentTime=0;},play(){this.duration=duration(this.src);this.onloadedmetadata?.();return Promise.resolve();}};
const control=mountRadioStation(root,{initial:[],host:{voice:()=>voice,stop(){}},allowed:()=>true,readClock:()=>({}),now:()=>time,createAudio:()=>fakeAudio});
control.setBroadcast(run,true);
fakeAudio.onplaying();finish(fakeAudio);fakeAudio.onplaying();
const set=win.setInterval;
win.setInterval=fn=>{refresh=fn;return 0;};
const panel=mountStudio(find('.radio-station'),{id:run.id,staff:true,station:control,allowed:()=>true,
 request:async b=>{
  if(failed)throw Error('offline');
  if(b.action==='ident')issued=time;
  return {ident:issued,media:true,room:null,queue:[],chat:true,messages:[],blocked:[]};
 }});
await flush();
const status=()=>find('[data-ident]').textContent;
find('[data-ident]').click();await flush();
assert.equal(status(),'Заставка в очереди');
finish(fakeAudio);fakeAudio.onplaying();
assert.equal(status(),'Заставка в очереди','part two is still Quran');
finish(fakeAudio);assert.equal(status(),'Загрузка заставки…');
const stale=fakeAudio.onplaying;
fakeAudio.onplaying();assert.equal(status(),'Заставка звучит');
fakeAudio.onwaiting();assert.equal(status(),'Загрузка заставки…');
fakeAudio.onplaying();await refresh();assert.equal(status(),'Заставка звучит');
failed=true;await refresh();
finish(fakeAudio);stale();assert.equal(status(),'Заставка прозвучала');
failed=false;await refresh();assert.equal(status(),'Заставка прозвучала');
assert.equal(find('[data-ident]').disabled,true);
issued=0;time+=20000;fakeAudio.currentTime+=20;await refresh();
assert.equal(status(),'Включить после суры');assert.equal(find('[data-ident]').disabled,false);
find('[data-ident]').click();await flush();
finish(fakeAudio);fakeAudio.onerror();assert.equal(status(),'Команда отправлена','do not claim a failed playback completed');
issued=0;time+=20000;await refresh();
voice='off';find('[data-ident]').click();await flush();
assert.equal(status(),'Команда отправлена');
panel.dispose();control.dispose();win.setInterval=set;
console.log('PASS: studio cue status follows real player events across buffering, stale callbacks, sync failure, cooldown and muted voice.');
let attempts=0,reads=0;
dispose=mount(true,async b=>{
 if(b.action==='start'){attempts++;throw Object.assign(Error('server'),{status:503});}
 reads++;return {now:Date.now(),live:null};
});
await flush();find('[data-broadcast]').click();await flush();
assert.ok(find('[data-broadcast]').disabled);
await new Promise(r=>setTimeout(r,750));
assert.equal(attempts,1);assert.equal(reads,2);
assert.match(find('[data-rb-status]').textContent,/сервере/);
assert.equal(find('[data-broadcast]').disabled,false);dispose();
await win.happyDOM.close();
// Exercise the same tagged SQL and payload as the Edge Function. No network.
await db.exec("alter table salah_push_private.devices add column token_hash text,add column enabled boolean,add column preferences jsonb,add column subscription jsonb;create table salah_push_private.config (id integer,vapid jsonb);insert into salah_push_private.config values (1,'{}');");
const adapter=conn=>async (parts,...values)=>(await conn.query(parts.reduce((q,s,i)=>q+(i?'$'+i:'')+s,''),values)).rows;
const sql=adapter(db);sql.begin=fn=>db.transaction(tx=>fn(adapter(tx)));
const pushes=[];
const service=notificationService(sql,{sendNotification:(sub,payload,options)=>pushes.push({sub,payload:JSON.parse(payload),ttl:options.TTL})});
const sub={endpoint:'https://web.push.apple.com/fake',keys:{auth:Buffer.alloc(16).toString('base64url'),p256dh:Buffer.alloc(65,4).toString('base64url')}};
const tokenHash=crypto.createHash?crypto.createHash('sha256').update(device.token).digest('hex'):Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(device.token))).toString('hex');
for(const id of [device.id,crypto.randomUUID()])await db.query("insert into salah_push_private.devices values ($1,$2,true,$3,$4)",[id,tokenHash,{language:'ru'},sub]);
assert.equal(await service.alerts({...device,token:'b'.repeat(64)}),false);
assert.equal(await service.alerts(device),true);
assert.equal(await service.alerts(device),true);
await service.dispatch(state.live.id);
assert.equal(pushes.length,1);assert.equal(pushes[0].payload.kind,'radio-start');assert.ok(pushes[0].ttl<=300&&pushes[0].ttl>0);
await service.alerts({...device,enabled:false});
await service.dispatch(state.live.id);assert.equal(pushes.length,1);
// Send a real local day through the same HTTP validation and PostgreSQL JSON path.
const {planRadioDay}=await import('../dist/js/radio-candidates.js');
const {packRadioDay}=await import('../dist/js/radio-broadcast.js');
const dayIndex=JSON.parse(await readFile(new URL('../dist/data/quran-index.json',import.meta.url)));
const originalFetch=globalThis.fetch;
globalThis.fetch=async()=>Response.json(dayIndex);
try{await (await import('../dist/js/quran-data.js')).loadIndex();}finally{globalThis.fetch=originalFetch;}
const dayTracks=planRadioDay(dayIndex,{startedAt:Date.UTC(2026,11,16,16),zone:'Asia/Yekaterinburg',hours:3,seed:18});
const dayRequest={action:'start',hours:3,...packRadioDay(dayTracks)};
assert.equal((await post(dayRequest,false)).status,403);
for(const slots of [[],dayRequest.slots.slice(0,20),[[99,88,16000],...dayRequest.slots],
 [dayRequest.slots[0],...dayRequest.slots],[[0,60,6500000],...dayRequest.slots]]){
 assert.equal((await post({...dayRequest,slots})).status,400);
}
const running=(await request({action:'state'})).live;
if(running)await request({action:'stop',id:running.id});
const opened=(await request(dayRequest)).live;
assert.deepEqual(opened.tracks,dayTracks.map(({reciter,surah,duration})=>({reciter,surah,duration})));
const extended=(await request({action:'duration',id:opened.id,hours:24,previousHours:3})).live;
assert.deepEqual(extended.tracks,opened.tracks);
assert.equal(extended.startedAt,opened.startedAt);
assert.deepEqual((await request({action:'state'})).live.tracks,opened.tracks);
console.log('PASS local 3h to 24h extension, compact payload, server validation and full shared track order');
await db.close();
const sw=await readFile(new URL('../dist/sw.js',import.meta.url),'utf8');
let push,deliveries=[];
vm.runInNewContext(sw.slice(sw.indexOf("self.addEventListener('push'"),sw.indexOf("\n});",sw.indexOf("self.addEventListener('push'"))+4),{
 self:{registration:{showNotification:(title,opts)=>deliveries.push(opts)},addEventListener:(key,f)=>{if(key==='push')push=f;}}
});
for(const ttl of [300000,-1])push({data:{json:()=>({kind:'radio-start',id:state.live.id,expiresAt:Date.now()+ttl,lang:'ru'})},waitUntil(){}});
assert.equal(deliveries.length,1);assert.equal(deliveries[0].data.url,'./#radio?listen=1');
console.log('PASS: programme database, four lengths, role & MFA gate, atomic start, stale stop, file isolation, preview, saved choices, voice intro, listener, deadline, home and push notices.');

