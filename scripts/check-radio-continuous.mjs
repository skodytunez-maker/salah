import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '../tests/staff/node_modules/@electric-sql/pglite/dist/index.js';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {planRadioDay,continuousDay,shuffleTail} from '../dist/js/radio-candidates.js';
import {radioTimeline} from '../dist/js/radio-rotation.js';
import {mountStudio} from '../dist/js/radio-studio.js';
import {packRadioDay,mountBroadcast} from '../dist/js/radio-broadcast.js';
import {setInterfaceLanguage} from '../dist/js/i18n.js';
import {createProgramHandler} from '../supabase/functions/radio-program/core.mjs';
import {continuousDay as edgeDay} from '../supabase/functions/radio-program/day.mjs';
import {loadIndex} from '../dist/js/quran-data.js';
import {reciterHasSurah,reciterIsAvailable,reciterInfo} from '../dist/js/quran-reciters.js';
const source=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const catalog=JSON.parse(await source('dist/data/quran-index.json'));
const fetch0=globalThis.fetch;
globalThis.fetch=async()=>Response.json(catalog);
try{await loadIndex();}finally{globalThis.fetch=fetch0;}
const zone='Asia/Yekaterinburg',day=86400000;
// The first read after a catalogue upgrade must preserve the prior day.
{
 const start=Date.UTC(2026,11,16,19),cursor={at:start+day+72000,sequence:1,curated:true,mixed:true};
 const ongoing=continuousDay(start,zone,cursor);
 const added=new Set(['ar.salmanalmutairi','ar.khalilalsaghir','ar.abdulrahmanalsuwayid','ar.alwaleedalshamsan','ar.jaberalqaytan']);
 assert(!ongoing.tracks.some(t=>added.has(t.reciter)));
 assert.deepEqual(ongoing,edgeDay(start,zone,cursor));
 assert(continuousDay(start,zone,ongoing.next).tracks.some(t=>added.has(t.reciter)));
}
// Regression: the former pool picked Yusuf (12) in this Tyumen schedule.
// Never shift a live reading. Drop the voice on the next day or explicit tail shuffle.
{
 const start=Date.UTC(2026,11,19,19),cursor={at:start,sequence:0,curated:true,mixed:true,catalogue:631};
 const reciter='ar.noreensiddiq',hasVoice=t=>t.reciter===reciter;
 const former=continuousDay(start,zone,cursor);
 assert.equal(former.until,1797797922832);
 assert(former.tracks.some(t=>hasVoice(t)&&t.surah===12));
 assert.deepEqual(former,edgeDay(start,zone,cursor));
 const next=continuousDay(start,zone,former.next);
 assert.deepEqual(next,edgeDay(start,zone,former.next));
 assert(!next.tracks.some(hasVoice));
 const fresh=continuousDay(start,zone);
 assert(!fresh.tracks.some(hasVoice));
 assert.deepEqual(fresh,edgeDay(start,zone));
 const preferred=former.tracks.filter(hasVoice);
 assert(!planRadioDay(catalog,{startedAt:start,zone,preferred}).some(hasVoice));
 const tail=shuffleTail({startedAt:start,continuous:true,mixed:true,cursor},start+120000,zone);
 assert.deepEqual(tail.cursor.prefix,former.tracks.slice(0,tail.cursor.prefix.length));
 const rebuilt=continuousDay(start,zone,tail.cursor);
 assert.deepEqual(rebuilt,edgeDay(start,zone,tail.cursor));
 assert(!rebuilt.tracks.slice(tail.cursor.prefix.length).some(hasVoice));
}
for(const tz of [zone,'Europe/Berlin','Asia/Kathmandu']){
 const start=Date.UTC(2026,2,26,tz===zone?19:17);
 let c,last,voices=new Set(),evenings=new Set();
 const clock=new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 for(let i=0;i<6;i++){
  const p=continuousDay(start,tz,c),at=c?.at??start;
  assert.deepEqual(p,edgeDay(start,tz,c));
  assert.ok(p.until>=start+(i+1)*day&&p.until<start+(i+1)*day+10800000);
  assert.notEqual(p.tracks[0].reciter,last?.reciter);
  assert.notEqual(p.tracks[0].surah,last?.surah);
  const point=radioTimeline(p.tracks,p.until-at,p.episode),seen=new Set(),stages=[];
  for(let ms=0;ms<p.until-at;){
   const slot=point(ms/1000);assert.equal(slot.from,ms);
   if(slot.key==='minute'){assert.equal(seen.size,p.tracks.length);stages.push(slot.stage);}
   if(slot.key==='stream'){
    const t=p.tracks[slot.index],key=t.reciter+':'+t.surah;
    assert.ok(!seen.has(key));seen.add(key);voices.add(t.reciter);
    assert.ok(reciterHasSurah(t.reciter,t.surah)&&reciterIsAvailable(t.reciter)&&reciterInfo(t.reciter).id===t.reciter);
    if(t.surah===2){
     assert.match(clock.format(at+ms),/^23:/);
     assert.ok(!evenings.has(p.next.lastEvening));evenings.add(p.next.lastEvening);
    }else assert.ok(t.surah>=1&&t.surah<=114&&t.duration<=10800);
   }
   ms=slot.until;assert.ok(ms<=p.until-at);
  }
  assert.deepEqual(stages,[0,1,2]);assert.equal(p.next.at,p.until);
  assert.equal(seen.size,p.tracks.length);last=p.tracks.at(-1);c=p.next;
 }
 assert.equal(voices.size,80);assert(!voices.has('ar.kamilsamigullin')&&!voices.has('ar.abdullahkhayyat')&&!voices.has('ar.zainmuhammadahmad')&&!voices.has('ar.noreensiddiq'));assert(voices.has('ar.abdullahalqarafi'));assert.ok(evenings.size>=5);
}
console.log('PASS 18 days, complete track boundaries, DST, 80 voices, matching Edge and client schedules');
const db=new PGlite();
await db.exec('create role anon;create role authenticated;create schema salah_radio_private;create schema salah_push_private;create table salah_push_private.devices(id uuid primary key);');
for(const m of ['20261216054000_radio_program','20261216200000_radio_continuous','20261216220000_radio_shuffle'])await db.exec(await source('supabase/migrations/'+m+'.sql'));
const programme=async(cmd,id,value)=>(await db.query('select salah_radio_private.programme($1,$2,$3::jsonb) as result',[cmd,id,value?JSON.stringify(value):null])).rows[0].result;
let actor={role:'owner',owner:true,mfaRequired:false};
const notices=[];
const handler=createProgramHandler({gate:async()=>actor,programme,notify:id=>notices.push(id)});
const post=(body,authenticated=true,query='')=>handler(new Request('https://example.test'+query,{method:'POST',headers:{origin:'https://skodytunez-maker.github.io','content-type':'application/json',authorization:authenticated?'Bearer '+ 'x'.repeat(30):''},body:JSON.stringify(body)}));
const request=async b=>{const r=await post(b);assert.equal(r.status,200);return r.json();};
const excludedVoices=['ar.kamilsamigullin','ar.abdullahkhayyat','ar.zainmuhammadahmad','ar.noreensiddiq'];
for(const reciter of excludedVoices){
 const response=await post({action:'start',hours:3,vocals:[],tracks:[{reciter,surah:112,duration:16}]});
 assert.equal(response.status,400);
}
const start={action:'start',hours:24,continuous:true,zone},state={action:'state'},headline={action:'headline'};
// A 647 broadcast has no stored cursor before its first day boundary.
// Both a poll and an authorised shuffle must start with the actual on-air track.
{
 const at=Date.UTC(2026,11,19,19),now=at+120000;
 const live={id:'11111111-1111-4111-8111-111111111111',startedAt:at,zone,hours:24,continuous:true,mixed:true,curated:true};
 const original=edgeDay(at,zone,{at,sequence:0,curated:true,catalogue:631});
 const writes=[];
 const service=createProgramHandler({gate:async()=>actor,programme:async(action,id,value)=>{
  if(action==='state')return {now,live};
  assert.equal(action,'shuffle');assert.equal(id,live.id);
  writes.push(value);
  return {now,live:{...live,cursor:value.cursor,revision:1}};
 }});
 const send=async body=>{
  const res=await service(new Request('https://example.test?catalogue=648',{method:'POST',
   headers:{origin:'https://skodytunez-maker.github.io','content-type':'application/json',authorization:'Bearer '+'x'.repeat(30)},body:JSON.stringify(body)}));
  assert.equal(res.status,200);return (await res.json()).live;
 };
 const before=await send(state);
 assert.equal(before.dayUntil,original.until,'unmarked first day must retain the 647 clock');
 assert.deepEqual(before.tracks,original.tracks);
 assert.equal(writes.length,0);
 const after=await send({action:'shuffle',id:live.id,revision:0,zone});
 assert.equal(writes.length,1);
 const prefix=writes[0].cursor.prefix;
 assert.ok(prefix.length>0&&prefix.length<original.tracks.length);
 assert.deepEqual(prefix,original.tracks.slice(0,prefix.length));
 assert.deepEqual(after.tracks.slice(0,prefix.length),prefix);
 assert(!after.tracks.slice(prefix.length).some(t=>t.reciter==='ar.noreensiddiq'));
 console.log('PASS 647 first day without checkpoint, read-only poll, protected shuffle, excluded voice absent from new tail');
}
assert.equal((await post(start,false)).status,403);
actor.mfaRequired=true;assert.equal((await post(start)).status,403);actor.mfaRequired=false;
for(const invalid of [{zone:'Bad/City'},{hours:12},{tracks:[]},{cursor:{}},{initialCatalogue:631},{continuous:false}])assert.equal((await post({...start,...invalid})).status,400);
assert.equal((await post({action:'checkpoint'})).status,400);
const first=await request(start),id=first.live.id;
assert.equal((await programme('state',null,null)).live.initialCatalogue,648);
assert(!('initialCatalogue' in first.live));
assert.deepEqual(first.live.tracks,edgeDay(first.live.startedAt,zone).tracks);
assert.deepEqual((await request(state)).live.tracks,first.live.tracks);
assert.equal((await post(start)).status,409);
assert.equal((await post({action:'duration',hours:3,previousHours:24,id})).status,409);
assert.equal((await request(headline)).live.startedAt,first.live.startedAt);
const instant=Date.now()-day-4*3600000;
await db.query('update salah_radio_private.broadcast set starts=to_timestamp($1::bigint/1000.0)',[instant]);
const [a,b]=await Promise.all([request(state),request(state)]);
assert.equal(a.live.id,id);assert.deepEqual(a.live,b.live);
assert.equal(a.live.startedAt,continuousDay(instant,zone).until);
assert.equal(a.live.nextCursor.sequence,2);
// A 647 client must roll into the same readings without a poll or a second audio start.
const current=(await (await post(state,true,'?catalogue=648')).json()).live;
assert.equal(current.nextCursor.prefix,undefined);
assert.deepEqual(current.tracks,a.live.tracks);
const following=continuousDay(instant,zone,current.nextCursor);
assert.deepEqual(a.live.nextCursor.prefix,following.tracks);
assert.deepEqual(continuousDay(instant,zone,a.live.nextCursor),following);
assert(!following.tracks.some(t=>t.reciter==='ar.noreensiddiq'));
assert.equal((await programme('state',null,null)).live.cursor.prefix,undefined);
assert.match(await source('dist/js/radio-broadcast.js'),/radio-program\?catalogue=648/);
assert.notDeepEqual(a.live.tracks,first.live.tracks);
assert.equal((await request(headline)).live.startedAt,instant);
assert.equal((await programme('checkpoint',id,{previous:0,cursor:{at:instant+1,sequence:1}})).conflict,true);
await db.exec("update salah_radio_private.broadcast set starts=starts-interval '60 days',programme=programme-'cursor'");
const far=await request(state);assert.ok(far.live.startedAt<=far.now&&far.live.dayUntil>far.now);
assert.deepEqual(notices,[id]);
actor={role:'admin',owner:false,mfaRequired:false};
await request({action:'stop',id});
assert.equal((await request(state)).live,null);
assert.equal((await programme('checkpoint',id,{previous:0,cursor:{at:instant+1,sequence:1}})).conflict,true);
const demo=await request(start);
const change={action:'shuffle',id:demo.live.id,revision:0,zone};
assert.equal((await post(change,false)).status,403);
actor.mfaRequired=true;assert.equal((await post(change)).status,403);actor.mfaRequired=false;
assert.equal((await post({...change,tracks:[]})).status,400);
const changed=await request(change);
assert.equal(changed.live.revision,1);
assert.equal(changed.live.id,demo.live.id);
assert.equal(changed.live.startedAt,demo.live.startedAt);
assert.deepEqual(changed.live.tracks[0],demo.live.tracks[0]);
assert.notDeepEqual(changed.live.tracks,demo.live.tracks);
assert.deepEqual((await request(state)).live.tracks,changed.live.tracks);
assert.equal((await request(headline)).live.revision,1);
assert.equal((await post(change)).status,409);
assert.deepEqual(notices,[id,demo.live.id]);
await request({action:'stop',id:demo.live.id});
// Previously running 24/7 shows retain the old clock until an explicit
// shuffle, or until a complete new day actually starts.
const oldDay=await programme('start',null,{hours:24,continuous:true,zone,vocals:[]});
await db.exec("update salah_radio_private.broadcast set starts=starts-interval '4 hours'");
const oldLive=(await request(state)).live;
assert.deepEqual(oldLive.tracks,continuousDay(oldLive.startedAt,zone,{at:oldLive.startedAt,sequence:0,legacy:true,catalogue:631}).tracks);
assert.ok(oldLive.tracks.every(t=>t.surah===2||t.surah>=50));
const tail=(await request({...change,id:oldDay.live.id})).live;
const onAir=radioTimeline(oldLive.tracks)(14400);
assert.deepEqual(tail.tracks.slice(0,onAir.index+1),oldLive.tracks.slice(0,onAir.index+1));
assert.ok(tail.tracks.slice(onAir.index+1).some(t=>t.surah>2&&t.surah<50&&t.duration>900));
await request({action:'stop',id:tail.id});
for(const hours of [3,6,12,24]){
 const body={action:'start',hours,...packRadioDay(planRadioDay(catalog,{startedAt:Date.now(),zone,hours}))};
 // Older studio builds can submit a compact day rather than individual tracks.
 // Change one short, unmeasured slot in an otherwise valid programme.
 const i=body.slots.findIndex(([,s,ms])=>s>=50&&ms<=300000);
 assert(i>=0);
 for(const reciter of excludedVoices){
  assert(!body.voices.includes(reciter));
  const slots=body.slots.slice();
  slots[i]=[body.voices.length,...slots[i].slice(1)];
  assert.equal((await post({...body,voices:[...body.voices,reciter],slots})).status,400);
 }
 const live=(await request(body)).live;
 const shuffled=(await request({...change,id:live.id})).live;
 assert.equal(shuffled.endsAt,live.endsAt);
 assert.deepEqual(shuffled.tracks[0],live.tracks[0]);
 assert(!shuffled.tracks.some(t=>excludedVoices.includes(t.reciter)));
 assert.notDeepEqual(shuffled.tracks,live.tracks);
 await request({action:'stop',id:live.id});
}
console.log('PASS 4h legacy upgrade and fixed 3/6/12/24 hour shows');
console.log('PASS 16 compact programme exclusions, all four unmodified programmes accepted and shuffled without excluded voices');

console.log('PASS authorised shuffle with stable ID and prefix, stale request rejected, no second alert');
console.log('PASS concurrent listeners, restart conflict, private cursor, 61 days without host, one alert, admin stop');
setInterfaceLanguage('ru');
const win=new Window({url:'https://example.test/'}),root=win.document.body;
root.innerHTML='<section class="radio-station"><div class="rs-stream"><div class="rs-credit"></div></div></section>';
let shown,action,done;
const sent=new Promise(resolve=>{done=resolve;});
const css=win.document.createElement('style');css.textContent=await source('dist/css/radio-preview.css');win.document.head.append(css);
const control=mountBroadcast(root,{station:{vocals:()=>[],setBroadcast:show=>{shown=show;}},staff:true,allowed:()=>true,stationZone:()=>zone,advanceDay:continuousDay,restoreTracks:t=>t,studioFactory:(panel,props)=>mountStudio(panel,{...props,request:async()=>({listeners:3,room:null,queue:[],messages:[]})}),request:async b=>{
 if(b.action==='start'){action=b;done();return first;}
 return {now:Date.now(),live:null};
}});
const find=s=>root.querySelector(s);
await new Promise(r=>setTimeout(r,5));
find('[data-hours="0"]').click();assert.equal(control.draftHours(),0);
assert.deepEqual(Array.from(root.querySelectorAll('[data-hours]'),b=>Number(b.dataset.hours)),[3,6,12,24,0]);
assert.equal(find('[data-draft-length]').textContent,'24/7');
assert.equal(find('[data-draft-length]').hidden,false);
assert.equal(find('.rb-hours [aria-pressed=true]').dataset.hours,'0');
find('[data-broadcast]').click();await sent;await new Promise(r=>setTimeout(r,5));
assert.deepEqual(action,start);assert.ok(shown.continuous);assert.ok(find('[data-draft-length]').hidden);
assert.equal(find('[data-continuous]').hidden,false);
assert.ok(find('[data-left]').hidden&&find('[data-end]').hidden);
assert.equal(find('.rb-timing .rb-audience bdi').textContent,'3');
assert.equal(win.getComputedStyle(find('.rb-timing')).display,'flex','24/7 hides only the countdown');
assert.equal(win.getComputedStyle(find('[data-left]')).display,'none');
assert.equal(find('[data-shuffle]').hidden,false);
assert.ok(find('[data-shuffle]').textContent.includes('Перемешать'));
// The audio handle may still hold the previous cursor when today's tracks did not change.
const staleClock={...shown,nextCursor:{...shown.nextCursor,catalogue:631,prefix:undefined}};
const rolled=shown.roll(staleClock);
assert.equal(rolled.startedAt,shown.dayUntil);
assert.deepEqual(rolled.tracks,first.live.nextCursor.prefix);
control.dispose();await win.happyDOM.abort();await db.close();
console.log('PASS 24/7 launch control, persistent on-air badge, next schedule without a staff action');

