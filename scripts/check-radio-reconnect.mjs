import assert from 'node:assert/strict';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {mountRadioStation,voicesFor} from '../dist/js/radio-station.js';
import {foregroundAudioBusy,setForegroundAudio} from '../dist/js/audio-focus.js';
import {claimPlayback} from '../dist/js/media-playback-focus.js';

const win=new Window({url:'https://example.test/'}),doc=win.document;
doc.body.innerHTML='<main><div class="radio-pages"></div></main>';
let tick,online=true,allowed=true,begin=true;
Object.defineProperty(win.navigator,'onLine',{get:()=>online});
const set=win.setInterval.bind(win),clear=win.clearInterval.bind(win);
win.setInterval=fn=>{tick=fn;return 101;};win.clearInterval=()=>{};
const session=Object.assign(new win.EventTarget(),{type:'auto'});
Object.defineProperty(doc,'hasFocus',{value:()=>true});
const commands=new Map(),media={setActionHandler:(name,fn)=>commands.set(name,fn)};
Object.defineProperty(win.navigator,'mediaSession',{value:media});
Object.defineProperty(win.navigator,'standalone',{value:true});
Object.defineProperty(win.navigator,'audioSession',{value:session});
const hide=value=>{
 Object.defineProperty(doc,'hidden',{value,configurable:true});
 doc.dispatchEvent(new win.Event('visibilitychange'));tick();
};
const at=Date.UTC(2026,11,16,15,0);
let t=at-600000;
const clock={times:{Isha:at},date:'2026-12-16',city:'Тюмень',format:String};
const track=n=>({title:'Surah '+n,kind:'quran',duration:55,src:'https://example.test/'+n,artist:'reader'});
const initial=[track(1),track(2),track(3),track(4)];
initial[0].urls=[initial[0].src,'https://example.test/verse-2'];
const plays=[],el=s=>doc.querySelector(s);
const audio={duration:30,currentTime:0,pause(){this.paused=true;this.onpause?.();},removeAttribute(){},load(){this.currentTime=0;},
 play(){this.paused=false;plays.push(this.src);if(begin)this.onplaying();return Promise.resolve();}};
const radio=mountRadioStation(el('main'),{initial,listener:true,host:{voice:()=>'warm',stop(){}},
 allowed:()=>allowed,readClock:()=>clock,now:()=>t,createAudio:()=>audio});
const stream=el('[data-track=stream]'),status=el('.rs-status');
const recover=()=>{online=true;win.dispatchEvent(new win.Event('online'));};
const drop=()=>{online=false;audio.onerror();assert.equal(foregroundAudioBusy(),false);assert.ok(status.textContent);};
const started=()=>stream.getAttribute('aria-pressed')==='true';
try{
 hide(true);stream.click();assert.equal(plays.length,0,'Do not start a programme in the background');
 hide(false);stream.click();
 assert.equal(session.type,'playback');
 audio.currentTime=11;hide(true);tick();tick();
 assert.equal(session.type,'playback');assert.equal(audio.currentTime,11);assert.equal(plays.length,1);
 audio.onended();
 assert.equal(session.type,'playback');assert.equal(plays.length,2);
 hide(false);assert.equal(plays.length,2);
 const verse=initial[0].urls[1];
 assert.equal(audio.src,verse);
 audio.currentTime=12.5;audio.ontimeupdate();
 const stale=audio.onended;
 audio.currentTime=0;drop();stale();tick();
 assert.equal(plays.length,2);
 assert.ok(started());recover();recover();
 assert.equal(plays.length,3);assert.equal(audio.src,verse);assert.equal(status.textContent,'');
 audio.onloadedmetadata();assert.equal(audio.currentTime,12.5);
 // Retry a transient online failure once. A failed reload before metadata must not lose position.
 audio.currentTime=14;audio.onerror();assert.equal(audio.src,verse);assert.equal(plays.length,4);
 audio.onerror();assert.equal(plays.length,4);assert.ok(!started());
 stream.click();audio.onloadedmetadata();assert.equal(audio.currentTime,14);
 drop();t=at-1000;tick();t=at;tick();assert.ok(audio.src.endsWith('adhan-mansour.mp3'));
 recover();assert.ok(audio.src.endsWith('adhan-mansour.mp3'));
 audio.onended();assert.equal(audio.src,verse);audio.onloadedmetadata();assert.equal(audio.currentTime,14);
 audio.onended();assert.equal(audio.src,initial[1].src);stream.click();
 for(const cancel of [
  ()=>stream.click(),
  ()=>{radio.tab('program');radio.tab('air');},
  ()=>{allowed=false;tick();allowed=true;},
  ()=>{setForegroundAudio('other',true);setForegroundAudio('other',false);},
  ()=>claimPlayback({}),
  ()=>radio.setProgram(initial)
 ]){
  stream.click();drop();const count=plays.length;cancel();recover();tick();
  assert.equal(plays.length,count);assert.ok(!started());assert.equal(foregroundAudioBusy(),false);
 }
 const count=plays.length;begin=false;stream.click();
 for(let i=0;i<3;i++)audio.onerror();
 assert.equal(plays.length,count+3);assert.ok(!started());
 radio.setProgram(initial);stream.click();audio.onerror({name:'NotAllowedError'});assert.ok(!started());
 begin=true;radio.setProgram(initial);stream.click();
 const first=plays.length;
 audio.currentTime=9.25;hide(true);audio.pause();
 assert.equal(audio.currentTime,9.25,'A lock interruption must not unload the verse');
 assert.equal(plays.length,first,'Never loop play() while iOS holds the session');
 hide(false);win.dispatchEvent(new win.Event('focus'));await Promise.resolve();
 assert.equal(plays.length,first+1);assert.equal(audio.currentTime,9.25);assert.equal(audio.src,initial[0].src);
 assert.equal(media.playbackState,'playing');
 hide(true);commands.get('pause')();hide(false);await Promise.resolve();
 assert.equal(plays.length,first+1,'Deliberate Control Center pause wins on return');assert(!started());
 commands.get('play')();assert.equal(plays.length,first+2);assert.equal(audio.currentTime,9.25);
 const state=value=>{session.state=value;session.dispatchEvent(new win.Event('statechange'));};
 hide(true);state('interrupted');audio.pause();state('active');await Promise.resolve();
 assert.equal(plays.length,first+3,'Confirmed session recovery resumes while locked');
 state('interrupted');audio.pause();state('active');claimPlayback({});await Promise.resolve();
 assert.equal(plays.length,first+3,'Another player takes precedence over pending recovery');
 assert.equal(media.metadata,null);delete session.state;hide(false);
 stream.click();drop();const before=plays.length;radio.dispose();recover();assert.equal(plays.length,before);
 assert.equal(session.type,'auto');
 // A foreground exit or lost document must not restart the common show.
 t=at-600000;
 let startedAt=t;
 const reopen=(id='current',listener=true)=>{
  const station=mountRadioStation(el('main'),{initial,listener,host:{voice:()=>'warm',stop(){}},
   allowed:()=>allowed,readClock:()=>clock,now:()=>t,createAudio:()=>audio});
  station.setBroadcast({id,tracks:initial,vocals:[],startedAt,elapsed:(t-startedAt)/1000});
  return station;
 };
 const press=()=>el('[data-track=stream]').click();
 const metadata=()=>{
  audio.duration=audio.src===verse?25:audio.src===initial[0].src?30:audio.src.endsWith('opening.mp3')?4.833:55;
  audio.onloadedmetadata();
 };
 const position=seconds=>assert.ok(Math.abs(audio.currentTime-seconds)<0.001,`Expected ${seconds}s, got ${audio.currentTime}s`);
 // Late entry is live, not a replay. Asr in Tyumen on 20 December.
 {
  const saved={...clock},original=t,asr=Date.parse('2026-12-20T13:44:00+05:00');
  const seen='salah:radio-day:Asr',option='salah:radio-adhan-schedule-v1';
  Object.assign(clock,{times:{Asr:asr},date:'2026-12-20',zone:'Asia/Yekaterinburg'});
  const join=(delay,listener=true)=>{
   t=asr+delay;startedAt=t-64833;
   const before=plays.length,station=reopen('late-asr',listener);
   assert.equal(plays.length,before,'Opening the page is silent');
   press();assert.equal(plays.length,before+1);
   return station;
  };
  const leave=s=>{press();s.dispose();};
  let s=join(75000);
  assert.ok(s.dockState().adhan,'13:45:15 in Tyumen should join the 13:44 Asr call');
  assert.match(audio.src,/Qatami/);position(75);
  const count=plays.length;
  t+=1500;audio.currentTime=0;audio.duration=132.075;audio.onloadedmetadata();position(76.5);
  tick();assert.equal(plays.length,count);
  s.toggleListening();t+=8000;s.toggleListening();position(84.5);
  assert.ok(s.dockState().adhan);
  t=asr+132075;audio.onended();
  assert.ok(!s.dockState().adhan&&s.listening());
  assert.equal(plays.length,count+2);
  assert.equal(audio.src,initial[2].src);metadata();position(7.075);
  leave(s);
  for(const delay of [0,120000,132000]){
   s=join(delay);assert.ok(s.dockState().adhan);position(delay/1000);leave(s);
   s=join(delay+50);assert.ok(s.dockState().adhan);position((delay+50)/1000);leave(s);
  }
  for(const delay of [132075,150000,600000]){
   s=join(delay);assert.ok(!s.dockState().adhan);leave(s);
  }
  // An alternate muezzin has a different end time and a shorter offline backup.
  win.localStorage.setItem('salah:radio-muezzin:Asr','nafees');
  begin=false;s=join(150000);assert.ok(s.dockState().adhan);position(150);
  audio.onerror();assert.ok(!s.dockState().adhan);leave(s);
  s=join(74000);t+=1000;audio.onerror();assert.match(audio.src,/adhan-mansour/);position(75);leave(s);
  begin=true;online=false;
  s=join(150000);assert.ok(!s.dockState().adhan);leave(s);
  online=true;win.localStorage.removeItem('salah:radio-muezzin:Asr');
  s=join(131000);t+=2000;audio.duration=132.075;audio.onloadedmetadata();
  assert.ok(!s.dockState().adhan,'Loading crossed the end of the call');leave(s);
  s=join(75000);audio.duration=74;audio.onloadedmetadata();
  assert.ok(!s.dockState().adhan,'Use actual media length once loaded');leave(s);
  // Probe both sides of the actual recording boundary for every voice.
  const ends={ 'mansour-fajr':186671,'basit-fajr':193236,'nawaf-fajr':221902,
   'toubar-fajr':288418,'mishary-fajr':187376,nafees:212820,qatami:132075,
   mansour:131553,mulla:198165,saad:219429,mishary:257149,basit:187120,hijazi:214395,
   zamel:173148,junayd:151463,dosari:182356,filkawi:214968 };
  for(const key of ['Fajr','Asr']){
   clock.times={[key]:asr};
   const pref='salah:radio-muezzin:'+key;
   for(const [id] of voicesFor(key)){
    const end=ends[id];assert.ok(end,id);
    win.localStorage.setItem(pref,id);
    s=join(end-1000);assert.ok(s.dockState().adhan,id);position(end/1000-1);leave(s);
    s=join(end);assert.ok(!s.dockState().adhan,id);leave(s);
    s=join(-1000);hide(true);t=asr+end-1000;hide(false);
    assert.ok(s.dockState().adhan,id);position(end/1000-1);leave(s);
    s=join(-1000);hide(true);t=asr+end;hide(false);
    assert.ok(!s.dockState().adhan,id);leave(s);
   }
   win.localStorage.removeItem(pref);win.localStorage.removeItem('salah:radio-day:'+key);
  }
  win.localStorage.setItem(option,'off');
  s=join(35000,false);assert.ok(!s.dockState().adhan);leave(s);
  win.localStorage.removeItem(option);
  clock.nativeAdhan=true;clock.reminders={enabled:true,prayers:{Asr:{adhan:true}}};
  s=join(35000);assert.ok(!s.dockState().adhan);leave(s);
  delete clock.nativeAdhan;delete clock.reminders;
  s=join(-1000);hide(true);t=asr+75000;hide(false);
  assert.ok(s.dockState().adhan,'Resume from background during the Asr call');position(75);
  const resumed=plays.length;tick();assert.equal(plays.length,resumed);leave(s);
  s=join(-1000);hide(true);t=asr+132075;hide(false);
  assert.ok(!s.dockState().adhan,'Skip an expired call on foreground');leave(s);
  win.localStorage.setItem('salah:radio-muezzin:Asr','nafees');
  s=join(-1000);hide(true);t=asr+150000;hide(false);
  assert.ok(s.dockState().adhan);position(150);leave(s);
  online=false;s=join(-1000);hide(true);t=asr+150000;hide(false);
  assert.ok(!s.dockState().adhan);leave(s);online=true;
  win.localStorage.removeItem('salah:radio-muezzin:Asr');
  s=join(-1000);hide(true);state('interrupted');audio.pause();t=asr+75000;
  state('active');await Promise.resolve();hide(false);delete session.state;
  assert.ok(s.dockState().adhan,'Resume after a system interruption during Asr');position(75);leave(s);
  // The media element can resume natively before either the JS clock or
  // the audio-session callback wakes up. Check the first sound, before tick().
  const observed={};
  s=join(-1000);hide(true);audio.pause();t=asr+75000;
  audio.paused=false;audio.onplaying();
  observed.nativePlaying=s.dockState().adhan&&Math.abs(audio.currentTime-75)<.001;
  hide(false);leave(s);
  s=join(-1000);hide(true);online=false;audio.onerror();
  assert(s.dockState().offline);t=asr+75000;
  const reconnectAt=plays.length;recover();
  observed.onlineFirst=s.dockState().adhan&&Math.abs(audio.currentTime-75)<.001&&plays.length===reconnectAt+1;
  hide(false);leave(s);
  s=join(10000);hide(true);t=asr+75000;hide(false);
  observed.frozenCall=s.dockState().adhan&&Math.abs(audio.currentTime-75)<.001;
  leave(s);
  s=join(10000);audio.onwaiting();t=asr+28000;audio.onplaying();
  observed.rebufferedCall=s.dockState().adhan&&Math.abs(audio.currentTime-28)<.001;
  leave(s);
  s=join(10000);hide(true);t=asr+132075;hide(false);
  observed.expiredCall=!s.dockState().adhan&&s.listening();
  leave(s);
  console.log('Locked station recovery',observed);
  assert(Object.values(observed).every(Boolean),'All locked station recoveries use live time');
  s=join(10000);const starts=plays.length;
  audio.onwaiting();t=asr+30000;audio.onplaying();position(30);
  // The seek itself can cause waiting. Never chase the same frozen position.
  audio.onwaiting();t+=2000;audio.onplaying();position(30);
  audio.currentTime=32;audio.onwaiting();t+=7000;audio.onplaying();position(39);
  assert.equal(plays.length,starts);
  audio.onwaiting();t=asr+132075;audio.onplaying();
  assert(!s.dockState().adhan&&s.listening());assert.equal(plays.length,starts+1);leave(s);
  s=join(20000);hide(true);audio.ended=true;audio.paused=true;t=asr+140000;
  hide(false);assert(!s.dockState().adhan&&s.listening(),'Missed ended event rejoins the station');
  audio.ended=false;leave(s);
  s=join(20000);commands.get('pause')();hide(true);t=asr+80000;hide(false);
  assert(s.dockState().paused);position(20);commands.get('play')();position(80);leave(s);
  s=join(-1000);hide(true);online=false;audio.onerror();t=asr+140000;recover();
  assert(!s.dockState().adhan&&s.listening(),'Expired before reconnect');hide(false);leave(s);
  begin=false;s=join(10000);hide(true);state('interrupted');audio.pause();
  assert(s.dockState().adhan&&s.dockState().paused,'Keep loading adhan during lock interruption');
  t=asr+75000;begin=true;state('active');await Promise.resolve();hide(false);delete session.state;
  assert(s.dockState().adhan);position(75);leave(s);
  begin=false;s=join(10000);const lockedStarts=plays.length;
  commands.get('pause')?.();assert(s.dockState().paused,'Lock screen Pause during adhan loading');
  hide(true);t=asr+75000;hide(false);assert.equal(plays.length,lockedStarts);
  begin=true;commands.get('play')();position(75);leave(s);
  s=join(10000);hide(true);audio.paused=true;t=asr+75000;
  const nativeStarts=plays.length;commands.get('play')();
  assert.equal(plays.length,nativeStarts+1,'Explicit Play after a missed pause during adhan');
  position(75);commands.get('play')();assert.equal(plays.length,nativeStarts+1);
  hide(false);leave(s);
  console.log('PASS stalled adhan seeks once per recovery, joins live after missed end and preserves intentional pause');
  s=join(-1000);s.toggleListening();const heldCount=plays.length;
  hide(true);t=asr+75000;hide(false);
  assert.equal(plays.length,heldCount,'A manual pause must survive foregrounding');leave(s);
  clock.nativeAdhan=true;clock.reminders={enabled:true,prayers:{Asr:{adhan:true}}};
  s=join(-1000);hide(true);t=asr+75000;hide(false);
  assert.ok(!s.dockState().adhan,'Native alarm owns this prayer');leave(s);
  delete clock.nativeAdhan;delete clock.reminders;
  win.localStorage.setItem(option,'off');
  s=join(-1000,false);hide(true);t=asr+75000;hide(false);
  assert.ok(!s.dockState().adhan,'Opt-out survives foregrounding');leave(s);
  win.localStorage.removeItem(option);
  s=join(-1000);s.toggleListening();t=asr+75000;s.toggleListening();
  assert.ok(s.dockState().adhan);position(75);leave(s);
  s=join(-1000);assert.ok(!s.dockState().adhan);
  t=asr;tick();assert.ok(s.dockState().adhan);position(0);leave(s);
  console.log('PASS adhan: Tyumen 13:45:15, delay, pause, system interruption, foreground and re-entry, 17 voice boundaries, fallback, native alarm and live return');
  win.localStorage.removeItem(seen);delete clock.zone;Object.assign(clock,saved);
  t=original;startedAt=t;audio.duration=30;
 }
 let desk=reopen('current',false);
 press();metadata();t+=4833;audio.currentTime=4.833;audio.onended();
 metadata();t+=30000;audio.currentTime=30;audio.onended();metadata();
 assert.equal(audio.src,verse);
 t+=12500;audio.currentTime=12.5;audio.ontimeupdate();
 const prior=plays.length;
 desk.dispose();t+=8000;
 desk=reopen();
 assert.equal(el('[data-action]').textContent,'Слушать эфир');
 assert.equal(plays.length,prior,'Reopening is silent until the listener requests playback');
 press();metadata();assert.equal(audio.src,verse,'Rejoin the verse on air without repeating the greeting');
 metadata();position(20.5);
 t+=500;audio.currentTime=21;audio.ontimeupdate();press();desk.dispose();
 t+=9000;desk=reopen();press();metadata();
 assert.equal(audio.src,initial[1].src,'Stopping locally does not stop the broadcast');position(5);
 desk.dispose();startedAt=t;
 desk=reopen('replacement');press();assert.match(audio.src,/opening.mp3/,'Do not carry position into a different broadcast');
 metadata();t+=4833;audio.currentTime=4.833;audio.onended();metadata();
 t+=10000;audio.currentTime=10;audio.ontimeupdate();desk.dispose();t+=121000;
 desk=reopen('replacement');press();metadata();
 assert.equal(audio.src,initial[2].src,'A long absence also rejoins the current slot');position(21);
 desk.dispose();
 // When the display sleeps the last pause or timeupdate may arrive before
 // ended. Do not rely on a polling timer, pageshow or a new user gesture.
 t=at+600000; // Keep these checks outside local prayer and alert windows.
 let source=audio.src,unloads=0;
 Object.defineProperty(audio,'src',{get:()=>source,set:value=>{
  source=value;audio.ended=false;audio.currentTime=0;audio.duration=NaN;
 }});
 audio.removeAttribute=key=>{if(key==='src')unloads++;};
 // A suspended page can miss the online event. Check both immediate and
 // delayed navigator updates, plus an explicit stop before returning.
 for(const mode of ['visible','delayed','stop']){
  startedAt=t-64833;
  desk=reopen('missed-online-'+mode);press();metadata();
  const beforeDrop=plays.length;
  online=false;audio.onerror();assert.ok(el('.rs-status').textContent);
  if(mode==='stop')press();
  hide(true);t+=8000;
  if(mode!=='delayed')online=true;
  hide(false);
  if(mode==='delayed'){
   assert.equal(plays.length,beforeDrop,'Stay silent while still offline');
   online=true;tick();
  }
  const expected=beforeDrop+(mode==='stop'?0:1);
  assert.equal(plays.length,expected,'Rejoin a waiting station only if still requested: '+mode);
  if(mode!=='stop'){metadata();position(13);}
  recover();tick();
  assert.equal(plays.length,expected,'Late online must not restart playback');
  desk.dispose();
 }

 for(const mode of ['locked','return','opening','manual']){
  hide(false);
  startedAt=mode==='opening'?t:t-64833;
  desk=reopen('suspended-'+mode);
  press();metadata();hide(true);
  const count=plays.length,oldEnd=audio.onended;
  if(mode==='manual')commands.get('pause')();
  t+=mode==='opening'?4833:50000;
  audio.currentTime=audio.duration;audio.paused=true;audio.ended=true;
  // Simulate iOS suspending delivery of both timeupdate and ended.
  if(mode==='locked')tick();else hide(false);
  assert.equal(plays.length,count+(mode==='manual'?0:1),'undelivered end: '+mode);
  if(mode!=='manual'){
   assert.equal(audio.src,mode==='opening'?initial[0].src:initial[2].src);
   metadata();position(0);
   oldEnd();audio.onended({type:'ended'});tick();
   assert.equal(plays.length,count+1,'late end cannot advance twice');
  }
  desk.dispose();
 }
 for(const listener of [true,false]){
  for(const signal of ['pause','timeupdate','ended','pause-ended','late-ended']){
   hide(false);startedAt=t-64833; // 5 seconds into the second surah
   desk=reopen('background-'+signal,listener);
   press();metadata();assert.equal(audio.src,initial[1].src);position(5);
   hide(true);
   const count=plays.length,clears=unloads,lateEnd=audio.onended;
   t+=50000;audio.currentTime=audio.duration;audio.paused=true;
   audio.ended=signal==='ended'||signal==='pause-ended';
   if(signal==='late-ended'){
    audio.currentTime=54.95;audio.onpause();
    assert.equal(plays.length,count,'a pause short of the end is not a transition');
    audio.currentTime=55;audio.ended=true;audio.onended({type:'ended'});
   }else if(signal==='pause-ended')audio.onpause();else audio['on'+signal]();
   assert.equal(audio.src,initial[2].src,signal+' must hand off before unlocking');
   assert.equal(unloads,clears,'no empty media source between recitations');
   metadata();lateEnd();audio.onended({type:'ended'});position(0);
   assert.equal(plays.length,count+1,'only one start per boundary');
   assert.equal(media.playbackState,'playing');
   t+=3100;audio.currentTime=3.1;hide(false);position(3.1);
   assert.equal(plays.length,count+1,'no repeat on return');
   desk.dispose();assert.ok(unloads>clears,'full stop releases the audio source');
  }
 }
 startedAt=t-64833;desk=reopen('manual-pause');press();metadata();hide(true);
 t+=50000;audio.currentTime=audio.duration;const manual=plays.length;
 commands.get('pause')();audio.ended=true;audio.onended();hide(false);
 assert.equal(plays.length,manual,'manual pause at the boundary wins');
 commands.get('play')();metadata();assert.equal(audio.src,initial[2].src);
 desk.dispose();
 startedAt=t-64833;desk=reopen('call-at-boundary');press();metadata();hide(true);
 t+=50000;const calls=plays.length;state('interrupted');
 audio.currentTime=audio.duration;audio.paused=true;audio.ended=true;
 audio.onpause();audio.onended();assert.equal(plays.length,calls);
 state('active');await Promise.resolve();metadata();
 assert.equal(plays.length,calls+1);assert.equal(audio.src,initial[2].src);
 desk.dispose();delete session.state;hide(false);
 // Lock-screen actions belong to the incoming source even while play()
 // has been requested but no playing event has arrived yet.
 for(const listener of [true,false]){
  for(const action of ['pause','stop','play']){
   hide(false);startedAt=t-64833;
   desk=reopen('loading-'+action,listener);press();metadata();hide(true);
   begin=false;t+=50000;audio.currentTime=55;audio.ended=true;audio.paused=true;audio.onended();
   assert.equal(audio.src,initial[2].src);const count=plays.length;
   assert.equal(media.playbackState,'playing');
   if(action==='play'){
    // A native pause during suspension without a delivered pause event.
    audio.paused=true;begin=true;t+=2000;commands.get('play')();
    assert.equal(plays.length,count+1,'system Play must resume a silently paused source');
    metadata();position(2);commands.get('play')();
    assert.equal(plays.length,count+1,'duplicate Play cannot restart healthy audio');
   }else{
    commands.get(action)();
    assert.ok(!desk.listening(),'lock-screen '+action+' must reach the loading surah');
    begin=true;hide(false);await Promise.resolve();t+=8000;tick();
    assert.equal(plays.length,count,'return must respect '+action);
    if(action==='pause'){
     commands.get('play')();metadata();position(8);
     assert.equal(plays.length,count+1);
    }else assert.equal(foregroundAudioBusy(),false);
   }
   desk.dispose();hide(false);
  }
 }
 for(const action of ['resume','cancel']){
  startedAt=t-64833;desk=reopen('native-pause-loading-'+action);press();metadata();hide(true);
  begin=false;t+=50000;audio.currentTime=55;audio.ended=true;audio.paused=true;audio.onended();
  const duringLoad=plays.length;
  audio.pause();
  assert.equal(typeof commands.get('play'),'function','native pause during loading must retain lock-screen Play');
  assert.equal(plays.length,duringLoad,'no autonomous retry while locked');
  begin=true;t+=8000;
  if(action==='resume'){
   commands.get('play')();metadata();position(8);
  }else commands.get('pause')();
  hide(false);await Promise.resolve();tick();
  assert.equal(plays.length,duringLoad+(action==='resume'?1:0),'only an intentional resume may start after explicit pause');
  desk.dispose();
 }
 startedAt=t-64833;desk=reopen('pending-play');press();metadata();hide(true);
 const originalPlay=audio.play;let rejectLoad;
 audio.play=function(){this.paused=false;plays.push(this.src);return new Promise((_,reject)=>{rejectLoad=reject;});};
 t+=50000;audio.currentTime=55;audio.ended=true;audio.paused=true;audio.onended();
 const loadingCount=plays.length;
 commands.get('pause')();audio.play=originalPlay;t+=2500;commands.get('play')();metadata();
 rejectLoad(Object.assign(new Error('interrupted by pause'),{name:'AbortError'}));await Promise.resolve();
 assert.equal(plays.length,loadingCount+1,'an obsolete play failure must not reload the current surah');
 assert.ok(desk.listening());position(2.5);
 desk.dispose();hide(false);
 state('active');startedAt=t-64833;
 desk=reopen('pause-before-end');press();metadata();hide(true);
 t+=50000;audio.currentTime=54.95;audio.pause();
 const beforeEnd=plays.length;tick();
 assert.equal(plays.length,beforeEnd,'never advance on a near-end pause alone');
 audio.currentTime=55;audio.ended=true;hide(false);
 assert.equal(plays.length,beforeEnd+1,'a system pause followed by an undelivered end must advance');
 assert.equal(audio.src,initial[2].src);desk.dispose();delete session.state;
 console.log('PASS lock screen during loading and missed end after system pause');
 console.log('PASS hidden broadcast handoff for studio and listener, no empty source or double start');
 console.log('PASS radio offline, exact verse and offset, bounded retry, local adhan, stale events, focus, stop, tabs, permission and disposal');
}finally{
 win.setInterval=set;win.clearInterval=clear;await win.happyDOM.abort();
}

