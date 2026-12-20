import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {planRadioDay,radioOrder,radioDayNumber,radioVerseLengths,RADIO_VOICES} from '../dist/js/radio-candidates.js';
import {radioTimeline} from '../dist/js/radio-rotation.js';
import {packRadioDay} from '../dist/js/radio-broadcast.js';
import {loadIndex} from '../dist/js/quran-data.js';
import {reciterInfo,reciterIsAvailable,reciterHasSurah} from '../dist/js/quran-reciters.js';
const catalog=JSON.parse(await readFile(new URL('../dist/data/quran-index.json',import.meta.url)));
const originalFetch=globalThis.fetch;
globalThis.fetch=async()=>Response.json(catalog);
try{await loadIndex();}finally{globalThis.fetch=originalFetch;}
const zone='Asia/Yekaterinburg';
let min=Infinity,largest=0,shortestGap=Infinity;
for(let seed=0;seed<48;seed++){
 const startedAt=Date.UTC(2026,11,16,seed,seed%2?54:0);
 const hours=seed<24?24:[3,6,12][seed%3];
 const p=planRadioDay(catalog,{startedAt,zone,hours,seed});
 const point=radioTimeline(p),times=radioOrder(p,startedAt,24,zone);
 assert.equal(times.length,p.length);
 assert.equal(new Set(p.map(x=>x.reciter+':'+x.surah)).size,p.length);
 assert.equal(new Set(p.map(x=>x.url)).size,p.length);
 assert.ok(new Set(p.map(x=>x.reciter)).size>=20);
 const seen=new Map();
 let i=0,night=0,last;
 for(let ms=0;ms<86400000;){
  const slot=point(ms/1000);assert.equal(slot.from,ms);
  if(slot.key==='stream'){
   assert.equal(slot.index,i);
   const t=p[i];assert.ok(reciterIsAvailable(t.reciter)&&reciterHasSurah(t.reciter,t.surah));
   assert.notEqual(t.reciter,p[i-1]?.reciter);
   if(seen.has(t.surah))shortestGap=Math.min(shortestGap,ms-seen.get(t.surah));
   seen.set(t.surah,slot.until);
   if(t.surah===2){
    night++;assert.equal(t.surah,2,'Only Al-Baqarah in the evening slot');
    assert.match(times[i],/^23:/);
    if(ms<hours*3600000)assert.ok(slot.until<=hours*3600000);
   }else assert.ok(t.surah>=1&&t.surah<=114&&t.duration<=10800);
   i++;
  }else assert.notEqual(last,'station');
  last=slot.key;ms=slot.until;
 }
 assert.equal(i,p.length);assert.ok(night<=1);
 // A 24-hour show starting shortly after midnight may have less
 // than one complete reading left at 23:00.
 const startHour=(new Date(startedAt).getUTCHours()+5)%24;
 if(hours===24&&startHour>=2)assert.equal(night,1);
 const bytes=Buffer.byteLength(JSON.stringify({action:'start',hours,...packRadioDay(p)}));
 largest=Math.max(largest,bytes);min=Math.min(min,p.length);
}
assert.ok(largest<30000&&shortestGap>=600000);
console.log({plans:48,min,largest,shortestGap});


// The same date in the selected city reproduces the same default draft.
// A change of day never edits an already published array of slots.
const eligible=new Set(RADIO_VOICES.filter(reciterIsAvailable).map(id=>reciterInfo(id).continuousReciter||id));
assert.equal(eligible.size,80);
const midnight=Date.parse('2026-12-17T00:00:00+05:00');
assert.equal(radioDayNumber(midnight-1,zone)+1,radioDayNumber(midnight,zone));
assert.equal(radioDayNumber(midnight,'Europe/Moscow'),radioDayNumber(midnight-1,zone));
const start=Date.parse('2026-12-16T13:00:00+05:00');
let previous,first,lastEveningVoice;
const allChapters=new Set(),measuredVoices=new Set();
for(let d=0;d<12;d++){
 const startedAt=start+d*86400000;
 const p=planRadioDay(catalog,{startedAt,zone});
 const tracks=new Set(p.map(t=>t.reciter+':'+t.surah));
 const voices=new Set(p.map(t=>t.reciter));
 assert(!voices.has('ar.noreensiddiq'));
 assert.ok([Math.floor(eligible.size*2/3),Math.ceil(eligible.size*2/3)].includes(voices.size));
 for(const t of p)allChapters.add(t.surah);
 const firstHours=p.slice(0,radioOrder(p,startedAt,3,zone).length);
 assert.ok(firstHours.some(t=>t.duration>900&&t.surah!==2));
 assert.ok(firstHours.some(t=>t.duration<=300)&&firstHours.some(t=>t.duration>300&&t.duration<=900));
 const evening=p.findIndex(t=>t.surah===2);
 assert.ok(evening>=0);
 assert.match(radioOrder(p,startedAt,24,zone)[evening],/^23:0[0-5]:/);
 assert.notEqual(p[evening].reciter,lastEveningVoice);
 lastEveningVoice=p[evening].reciter;
 assert.equal(p.length,tracks.size);
 assert.equal(p.length,new Set(p.map(t=>t.url)).size);
 if(previous){
  assert.deepEqual(new Set([...voices,...previous.voices]),eligible);
  const overlap=p.filter(t=>previous.tracks.has(t.reciter+':'+t.surah)).length;
  assert.ok(overlap<0.1*p.length,'Unexpected repeats from previous day: '+overlap);
 }
 if(!d){
  first=packRadioDay(p);
  assert.deepEqual(first,packRadioDay(planRadioDay(catalog,{startedAt,zone})));
 }else assert.notDeepEqual(first,packRadioDay(p));
 for(const t of p){
  if(!t.urls)continue;
  measuredVoices.add(t.reciter);
  const times=radioVerseLengths(t.reciter,t.surah,t.duration);
  assert.equal(times.length,t.urls.length);
  assert.equal(Math.round(times.reduce((s,n)=>s+n,0)*1000),Math.round(t.duration*1000));
  assert.equal(radioVerseLengths(t.reciter,t.surah,t.duration+1),undefined);
 }
 previous={voices,tracks};
}
assert.equal(allChapters.size,114);
assert.equal(measuredVoices.size,5);
console.log('PASS 12 daily draws, 80 voices across consecutive days, separate city midnight, measured verse boundaries');

// A late start joins the host city's evening, irrespective of device time.
// Do not insert a second reading at midnight or truncate one at the deadline.
for(const [zone,startISO,hours,expected] of [
 ['Asia/Yekaterinburg','2026-12-16T22:59:30+05:00',6,true],
 ['Asia/Yekaterinburg','2026-12-16T23:00:00+05:00',3,true],
 ['Asia/Yekaterinburg','2026-12-16T23:32:00+05:00',3,true],
 ['Asia/Yekaterinburg','2026-12-17T00:00:00+05:00',3,false],
 ['Asia/Yekaterinburg','2026-12-16T21:00:00+05:00',3,false],
 ['Europe/Moscow','2026-12-16T22:59:30+05:00',3,false],
 ['Asia/Kathmandu','2026-12-16T22:50:00+05:45',6,true]
]){
 const startedAt=Date.parse(startISO),tracks=planRadioDay(catalog,{startedAt,zone,hours});
 const times=radioOrder(tracks,startedAt,hours,zone);
 const specials=tracks.slice(0,times.length).filter(t=>t.surah===2);
 assert.equal(specials.length,expected?1:0,startISO+' '+zone);
 if(!expected)continue;
 assert.equal(specials[0].surah,2);
 assert.match(times[tracks.indexOf(specials[0])],/^23:/);
}
console.log('PASS evening Baqarah, late start, midnight, short deadlines and host time zones');
