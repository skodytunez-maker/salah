import assert from 'node:assert/strict';import fs from 'node:fs/promises';import{RECITERS,reciterInfo,reciterHasSurah}from '../dist/js/quran-reciters.js';import{RADIO_VOICES,radioCandidateBatch,measureRadioTrack}from '../dist/js/radio-candidates.js';import{measureRadioCandidates}from '../dist/js/radio-program-core.js';import{loadIndex}from '../dist/js/quran-data.js';
const index=JSON.parse(await fs.readFile(new URL('../dist/data/quran-index.json',import.meta.url),'utf8'));const fetchOriginal=globalThis.fetch;globalThis.fetch=async()=>Response.json(index);await loadIndex();globalThis.fetch=fetchOriginal;
const omitted=['ar.abdullahalmousa','ar.abdulwalialarkani','ar.fatihseferagic','ar.muhammadtahaaljunaid','ar.omarhisham','ar.sherifmostafa','ar.abdulazizalzahrani','ar.adelalkalbani','ar.mustafaraadalazzawi','ar.aymanrushdisuwaid','ar.omaralqazabri','ar.abdullahkhayyat','ar.zainmuhammadahmad'];
assert.deepEqual(RADIO_VOICES,RECITERS.filter(r=>!r.variantOf&&!omitted.includes(r.id)).map(r=>r.id));
assert.equal(RADIO_VOICES.length,76);
for(const id of omitted)assert.equal(reciterInfo(id).id,id);
assert.deepEqual(radioCandidateBatch(index,[...omitted,'ar.kamilsamigullin']),[]);
assert(RADIO_VOICES.includes('ar.abdullahalqarafi'));
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {requestPicker} from '../dist/js/radio-features.js';
import {planRadioDay} from '../dist/js/radio-candidates.js';
const w=new Window(),doc=w.document,chat=doc.createElement('div');
const picker=requestPicker(chat,doc.createElement('input'),index);
picker.open=true;picker.ontoggle();
const [surah,reciter]=picker.querySelectorAll('select');
for(const number of [1,15,20,112]){
 surah.value=String(number);surah.onchange();
 const ids=Array.from(reciter.options,o=>o.value);
 assert(omitted.every(id=>!ids.includes(id)));
 assert(ids.includes('ar.abdullahalqarafi'));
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
