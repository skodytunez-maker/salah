import{rankingUiContext}from './lib/ranking-language-fixture.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {createPlaybackPresenceReporter} from '../dist/js/listener-presence-core.js';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {reciterInfo} from '../dist/js/quran-reciters.js';
import {awardArtwork} from '../dist/js/quran-awards-core.js';
import {rankTime,listenerRing,assignListenerRings,medalForRank} from '../dist/js/reciter-ranking-core.js';
import {safeListener} from '../dist/js/reciter-ranking-core.js';
import {RECITERS} from '../dist/js/quran-reciters.js';
import {listeningDayKey} from '../dist/js/reciter-popularity-core.js';
const flush=async()=>{for(let i=0;i<5;i++)await new Promise(r=>setImmediate(r));};
let time=100000,user='one',eligible=true,state={status:'paused',reciter:'ar.alafasy',surah:{number:1},trackPositionSeconds:0},calls=[],tab=0,hold=false;
const reporter=createPlaybackPresenceReporter({getState:()=>state,getUserId:()=>user,isEligible:()=>eligible,now:()=>time,randomId:()=>String(++tab),schedule:()=>1,cancel(){},send:async(packet,options)=>{calls.push({packet,options});if(hold)await new Promise(()=>{});}});
reporter.sample();await flush();assert.equal(calls.length,0,'Visiting a paused player never creates presence');
state.status='playing';reporter.sample();await flush();assert.equal(calls.length,0,'Play without advancing audio does not count');
time+=1000;state.trackPositionSeconds=1;reporter.sample();await flush();assert.equal(calls.at(-1).packet.playing,true);
for(let i=0;i<14;i++){time+=1000;state.trackPositionSeconds++;reporter.sample();}await flush();assert.equal(calls.length,1,'Progress does not create a request storm');
time+=1000;state.trackPositionSeconds++;reporter.sample();await flush();assert.equal(calls.length,2,'The heartbeat is sent every 15 seconds');
state.status='paused';reporter.sample();await flush();assert.equal(calls.at(-1).packet.playing,false,'Pause immediately publishes a tombstone');
state.status='playing';reporter.sample();time+=1000;state.trackPositionSeconds++;reporter.sample();await flush();assert.equal(calls.at(-1).packet.playing,true);
time+=21000;reporter.sample();await flush();assert.equal(calls.at(-1).packet.playing,false,'Stalled audio expires even if status remains playing');
time+=1000;state.trackPositionSeconds=1000;state.seekRevision=1;reporter.sample();await flush();assert.equal(calls.at(-1).packet.playing,false,'A seek is not playback');
time+=1000;state.trackPositionSeconds++;reporter.sample();await flush();assert.equal(calls.at(-1).packet.playing,true);
eligible=false;reporter.sample();await flush();assert.equal(calls.at(-1).packet.playing,false,'Privacy opt-out clears presence');
eligible=true;hold=true;time+=1000;state.trackPositionSeconds++;reporter.sample();await flush();const pending=calls.at(-1);state.status='paused';reporter.sample();await flush();assert.equal(pending.options.signal.aborted,true);assert.equal(calls.at(-1).packet.playing,false);assert.ok(calls.at(-1).packet.sequence>pending.packet.sequence,'Pause wins over a delayed playing request');
hold=false;user='two';reporter.sample();await flush();const before=calls.length;state.status='playing';reporter.sample();await flush();assert.equal(calls.length,before);time+=1000;state.trackPositionSeconds++;reporter.sample();await flush();assert.equal(calls.at(-1).packet.tab,'2','Account changes get a fresh page identity');
reporter.stop({keepalive:true});await flush();assert.equal(calls.at(-1).options.keepalive,true);assert.equal(calls.at(-1).packet.playing,false);reporter.dispose();

{
 const events=[];let current={status:'playing',reciter:'x',surah:{number:1},positionSeconds:0};
 const presence=createPlaybackPresenceReporter({getState:()=>current,getUserId:()=>user,isEligible:()=>true,now:()=>time,randomId:()=>String(++tab),send:async p=>events.push(p)});
 const advance=async delta=>{time+=1000;current.positionSeconds+=delta;presence.sample();await flush();};
 await advance(0);await advance(1);assert.equal(events.at(-1).radio,undefined);
 current={...current,radio:true,recordingId:'radio-1'};
 await advance(0);assert.equal(events.at(-1).playing,false);
 await advance(1);assert.equal(events.at(-1).radio,true);
 current.status='paused';await advance(0);assert.equal(events.at(-1).playing,false);assert.equal(events.at(-1).radio,undefined);
 presence.dispose();
}
const win=new Window(),host=win.document.createElement('div');win.document.body.append(host);let clock=100000;
const context=vm.createContext(rankingUiContext({read:(_key,fallback)=>fallback,write(){},esc:x=>String(x).replaceAll('"','&quot;'),rankTime,listenerRing,assignListenerRings,medalForRank,awardArtwork,reciterInfo,competitionAvatar:id=>'https://fixture.invalid/'+id,Date:class extends Date{static now(){return clock;}},document:win.document,window:win,performance:win.performance,requestAnimationFrame:()=>1,setTimeout,clearTimeout}));
{
 const {radioReading,radioListeningState,subscribeRadioListening}=await import('../dist/js/radio-listening.js');
 const events=[],hooks={},timers=new Map(),audio={currentTime:0,volume:1,paused:false};
 let clock=10000,visible=true,fail=false,detach;
 const doc={hidden:false,addEventListener:(key,fn)=>{hooks[key]=fn;}};
 const playback={state:{status:'paused'},subscribe:fn=>{hooks.playback=fn;}};
 const env=vm.createContext({
  window:doc,document:doc,navigator:{onLine:true},personalDataAllowed:()=>true,
  competitionOwn:()=>({enabled:visible,mode:'initial'}),radioListeningState,
  subscribeRadioListening(fn){detach=subscribeRadioListening(fn);},setInterval(fn){hooks.tick=fn;},
  sendCompetitionPresence:async(p,options)=>{events.push({...p,keepalive:options.keepalive});if(fail)throw Error('offline');},
  createPlaybackPresenceReporter:options=>createPlaybackPresenceReporter({...options,now:()=>clock,randomId:()=>'tab',
   schedule(fn,ms){timers.set(fn,clock+ms);return fn;},cancel(fn){timers.delete(fn);}})
 });
 const advance=async ms=>{clock+=ms;for(const [fn,at] of timers)if(at<=clock){timers.delete(fn);fn();}await flush();};
 const code=await fs.readFile(new URL('../dist/js/listener-presence.js',import.meta.url),'utf8');
 vm.runInContext(code.replace(/^import.*\n/gm,'').replace(/export /g,''),env);
 env.initListenerPresence({playback,getAccount:()=>({signedIn:true,userId:'test'}),isEnabled:()=>true});
 function start(surah=1){
  audio.currentTime=0;audio.paused=audio.ended=false;
  const meter=radioReading(audio,{kind:'quran',reciter:'x',surah});meter.start();return meter;
 }
 async function progress(meter){await advance(400);audio.currentTime+=.4;meter.progress();await flush();}
 function end(meter){audio.paused=audio.ended=true;meter.progress();meter.stop(false,true);}
 let meter=start();await flush();assert.equal(events.length,0);
 await progress(meter);assert.equal(events[0].radio,true);
 for(let i=0;i<8;i++){
  end(meter);await advance(120);meter=start(1+Math.floor(i/2));await progress(meter);
 }
 assert.equal(events.length,1,'Short verse and surah handoffs must not toggle the live badge');
 doc.hidden=true;hooks.visibilitychange();await flush();assert.ok(events.at(-1).keepalive&&events.at(-1).radio);
 end(meter);await advance(1700);assert.equal(events.at(-1).playing,false,'A failed handoff clears the badge');
 meter=start();await progress(meter);assert.equal(events.at(-1).radio,true);
 end(meter);meter=start();audio.paused=true;meter.stop();await flush();
 assert.equal(events.at(-1).playing,false,'Pausing the replacement file takes effect immediately');
 meter=start();await progress(meter);end(meter);visible=false;hooks['salah:listener-visibility']();await flush();
 assert.equal(events.at(-1).playing,false,'Hiding a profile clears the badge even during handoff');
 visible=true;doc.hidden=false;hooks.pageshow();meter=start();await progress(meter);
 assert.ok(events.at(-1).radio&&!events.at(-1).keepalive);
 fail=true;meter.stop();await flush();const n=events.length;
 for(let i=0;i<10;i++){hooks.playback();await advance(100);}
 assert.equal(events.length,n,'Repeated paused samples must not flood a failing connection');
 fail=false;await advance(5000);hooks.tick();await flush();assert.equal(events.length,n+1);
 assert.equal(events.at(-1).playing,false);
 playback.state={status:'playing',reciter:'x',surah:{number:1},trackPositionSeconds:0};
 hooks.playback();await advance(500);playback.state.trackPositionSeconds=.5;hooks.playback();await flush();
 assert.ok(events.at(-1).playing&&!events.at(-1).radio,'Ordinary playback restores headphones');
 detach();
}
const source=await fs.readFile(new URL('../dist/js/competition-view.js',import.meta.url),'utf8');
vm.runInContext(source.replace(/^import.*\n/gm,'').replace(/export /g,'')+'\nglobalThis.api={competitionMarkup,updateCompetitionTimes};',context);
const rows=[{id:'a',mode:'profile',nickname:'Fixture',photo:true,seconds:10,rank:1,reciter:'ar.alafasy',listeningUntil:clock+45000},{id:'b',mode:'initial',initial:'B',seconds:9,rank:2,reciter:'ar.alafasy',listeningUntil:clock+45000}];
host.innerHTML=context.api.competitionMarkup(rows);const icons=[...host.querySelectorAll('.competition-listening')];assert.equal(icons.length,2);assert.equal(icons[0].hidden,false);assert.equal(icons[1].hidden,false,'Anonymous participants expose playback only, never their identity');assert.ok(!host.textContent.includes('Fixture',host.textContent.indexOf('B')));assert.equal(icons[0].textContent,'');assert.equal(icons[0].getAttribute('title'),null,'No tooltip or visible label');
const radioRows=rows.map((p,i)=>({...p,activeRadio:i===0,radioSeconds:100}));
const prior=icons[0].innerHTML;
context.api.updateCompetitionTimes(host,radioRows);
assert(icons[0].hasAttribute('data-on-radio'));assert(!icons[1].hasAttribute('data-on-radio'));
const style=win.document.createElement('style');style.textContent=await fs.readFile(new URL('../dist/quran.css',import.meta.url),'utf8');win.document.head.append(style);
for(const icon of icons){
 const box=win.getComputedStyle(icon),glyph=win.getComputedStyle(icon.querySelector('svg'));
 assert.deepEqual([box.width,box.height,box.right,box.bottom,glyph.width,glyph.height],['14px','14px','-4px','-3px','10px','10px']);
}
assert.match(icons[0].getAttribute('aria-label'),/Радио SALAH/);
assert.notEqual(icons[0].innerHTML,prior);
context.api.updateCompetitionTimes(host,rows);assert.equal(icons[0].innerHTML,prior);
context.api.updateCompetitionTimes(host,radioRows);
const groupRows=radioRows.map(p=>({...p,togetherUntil:clock+12000}));
const markup=context.api.competitionMarkup(groupRows);
assert.equal(markup.match(/data-listening-together/g)?.length,2);
context.api.updateCompetitionTimes(host,groupRows);
for(const badge of icons){
 assert.equal(badge.getAttribute('aria-label'),'Слушаем вместе');
 assert.ok(badge.hasAttribute('data-listening-together')&&!badge.hasAttribute('data-on-radio'));
 assert.ok(badge.querySelector('svg circle[cx="9"]'));
}
context.api.updateCompetitionTimes(host,rows);assert.equal(icons[0].innerHTML,prior);
context.api.updateCompetitionTimes(host,groupRows);clock+=12001;
context.api.updateCompetitionTimes(host,groupRows);
assert.ok(icons[0].hasAttribute('data-on-radio'));assert.equal(icons[1].innerHTML,prior);
const card=host.firstElementChild;clock+=45001;context.api.updateCompetitionTimes(host,rows);assert.equal(icons[0].hidden,true);assert.equal(host.firstElementChild,card,'Expiry updates in place without rerendering the ranking');
win.happyDOM.abort();
// A slow response or a warm cache cannot restart the server's short lease.
let requestClock=Date.parse('2026-10-27T08:00:00Z'),networkDelay=5000,active=45,mode='profile';
const clientContext=vm.createContext(rankingUiContext({personalDataAllowed:()=>true,OWNER_PROJECT_URL:'https://fixture.invalid',OWNER_PUBLIC_KEY:'fixture',RECITERS,safeListener,listeningDayKey,read:(_k,d)=>d,write(){},Date:class extends Date{static now(){return requestClock;}},Intl,AbortController,AbortSignal,setTimeout,clearTimeout,fetch:async()=>{requestClock+=networkDelay;return{ok:true,json:async()=>({day:listeningDayKey(requestClock),boards:Object.fromEntries(['all','day','week','month'].map(p=>[p,{items:[{id:'11111111-1111-4111-8111-111111111111',nickname:'Fixture',initial:'F',mode,reciter:'ar.alafasy',seconds:120,rank:1,activeForSeconds:active,activeRadio:true,togetherForSeconds:12}]}]))})};},window:{dispatchEvent(){}},Event:class{}}));
const clientSource=await fs.readFile(new URL('../dist/js/competition-client.js',import.meta.url),'utf8');vm.runInContext(clientSource.replace(/^import.*\n/gm,'').replace(/export /g,'')+'\nglobalThis.api={loadCompetition,clearCompetitionCache,cachedCompetition};',clientContext);
let began=requestClock;let loaded=await clientContext.api.loadCompetition('all');assert.equal(loaded[0].activeRadio,true);assert.equal(loaded[0].togetherUntil,began+12000);assert.equal(loaded[0].listeningUntil,began+45000);assert.equal(clientContext.api.cachedCompetition('all')[0].listeningUntil,began+45000,'Reading cache does not extend the status');
for(const value of [46,-1,'45',null]){clientContext.api.clearCompetitionCache();active=value;assert.equal((await clientContext.api.loadCompetition('all'))[0].listeningUntil,0);}
clientContext.api.clearCompetitionCache();active=45;mode='initial';began=requestClock;loaded=await clientContext.api.loadCompetition('all');assert.equal(loaded[0].listeningUntil,began+45000);assert.equal(loaded[0].nickname,undefined);assert.ok(!loaded[0].hasPhoto);
clientContext.api.clearCompetitionCache();mode='profile';networkDelay=60000;loaded=await clientContext.api.loadCompetition('all');assert.ok(loaded[0].listeningUntil<requestClock,'Delayed data arrives already expired');
console.log('PASS: real audio progress, pause, seek, stalls, privacy, throttling, late request cancellation, account isolation and expiring accessible headphones without visible labels or rerenders.');
