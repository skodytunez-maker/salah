import{radioReading,radioListeningState,subscribeRadioListening}from '../dist/js/radio-listening.js';
import{rankingUiContext}from './lib/ranking-language-fixture.mjs';
import{createListeningCreditPolicy,createCreditMinuteMeter}from '../dist/js/listening-credit-core.js';
// The production credit policy runs with fixture time; this harness does not mount its UI.
const createListeningCredit=({now})=>{const policy=createListeningCreditPolicy({now,timeZone:()=> 'UTC'});return{segments:(seconds,at)=>policy.segments(seconds,at),tick(){}};};
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import{personalDataAllowed}from '../dist/js/audience.js';
import{RECITERS,reciterInfo}from '../dist/js/quran-reciters.js';
import{createListeningMeter,formatListeningTime,listeningDayKey,listeningPeriodTotals,addListeningDay}from '../dist/js/reciter-popularity-core.js';
const source=await fs.readFile(new URL('../dist/js/reciter-popularity.js',import.meta.url),'utf8');
const stored=new Map(),events={},documentEvents={},reciter='ar.alafasy',key='reciter-personal-listening-v1:fixture-user';
let snapshot,clock=new Date().setUTCHours(14,0,0,0),sample,tick,writes=0,attempts=0,allowWrites=true,state={reciter,surah:{number:1},index:0,positionSeconds:0,status:'playing'};
const context=vm.createContext(rankingUiContext({personalDataAllowed,createCreditMinuteMeter,createListeningCredit,initGuestCompetition(){},recordGuestListening(){},RECITERS,reciterInfo,radioListeningState,subscribeRadioListening,createListeningMeter,formatListeningTime,listeningDayKey,listeningPeriodTotals,addListeningDay,Date,initListenerPresence(){},initCompetition(options){snapshot=options.getSnapshot},read:(k,d)=>stored.has(k)?structuredClone(stored.get(k)):d,write:(k,v)=>{if(k===key)attempts++;if(!allowWrites)return false;stored.set(k,structuredClone(v));if(k===key)writes++;return true;},esc:String,OWNER_PROJECT_URL:'https://fixture.invalid',OWNER_PUBLIC_KEY:'fixture',window:{addEventListener:(n,f)=>events[n]=f,dispatchEvent(){}},document:{hidden:false,addEventListener:(n,f)=>documentEvents[n]=f},navigator:{onLine:false},Event:class{},crypto:{randomUUID:()=> '11111111-1111-4111-8111-111111111111'},setInterval:f=>tick=f,AbortSignal}));
const api=vm.runInContext(source.replace(/^import.*\n/gm,'').replace(/^export \{.*\};?$/gm,'').replace(/export /g,'')+';({initReciterPopularity,personalListening,sanitizedPersonal,eligibleSnapshot,updateTogetherTime});',context);
api.initReciterPopularity({playback:{get state(){return{...state};},subscribe:f=>{sample=f;f();}},getAccount:()=>({signedIn:true,userId:'fixture-user'}),getClient:()=>null,now:()=>clock});
const advance=(seconds,status='playing')=>{clock+=seconds*1000;state.positionSeconds+=seconds;state.status=status;sample();};

advance(0,'paused');
const audio={currentTime:312,paused:false},reading=radioReading(audio,{kind:'quran',reciter,surah:2});
const view=()=>({personal:api.personalListening().totalSeconds,top:Object.values(snapshot().totals).reduce((a,b)=>a+b,0)});
assert.deepEqual(view(),{personal:0,top:0});
function minute(){
 reading.start();clock+=60000;audio.currentTime+=60;reading.progress();reading.stop();
}
minute();assert.deepEqual(view(),{personal:60,top:60});
assert.deepEqual(Object.keys(snapshot().totals),['@radio']);
events.pagehide();
const saved=stored.get('reciter-competition-credit-v1:fixture-user');
assert.equal(api.eligibleSnapshot(saved).totals['@radio'],60);
assert.equal(Object.values(api.eligibleSnapshot(saved).days)[0]['@radio'],60);
assert.equal(api.eligibleSnapshot(stored.get(key)).totals['@radio'],undefined);
advance(0,'playing');advance(60);assert.deepEqual(view(),{personal:120,top:120});
advance(0,'paused');clock+=30000;sample();assert.deepEqual(view(),{personal:120,top:120});
stored.set('reciter-popularity-consent-v1:fixture-user',false);
minute();assert.deepEqual(view(),{personal:180,top:120});
console.log('PASS: radio, Quran, pause, consent and persistence without importing prior private time.');
