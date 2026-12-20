import assert from 'node:assert/strict';import fs from 'node:fs/promises';import{RECITERS,reciterInfo,reciterHasSurah}from '../dist/js/quran-reciters.js';import{RADIO_VOICES,radioCandidateBatch,measureRadioTrack}from '../dist/js/radio-candidates.js';import{measureRadioCandidates}from '../dist/js/radio-program-core.js';import{loadIndex}from '../dist/js/quran-data.js';
const index=JSON.parse(await fs.readFile(new URL('../dist/data/quran-index.json',import.meta.url),'utf8'));const fetchOriginal=globalThis.fetch;globalThis.fetch=async()=>Response.json(index);await loadIndex();globalThis.fetch=fetchOriginal;
// A scheduled MP3 can respond to Range requests and still be blocked
// by the installed shell. Check every Way2Quran reciter, not just the picker.
for(const page of ['index','owner','share']){
 const html=await fs.readFile(new URL('../dist/'+page+'.html',import.meta.url),'utf8');
 const policy=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
 const directives=policy.split(';').map(d=>d.trim().split(/\s+/));
 const media=directives.find(([type])=>type==='media-src');
 const host='https://media.way2quran.com';
 assert.ok(!media.includes(host)&&!media.includes(host+'/'));
 for(const [type,...paths] of directives){
  if(type!=='media-src')assert.ok(!paths.some(path=>path.startsWith(host)),page+' '+type);
 }
 for(const reciter of RECITERS.filter(r=>r.server?.startsWith(host+'/'))){
  assert.ok(media.includes(reciter.server),page+' media-src blocks '+reciter.id);
 }
}
const omitted=['ar.abdullahalmousa','ar.abdulwalialarkani','ar.fatihseferagic','ar.muhammadtahaaljunaid','ar.omarhisham','ar.sherifmostafa','ar.abdulazizalzahrani','ar.adelalkalbani','ar.mustafaraadalazzawi','ar.aymanrushdisuwaid','ar.omaralqazabri','ar.abdullahkhayyat','ar.zainmuhammadahmad','ar.noreensiddiq'];
assert.deepEqual(RADIO_VOICES,RECITERS.filter(r=>!r.variantOf&&!omitted.includes(r.id)).map(r=>r.id));
assert.equal(RADIO_VOICES.length,80);
for(const id of omitted)assert.equal(reciterInfo(id).id,id);
assert.deepEqual(radioCandidateBatch(index,[...omitted,'ar.kamilsamigullin']),[]);
assert(RADIO_VOICES.includes('ar.abdullahalqarafi'));
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {requestPicker} from '../dist/js/radio-features.js';
import {planRadioDay,scheduledRadioUrl,measuredRadioLength} from '../dist/js/radio-candidates.js';
const w=new Window(),doc=w.document,chat=doc.createElement('div');
const picker=requestPicker(chat,doc.createElement('input'),index);
picker.open=true;picker.ontoggle();
const [surah,reciter]=picker.querySelectorAll('select');
const added=["ar.salmanalmutairi","ar.khalilalsaghir","ar.abdulrahmanalsuwayid","ar.alwaleedalshamsan","ar.jaberalqaytan"];
for(const number of Array.from({length:114},(_,i)=>i+1)){
 surah.value=String(number);surah.onchange();
 const ids=Array.from(reciter.options,o=>o.value);
 assert(omitted.every(id=>!ids.includes(id)));
 if([1,15,20,112].includes(number))assert(ids.includes('ar.abdullahalqarafi'));
 for(const id of added){
  const available=reciterHasSurah(id,number);
  assert.equal(ids.includes(id),available,id+' in picker '+number);
  const ms=measuredRadioLength(id,number);
  if(!available){assert.equal(ms,undefined);continue;}
  assert.ok(ms>=10000);
  const file=id==='ar.khalilalsaghir'&&[53,56].includes(number)?number:String(number).padStart(3,'0');
  assert.equal(scheduledRadioUrl(id,number,ms/1000),reciterInfo(id).server+file+'.mp3');
 }
}
await w.happyDOM.abort();
const preferred=omitted.map(reciter=>({reciter,surah:112,duration:20,url:'https://fixture.invalid/112.mp3'}));
const plan=planRadioDay(index,{zone:'Asia/Yekaterinburg',startedAt:Date.UTC(2026,11,18,4),preferred});
assert(plan.length>0&&plan.every(t=>!omitted.includes(t.reciter)));
let seed=42;const random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296),batch=radioCandidateBatch(index,RADIO_VOICES,{random});assert.ok(batch.length<=RADIO_VOICES.length*3);assert.equal(new Set(batch.map(t=>t.reciter+':'+t.surah)).size,batch.length);
const actual=new Set(batch.map(t=>t.reciter));for(const id of RADIO_VOICES){if(index.surahs.some(s=>s.number>=78&&reciterHasSurah(id,s.number)))assert.ok(actual.has(reciterInfo(id).continuousReciter||id),'Every available voice has a chance: '+id);}
for(const track of batch){assert.ok(track.surah>=78&&track.surah<=114);assert.ok(reciterHasSurah(track.reciter,track.surah));assert.ok(track.url.startsWith('https:'));if(reciterInfo(track.reciter).format==='verse')assert.equal((track.urls||[track.url]).length,index.surahs[track.surah-1].ayahs);else assert.equal(track.urls,undefined);}
assert.equal(radioCandidateBatch(index,['unknown']).length,0);const pair=radioCandidateBatch(index,['ar.idrisabkar','ar.yasseraldossaricontinuous'],{random});assert.ok(pair.length>30&&pair.length<=74,'A small voice selection still gets enough whole-surah candidates for an hour');const cache=new Map();let calls=0;const track={urls:['one','two','three']};const probe=async()=>{calls++;return 10;};assert.equal(await measureRadioTrack(track,{probe,cache}),30);assert.equal(calls,3);assert.equal(await measureRadioTrack(track,{probe,cache}),30);assert.equal(calls,3);assert.equal(await measureRadioTrack({urls:['bad','three']},{probe:async()=>null}),null);assert.equal(await measureRadioTrack({urls:['long','long2']},{probe:async()=>130}),null);
const abort=new AbortController();assert.equal(await measureRadioTrack(track,{signal:abort.signal,probe:async()=>{abort.abort();return 10;}}),null);
let measured=0;const selected=await measureRadioCandidates(Array.from({length:150},(_,i)=>({url:String(i)})),{minimumCandidates:20,targetDuration:1000,measure:async()=>{measured++;return 60;}});assert.ok(selected.length>=20&&selected.length<=22);assert.ok(measured<150,'The scan stops after a balanced sufficient pool');
console.log('PASS: eligible radio voices, per-reciter availability, fair bounded candidates, exact full-ayah sums, cache reuse, invalid/overlong/aborted recordings and bounded sufficient scanning.');
