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
let clock=new Date(2026,9,31,23,58,0).getTime(),sample,tick,writes=0,attempts=0,allowWrites=true,state={reciter,surah:{number:1},index:0,positionSeconds:0,status:'playing'};
const context=vm.createContext(rankingUiContext({personalDataAllowed,createCreditMinuteMeter,createListeningCredit,initGuestCompetition(){},recordGuestListening(){},RECITERS,reciterInfo,radioListeningState,subscribeRadioListening,createListeningMeter,formatListeningTime,listeningDayKey,listeningPeriodTotals,addListeningDay,Date,initListenerPresence(){},initCompetition(){},read:(k,d)=>stored.has(k)?structuredClone(stored.get(k)):d,write:(k,v)=>{if(k===key)attempts++;if(!allowWrites)return false;stored.set(k,structuredClone(v));if(k===key)writes++;return true;},esc:String,OWNER_PROJECT_URL:'https://fixture.invalid',OWNER_PUBLIC_KEY:'fixture',window:{addEventListener:(n,f)=>events[n]=f,dispatchEvent(){}},document:{hidden:false,addEventListener:(n,f)=>documentEvents[n]=f},navigator:{onLine:false},Event:class{},crypto:{randomUUID:()=> '11111111-1111-4111-8111-111111111111'},setInterval:f=>tick=f,AbortSignal}));
const api=vm.runInContext(source.replace(/^import.*\n/gm,'').replace(/^export \{.*\};?$/gm,'').replace(/export /g,'')+';({initReciterPopularity,personalListening,sanitizedPersonal,updateTogetherTime});',context);
api.initReciterPopularity({playback:{get state(){return{...state};},subscribe:f=>{sample=f;f();}},getAccount:()=>({signedIn:true,userId:'fixture-user'}),getClient:()=>null,now:()=>clock});
const advance=(seconds,status='playing')=>{clock+=seconds*1000;state.positionSeconds+=seconds;state.status=status;sample();};
// iOS can deliver media progress while suppressing the application's interval.
context.document.hidden=true;documentEvents.visibilitychange();advance(27*60);
assert.equal(stored.get(key)?.totals[reciter],27*60,'A background progress event must save without the periodic timer');
assert.equal(Object.values(stored.get(key).days).reduce((sum,rows)=>sum+(rows[reciter]||0),0),27*60,'Midnight splits must preserve all measured seconds');
const checkpointWrites=writes;for(let i=0;i<8;i++)advance(.25);
assert.equal(writes,checkpointWrites,'Frequent timeupdate callbacks cannot write storage every frame');
advance(.5,'paused');assert.equal(stored.get(key).totals[reciter],27*60+2.5,'Pause must save the last short tail immediately');
advance(0,'playing');clock+=1000;state.positionSeconds+=1;events.pagehide();
assert.equal(stored.get(key).totals[reciter],27*60+3.5,'Page exit samples the current audio position before saving');
await tick();assert.equal(stored.get(key).totals[reciter],27*60+3.5,'The later timer cannot count the same interval twice');
allowWrites=false;advance(6);const failedAttempts=attempts;for(let i=0;i<8;i++)advance(.25);assert.equal(attempts,failedAttempts,'Failed storage is retried at a bounded rate too');allowWrites=true;advance(3);assert.equal(stored.get(key).totals[reciter],27*60+14.5,'Failed writes retain dirty progress for a later successful retry');
advance(0,'paused');
const initial=stored.get(key).totals[reciter],before=structuredClone(stored.get(key).days);
const audio={currentTime:312,paused:false},reading=radioReading(audio,{kind:'quran',reciter,surah:2});
assert.equal(radioReading(audio,{kind:'vocal',reciter,surah:2}),undefined);
reading.start();
clock+=8000;audio.currentTime+=8;reading.progress();await tick();
reading.stop();clock+=35000;audio.currentTime+=35;reading.start();
clock+=4500;audio.currentTime+=4.5;reading.stop(); // buffering
clock+=9000;reading.start();clock+=1000;audio.currentTime+=1;reading.progress();
audio.seeking=true;audio.currentTime+=90;reading.stop(true);audio.seeking=false;
reading.start();clock+=3000;audio.currentTime+=3;reading.stop();
assert.equal(stored.get(key).radioSeconds,16.5,'Count played radio Quran only, excluding pause, buffer, polling duplicates and live seek');
for(const name of ['ar.husary','ar.minshawi','ar.mahermuaiqly']){
 const file={currentTime:20,paused:false},stream=radioReading(file,{kind:'quran',reciter:name,surah:94});
 stream.start();clock+=65000;file.currentTime+=65;stream.stop();
}
const history=stored.get(key);
assert.deepEqual(history.totals,{[reciter]:initial},'Radio never adds portraits or inflates a manually selected reader');
assert.deepEqual(history.days,before);
assert.equal(api.personalListening().totalSeconds,initial+211.5);
assert.equal(api.personalListening().radioSeconds,211.5);
assert.equal(Object.values(history.radioDays).reduce((sum,r)=>sum+r.seconds,0),211.5);
assert.equal(api.sanitizedPersonal(history).radioSeconds,211.5);
assert.ok(!stored.get('reciter-competition-credit-v1:fixture-user').totals['ar.husary']);
console.log('PASS: four radio readers, 211.5 seconds, no extra portraits.');
console.log('PASS: background persistence without timers, bounded writes, midnight conservation, pause/pagehide tail and no duplicate credit.');

// A guest snapshot must not be recredited, leak across accounts, or add portraits.
const beforeTogether=api.personalListening().totalSeconds;
const dayKey=listeningDayKey(Date.now());
const guestSnapshot={total:45123,days:{[dayKey]:45123}};
const beforeDay=api.personalListening('day').totalSeconds;
api.updateTogetherTime('other',guestSnapshot);
assert.equal(api.personalListening().totalSeconds,beforeTogether);
const ids=Object.keys(api.personalListening().totals);
api.updateTogetherTime('fixture-user',guestSnapshot);
api.updateTogetherTime('fixture-user',guestSnapshot);
api.updateTogetherTime('fixture-user',{total:40000,days:{[dayKey]:40000}});
assert.equal(api.personalListening().totalSeconds,beforeTogether+45.123);
assert.equal(api.personalListening('day').totalSeconds,beforeDay+45.123);
assert.deepEqual(Object.keys(api.personalListening().totals),ids);
console.log('PASS: shared snapshot replay, account isolation, personal periods and reciter list.');