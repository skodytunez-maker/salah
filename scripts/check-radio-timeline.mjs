import {mountStudio} from '../dist/js/radio-studio.js';
import{RADIO_VOICES}from '../dist/js/radio-candidates.js';
import{createListeningMeter}from '../dist/js/reciter-popularity-core.js';
import{subscribeRadioListening,radioListeningState}from '../dist/js/radio-listening.js';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {mountRadioStation,radioIdent} from '../dist/js/radio-station.js';

// 4.833 s greeting, then 359.802 s passes. Hourly IDs wait for the full reading.
const track=(n,duration)=>({kind:'quran',duration,src:'https://example.test/'+n,title:n,artist:'reader'});
const programme={id:'show',tracks:[track('one',60),track('two',120),track('three',25)],vocals:['ya-mannan']};
const durations={one:60,two:120,three:25,v1:15,v2:7.25,v3:2.75,
 'ya-mannan.mp3':154.802,'opening.mp3':4.833,'clear-station.mp3':2.403,'clear-station-welcome.mp3':2.403};
async function listen(local,seconds,run,show=programme){
 const win=new Window({url:'https://example.test/'}),doc=win.document;
 doc.body.innerHTML='<main><div class="radio-pages"></div></main>';
 const calls=[],commands=new Map();
 Object.defineProperty(win.navigator,'audioSession',{value:{type:'auto'}});
 Object.defineProperty(win.navigator,'mediaSession',{value:{setActionHandler:(key,handler)=>commands.set(key,handler)}});
 let tick,online=true;
 Object.defineProperty(win.navigator,'onLine',{get:()=>online});
 win.setInterval=fn=>{tick=fn;return 101;};win.clearInterval=()=>{};
 const name=()=>audio.src.split('/').at(-1);
 const audio={
  currentTime:0,paused:true,pause(){this.paused=true;this.onpause?.();},removeAttribute(){},
  load(){this.currentTime=0;this.duration=NaN;},
  play(){this.paused=false;calls.push(name());return Promise.resolve();}
 };
 const station=mountRadioStation(doc.querySelector('main'),{listener:true,host:{voice:()=>'clear',stop(){}},
  allowed:()=>true,readClock:()=>({}),now:()=>local,createAudio:()=>audio});
 const click=()=>doc.querySelector('[data-track=stream]').click();
 const wait=ms=>{local+=ms;};
 const ready=()=>{
  audio.duration=durations[name()];assert.ok(audio.duration);
  const start=audio.onplaying;audio.onloadedmetadata();
  if(start===audio.onplaying)start();
 };
 const expect=(src,position)=>{
  assert.equal(name(),src);
  assert.ok(Math.abs(audio.currentTime-position)<0.001,`${src} at ${audio.currentTime}, expected ${position}`);
 };
 const connect=value=>{
  online=value;
  if(value)win.dispatchEvent(new win.Event('online'));else audio.onerror();
 };
 try{
  station.setBroadcast({...show,elapsed:seconds});
  assert.equal(calls.length,0);
  return await run({win,now:()=>local,click,commands,wait,tick,audio,station,calls,ready,expect,connect});
 }finally{station.dispose();await win.happyDOM.abort();}
}

await listen(40000,10,({wait,click,ready,station,expect})=>{
 click();ready();
 let paused=false;
 const resume=station.holdSpeech({paused:()=>paused,toggle(){paused=!paused;}});
 assert.ok(resume);station.tab('background');assert.ok(station.canPark());
 station.toggleListening();assert.ok(station.dockState().paused);
 station.toggleListening();assert.ok(station.dockState().sounding);
 wait(70000);station.releaseSpeech(resume);ready();expect('two',15.167);
 assert.ok(station.canPark());station.tab('air');expect('two',15.167);
});
await listen(40000,10,({station,click,ready,expect})=>{
 click();ready();station.tab('background');
 station.setBroadcast({...programme,elapsed:90,startedAt:1},false,true);
 assert.ok(station.canPark(),'Updated programme continues off-screen');
 ready();expect('two',25.167);
});
await listen(40000,10,({station,click,ready,audio,wait})=>{
 click();ready();
 assert.ok(audio.currentTime>0);
 assert.equal(station.audible('show'),false,'Joining at a live offset is not evidence of audible progress');
 wait(500);audio.currentTime+=.5;
 assert.equal(station.audible('show'),true);
 station.tab('background');wait(25);
 assert.equal(station.audible('show'),true,'Switching screens must not consume the latest playback sample');
 wait(4000);
 assert.equal(station.audible('show'),false,'Stalled playback expires');
 wait(1000);audio.currentTime+=1;
 assert.ok(station.audible('show'));
 audio.onwaiting();assert.equal(station.audible('show'),false,'Buffering clears the indicator immediately');
});
const readingShow={id:'reading',tracks:[{...track('two',120),surah:2,reciter:'ar.alafasy'}],vocals:[]};
await listen(40000,12.333,({wait,click,ready,audio,commands,station})=>{
 click();assert.equal(radioListeningState(),null);ready();
 assert.equal(radioListeningState().reciter,'ar.alafasy');
 assert.equal(radioListeningState().positionSeconds,7.5);
 wait(2000);audio.currentTime+=2;audio.ontimeupdate();
 audio.onwaiting();assert.equal(radioListeningState(),null);audio.onplaying();
 audio.muted=true;audio.onvolumechange();assert.equal(radioListeningState(),null);
 audio.muted=false;audio.onvolumechange();assert.equal(radioListeningState().status,'playing');
 commands.get('pause')();assert.equal(radioListeningState(),null);
 wait(20000);commands.get('play')();audio.onplaying();assert.equal(radioListeningState().positionSeconds,29.5);
 station.stopListening();assert.equal(radioListeningState(),null);
},readingShow);
// A locked phone can deliver ended without a final timeupdate. Keep the
// last seconds on the old reading, then rebase on the real next file.
const duo={id:'duo',tracks:[
 {...track('one',60),surah:95,reciter:'ar.alafasy'},
 {...track('two',120),surah:96,reciter:'ar.mahermuaiqly'}
],vocals:[]};
await listen(40000,59.833,({click,ready,audio,commands,station,wait,tick,win,now})=>{
 const totals=new Map(),meter=createListeningMeter({onProgress(id,n){
  totals.set(id,(totals.get(id)||0)+n);
 }});
 const sample=()=>meter.sample(radioListeningState()||{},now(),true);
 const transitions=[];
 const detach=subscribeRadioListening(event=>{sample();if(event)transitions.push(event);});
 try{
  click();ready();
  Object.defineProperty(win.document,'hidden',{value:true,configurable:true});
  win.document.dispatchEvent(new win.Event('visibilitychange'));
  wait(5000);audio.currentTime=60;audio.onended();ready();
  assert.equal(totals.get('ar.alafasy'),5);
  assert.equal(transitions.at(-1)?.handoff,true,'The real station signals a natural handoff in the background');
  assert.equal(radioListeningState()?.surah.number,96);
  wait(7000);audio.currentTime=7;audio.ontimeupdate();sample();
  assert.equal(totals.get('ar.mahermuaiqly'),7);
  station.syncBroadcast('duo',84.833);
  Object.defineProperty(win.document,'hidden',{value:false,configurable:true});
  win.document.dispatchEvent(new win.Event('visibilitychange'));tick();
  assert.equal(audio.currentTime,20);
  // Some engines apply currentTime synchronously without a seeked event.
  wait(3000);audio.currentTime=23;audio.ontimeupdate();
  commands.get('pause')();
  assert.equal(transitions.at(-1)?.stopped,true,'A pause is not a handoff');
  assert.equal(totals.get('ar.mahermuaiqly'),10,'no dropped time after live correction');
  wait(9000);commands.get('play')();audio.onplaying();
  wait(2500);audio.currentTime+=2.5;station.stopListening();
  assert.equal(totals.get('ar.mahermuaiqly'),12.5);
  assert.equal(radioListeningState(),null);
 }finally{detach();}
},duo);
// Neither the local clock nor a delay between opening the screen and tapping
// Listen changes the slot. The two independent listeners join at 72.333 s.
const first=await listen(3000,12.333,({wait,click,calls,ready,audio,expect})=>{
 wait(60000);click();ready();expect('two',7.5);assert.deepEqual(calls,['two']);
 return [audio.src,audio.currentTime];
});
await listen(Date.UTC(2026,11,16),72.333,({wait,tick,click,ready,audio,station,expect,calls,connect})=>{
 click();assert.deepEqual([audio.src,audio.currentTime],first);
 // A slow connection and a browser discarding the pre-metadata seek.
 wait(3250);audio.currentTime=0;ready();expect('two',10.75);
 station.syncBroadcast('old-show',999);tick();expect('two',10.75);
 station.syncBroadcast('show',82.833);tick();expect('two',18);
 assert.deepEqual(calls,['two'],'No reload to correct clock drift in the same file');
 station.toggleListening();wait(14000);tick();expect('two',18);assert.ok(audio.paused);
 station.toggleListening();expect('two',32);audio.onplaying();
 connect(false);wait(8000);assert.ok(station.dockState().offline);
 connect(true);ready();expect('two',40);
 const resume=station.holdSpeech();wait(90000);station.releaseSpeech(resume);
 ready();expect('three',10);
 click();wait(20000);tick();assert.ok(audio.paused);
 click();ready();expect('ya-mannan.mp3',5);
 assert.ok(!calls.includes('opening.mp3'));
});

// Exercise the real speech handoff and playback audio category together.
// The only substitutes here are the device, desk API and WebRTC transport.
for(const role of ['host','listener','muted','blocked']){
 await listen(40000,10,async({win,wait,click,ready,station,expect,calls,audio})=>{
  const doc=win.document,isHost=role==='host';
  const session=win.navigator.audioSession;
  click();ready();assert.equal(session.type,'playback');
  let refresh,disconnected,closed=0,opened=0,mode;
  win.setInterval=f=>{refresh=f;return 302;};
  const mic={enabled:true,readyState:'live',stop(){this.readyState='ended';}};
  Object.defineProperty(win.navigator,'mediaDevices',{value:{getUserMedia:async()=>{
   mode=session.type;return {getAudioTracks:()=>[mic]};
  }}});
  const panel=doc.createElement('section');doc.querySelector('.radio-station').append(panel);
  const state={room:isHost?null:'room',host:false,chat:true,media:true,queue:[],blocked:[],messages:[]};
  const studio=mountStudio(panel,{station,id:'show',staff:isHost,allowed:()=>true,
   request:async({action})=>{
    if(action==='mic')Object.assign(state,{room:'room',host:true});
    if(action==='leave')Object.assign(state,{room:null,host:false});
    return {...state,...(action==='mic'||action==='listen'?{token:'mock'}:{})};
   },
   transport:async(s,track,container,blocked,end)=>{
    opened++;disconnected=end;assert.ok(audio.paused);
    if(isHost)assert.equal(track.enabled,false);else assert.ok(!track);
    if(role==='blocked')blocked();
    return {close(){closed++;},mute(){},update(){}};
   }
  });
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  try{
   await flush();
   if(isHost){
    const button=panel.querySelector('.rb-voice .rb-primary');assert.ok(button);
    button.click();await flush();
    assert.equal(mode,'auto','The real radio player must relinquish playback-only mode before capture');
    assert.equal(mic.enabled,true);
   }
   assert.equal(opened,1);
   if(role==='muted')station.toggleListening();
   wait(70000);
   disconnected();await flush();
   assert.equal(closed,1);
   if(isHost)assert.equal(mic.readyState,'ended');
   if(role==='muted'){assert.ok(audio.paused);assert.equal(calls.length,1);return;}
   assert.equal(typeof audio.onloadedmetadata,'function',role+' returns to the live programme');
   ready();expect('two',15.167);assert.equal(session.type,'playback');
   assert.deepEqual(calls,['one','two'],'Resume only once at the live clock');
  }finally{studio.dispose();}
 });
}

// Resume always joins the current broadcast, even across track boundaries.
await listen(8000,52.833,({click,commands,ready,wait,tick,audio,station,expect})=>{
 click();ready();expect('one',48);
 station.toggleListening();wait(20000);tick();assert.ok(audio.paused);
 station.toggleListening();ready();expect('two',8);
 commands.get('pause')();wait(120000);tick();assert.ok(audio.paused);
 commands.get('play')();ready();expect('three',8);
 commands.get('pause')();wait(5000);tick();click();ready();expect('three',13);
});

// A metadata wait can itself cross a boundary. A stale event from the previous
// source must not undo the switch or cause the current file to restart.
await listen(8000,63.833,({click,wait,ready,expect,audio,calls})=>{
 click();const stale=audio.onloadedmetadata;
 wait(3750);ready();ready();stale();expect('two',2.75);
 assert.deepEqual(calls,['one','two']);
});
await listen(50000,363.635,({click,wait,ready,expect,audio,calls})=>{
 click();ready();expect('ya-mannan.mp3',153.802);
 wait(1000);audio.currentTime=154.802;audio.onended();ready();expect('one',0);
 assert.deepEqual(calls,['ya-mannan.mp3','one']);
});
await listen(90000,3600,({click,wait,ready,expect,audio,calls})=>{
 click();ready();expect('ya-mannan.mp3',151.949);
 wait(2853);audio.currentTime=154.802;audio.onended();ready();expect('clear-station.mp3',0);
 wait(2403);audio.currentTime=2.403;audio.onended();ready();expect('one',0);
 assert.deepEqual(calls,['ya-mannan.mp3','clear-station.mp3','one']);
});
// Normal handoffs must survive slow metadata and playing events without
// jumping into the middle of the ident or the opening of a recitation.
await listen(90000,3600,({click,wait,ready,expect,audio,tick,calls})=>{
 click();ready();wait(3000);audio.currentTime=154.802;audio.onended();
 wait(1300);ready();expect('clear-station.mp3',0);
 wait(1700);audio.currentTime=1.7;tick();expect('clear-station.mp3',1.7);
 wait(703);audio.currentTime=2.403;audio.onended();
 wait(1100);ready();expect('one',0);
 wait(2000);audio.currentTime=2;tick();expect('one',2);
 assert.deepEqual(calls,['ya-mannan.mp3','clear-station.mp3','one']);
});
await listen(8000,63.833,({click,wait,ready,expect,audio,tick,station})=>{
 click();ready();wait(1200);audio.currentTime=60;audio.onended();
 wait(1800);ready();expect('two',0);
 wait(3000);audio.currentTime=3;tick();expect('two',3);
 station.toggleListening();wait(8000);station.toggleListening();audio.onplaying();expect('two',13);
});
// Exercise the common transition for each radio voice without network requests.
const rotation=RADIO_VOICES.map((id,i)=>{
 const name='reading-'+i;
 durations[name]=40;
 return {...track(name,40),reciter:id,artist:id};
});
await listen(0,0,({click,ready,audio,expect,tick,wait,calls})=>{
 click();ready();audio.preservesPitch=true;audio.playbackRate=1;
 wait(4833);audio.currentTime=4.833;audio.onended();
 for(const {title} of rotation){
  wait(360);ready();expect(title,0);
  wait(2000);audio.currentTime=2*audio.playbackRate;tick();
  assert.ok(audio.currentTime>=2&&audio.currentTime<=2.031);
  wait(Math.round((40-audio.currentTime)*1000/audio.playbackRate));
  audio.currentTime=40;audio.onended();
 }
 assert.deepEqual(calls,['opening.mp3',...rotation.map(r=>r.title),rotation[0].title]);
},{...programme,tracks:rotation,vocals:[]});
await listen(2000,3604.103,({click,ready,expect})=>{
 click();ready();expect('clear-station.mp3',1.25);
});
await listen(30000,1.125,({click,wait,tick,audio,station,ready,expect,calls})=>{
 click();ready();expect('opening.mp3',1.125);
 wait(3708);audio.currentTime=4.833;audio.onended();ready();expect('one',0);
 click();station.syncBroadcast('show',187.833);tick();
 assert.equal(station.dockState().title,'three');
 assert.ok(audio.paused);assert.deepEqual(calls,['opening.mp3','one']);
 wait(2500);click();ready();expect('three',5.5);
});
// After a forward jump of the phone's clock, the next authoritative sample
// corrects the position even when the device has moved into another slot.
await listen(8000,52.833,({click,wait,tick,station,ready,expect})=>{
 click();ready();expect('one',48);
 wait(20000);tick();ready();expect('two',8);
 station.syncBroadcast('show',54.833);tick();ready();expect('one',50);
});
// At 20:25 a 75 s file occupied a 115 s slot. The next recording must
// continue forward through the two-second alignment checks.
await listen(0,94.833,({click,ready,audio,expect,tick,wait,calls})=>{
 click();ready();ready();expect('two',0);
 for(let i=1;i<=16;i++){wait(2000);audio.currentTime=i*2;tick();expect('two',i*2);}
 assert.deepEqual(calls,['one','two']);
},{...programme,vocals:[],tracks:[track('one',115),track('two',120)]});
// Run the entire default rotation. Check the first ten seconds of every
// source through metadata, repeated playing events and two-second polls.
const source=await readFile(new URL('../dist/js/radio-preview.js',import.meta.url),'utf8');
const starter=JSON.parse(source.match(/const starter=(\[.*\]);/)[1]);
assert.equal(starter.length,35);
const readings=starter.map(([n,d])=>{durations['s'+n]=d;return track('s'+n,d);});
await listen(0,4.833,({click,ready,audio,expect,tick,wait,calls,station})=>{
 let start=4.833;
 click();
 for(const {title,duration} of readings){
  ready();expect(title,0);
  for(let i=1;i<=5;i++){
   wait(2000);audio.currentTime+=2;
   station.syncBroadcast('show',start+i*2-2.3,2400);
   tick();audio.onplaying();expect(title,i*2);
  }
  start+=duration;
  wait(Math.round((duration-10)*1000));audio.currentTime=duration;audio.onended();
 }
 ready();expect(readings[0].title,0);
 assert.deepEqual(calls,[...readings.map(t=>t.title),readings[0].title]);
},{...programme,vocals:[],tracks:readings});
// A late clock sample around a boundary must not replay the basmala.
await listen(0,64.833,({click,ready,audio,expect,tick,wait,station,calls})=>{
 click();ready();wait(2200);audio.currentTime=2.2;
 station.syncBroadcast('show',64.933,2200);tick();audio.onplaying();expect('two',2.2);
 wait(2000);audio.currentTime=4.2;tick();expect('two',4.2);
 assert.deepEqual(calls,['two']);
});
const multipart={...programme,tracks:[{...track('v1',25),urls:['v1','v2','v3']},track('two',120)],vocals:[]};
await listen(15000,24.833,({click,wait,ready,expect,audio,calls})=>{
 click();ready();ready();expect('v2',5);
 wait(2250);audio.currentTime=7.25;audio.onended();ready();expect('v3',0);
 wait(2750);audio.currentTime=2.75;audio.onended();ready();expect('two',0);
 assert.deepEqual(calls,['v1','v2','v3','two']);
},multipart);
console.log('PASS shared radio clock, delayed Listen, independent devices, clock correction, reconnect, pause, speech, rotation, hourly cue and verse boundaries');
// A late listener can go straight to the correct verse without playing
// the earlier files to discover their durations.
await listen(15000,24.833,({click,wait,ready,expect,audio,calls})=>{
 click();ready();expect('v2',5);
 wait(2250);audio.currentTime=7.25;audio.onended();ready();expect('v3',0);
 wait(2750);audio.currentTime=2.75;audio.onended();ready();expect('two',0);
 assert.deepEqual(calls,['v2','v3','two']);
},{...multipart,tracks:[{...multipart.tracks[0],verseSeconds:[15,7.25,2.75]},multipart.tracks[1]]});

// The next schedule can be reached from ended without any active tab poll.
const night={id:'all-day',vocals:[],startedAt:10000,dayUntil:74833,continuous:true,
 tracks:[track('one',60)],roll:()=>({...night,startedAt:74833,dayUntil:199666,tracks:[track('two',120)]})};
await listen(4000,63.833,({click,wait,audio,ready,expect,calls,station})=>{
 click();ready();expect('one',59);
 wait(1000);audio.currentTime=60;audio.onended();ready();expect('opening.mp3',0);
 wait(4833);audio.currentTime=4.833;audio.onended();ready();expect('two',0);
 assert.deepEqual(calls,['one','opening.mp3','two']);
 assert.equal(station.programme().startedAt,74833);
},night);
await listen(4000,63.833,({click,wait,ready,expect})=>{
 wait(15833);click();ready();expect('two',10);
},night);
console.log('PASS 24/7 handoff during listening and delayed join without restarting the previous programme.');

const original={...programme,startedAt:1000,vocals:[]};
await listen(3000,72.333,({station,audio,calls,click,ready,expect,wait})=>{
 click();ready();expect('two',7.5);
 const next={...original,elapsed:72.333,tracks:[...original.tracks.slice(0,2),track('v1',15)]};
 station.setBroadcast(next,false,true);
 expect('two',7.5);assert.deepEqual(calls,['two']);assert.ok(!audio.paused);
 wait(112500);audio.onended();ready();expect('v1',0);
 click();station.setBroadcast({...next,elapsed:184.833,tracks:[...next.tracks,track('v2',7.25)]},false,true);
 assert.ok(audio.paused);assert.deepEqual(calls,['two','v1']);
},original);
console.log('PASS revised tail keeps active audio, follows replacement and respects pause');

// A listener joining the second ID hears the same recording and offset.
const {radioTimeline,RADIO_IDENT_MS}=await import('../dist/js/radio-rotation.js');
const queue=[track('one',60)];
const clock=radioTimeline(queue);
const other=radioTimeline(queue);
let cursor=0;
const ids=[];
while(ids.length<10){
 const slot=clock(cursor);
 if(slot.key==='station'){
  const ident=radioIdent(slot,0,queue[0]);
  ids.push(ident);
  assert.equal(ident,radioIdent(other(cursor+1.25),0,queue[0]));
  assert.equal(slot.until-slot.from,RADIO_IDENT_MS);
  for(const voice of ['clear','warm']){
   const file=voice+'-'+ident+'.mp3';
   const asset=await readFile(new URL('../dist/assets/radio-host/'+file,import.meta.url));
   assert.ok(asset.length>20000);
   assert.ok((await readFile(new URL('../dist/sw.js',import.meta.url),'utf8')).includes('/radio-host/'+file+'"'));
  }
  if(ids.length===2)await listen(42000,cursor+1.25,({click,ready,expect,audio,wait})=>{
   click();ready();expect('clear-station-welcome.mp3',1.25);
   wait(1153);audio.currentTime=2.403;audio.onended();ready();expect('one',0);
  },{id:'show',tracks:queue,vocals:[],startedAt:0});
 }
 cursor=slot.until/1000;
}
assert.equal(new Set(ids).size,10);
assert.equal(radioIdent(null,0,queue[0]),'station');
console.log('PASS: shared rotating IDs, actual mid-ID join, next surah, offline voice assets');

// A retained iPhone player can report playing after returning without decoding.
// Live clock corrections must never count as audio progress.
function visible(win,show){
 Object.defineProperty(win.document,'hidden',{value:!show,configurable:true});
 win.document.dispatchEvent(new win.Event('visibilitychange'));
}
await listen(40000,10,({win,wait,click,ready,tick,audio,calls,expect,station})=>{
 click();ready();visible(win,false);wait(8000);visible(win,true);
 for(let i=0;i<2;i++){wait(2000);tick();}
 assert.equal(calls.length,2,'A frozen audio clock must rejoin once after foreground return');
 ready();expect('one',17.167);
 wait(2000);audio.currentTime+=2;tick();
 assert.ok(station.audible('show'));
});

await listen(40000,10,({win,wait,click,ready,tick,audio,calls,station,commands})=>{
 click();ready();visible(win,false);wait(8000);visible(win,true);
 audio.currentTime+=.5;wait(2000);tick();wait(3000);tick();
 assert.equal(calls.length,1,'healthy return');
 visible(win,false);commands.get('pause')();visible(win,true);wait(5000);tick();
 assert.equal(calls.length,1);assert.ok(station.dockState().paused);
});
await listen(40000,10,({win,wait,click,ready,tick,audio,calls,station})=>{
 click();ready();visible(win,false);audio.seeking=true;wait(8000);visible(win,true);
 win.document.dispatchEvent(new win.Event('visibilitychange'));
 wait(4000);tick();assert.equal(calls.length,2,'stuck seek');
 wait(13000);tick();wait(4000);tick();
 assert.equal(calls.length,2,'no retry loop');assert.equal(station.listening(),false);
});

await listen(40000,10,({win,wait,click,ready,tick,audio,calls,station,expect})=>{
 click();ready();win.dispatchEvent(new win.Event('pagehide'));wait(9000);
 win.dispatchEvent(new win.Event('pageshow'));wait(3200);tick();
 assert.equal(calls.length,2,'Resume from a cached page without visibilitychange');
 ready();expect('one',17.367);station.stopListening();wait(15000);tick();
 assert.equal(calls.length,2);assert.equal(station.listening(),false);
});
await listen(40000,10,({win,wait,click,ready,tick,audio,calls,station,commands})=>{
 click();ready();visible(win,false);wait(5000);visible(win,true);
 wait(1000);commands.get('pause')();wait(4000);tick();
 assert.equal(calls.length,1,'Pause during return cancels pending recovery');assert.ok(station.dockState().paused);
});

// One complete daily show: full surah, announcement, original verse, meaning, next day.
{
 const {minuteLength}=await import('../dist/js/radio-rotation.js');
 const cutoff=64833,end=cutoff+minuteLength(0);
 Object.assign(durations,{'clear-minute.mp3':3.449,'6095.mp3':4.425,'verse-94-5.mp3':3.834});
 const show={id:'daily-close',tracks:[track('one',60)],vocals:[],startedAt:0,continuous:true,episode:0,dayUntil:end,
  roll:()=>({...show,startedAt:end,dayUntil:end*2,tracks:[track('two',120)],episode:1})};
 await listen(90000,63.833,({click,ready,wait,station,expect,calls,audio})=>{
  click();ready();expect('one',59);
  const finish=ms=>{wait(ms);audio.currentTime=audio.duration;audio.onended();ready();};
  finish(1000);expect('clear-minute.mp3',0);
  assert.equal(station.dockState().title,'Минута с Кораном');
  assert.equal(station.programme().minuteAt,cutoff);
  finish(3449);expect('6095.mp3',0);
  assert.match(station.dockState().artist,/Афаси/);
  finish(4425);expect('verse-94-5.mp3',0);
  assert.match(station.dockState().artist,/Кулиев/);
  finish(3834);expect('opening.mp3',0);
  finish(4833);expect('two',0);
  assert.equal(calls.length,6);
 },show);
 await listen(70000,70.282,({click,ready,wait,station,expect})=>{
  click();ready();expect('6095.mp3',2);
  station.toggleListening();wait(3425);station.toggleListening();ready();
  expect('verse-94-5.mp3',1);
 },show);
}


// A foreground correction can replace the active source before the first
// progress sample. Never mistake a clock-driven seek for decoded audio.
for(const mode of ['stalled','recovered','healthy','slow','user','cached','missed-end']){
 await listen(40000,10,({win,wait,click,ready,tick,audio,calls,station,commands,expect})=>{
  click();ready();
  if(mode==='cached')win.dispatchEvent(new win.Event('pagehide'));
  else visible(win,false);
  wait(71000);
  if(mode==='missed-end'){
   audio.ended=true;audio.paused=true;audio.currentTime=audio.duration;
   const play=audio.play;audio.play=function(){this.ended=false;return play.call(this);};
  }
  if(mode==='user')commands.get('pause')();
  if(mode==='cached')win.dispatchEvent(new win.Event('pageshow'));
  else visible(win,true);
  if(mode==='user'){
   wait(30000);tick();assert.deepEqual(calls,['one']);assert.ok(station.dockState().paused);return;
  }
  assert.deepEqual(calls,['one','two']);
  if(mode!=='slow')ready();
  for(let i=0;i<15;i++){
   if(mode==='slow'&&i===4)ready();
   if(mode==='healthy'||mode==='slow'&&i>=4||mode==='recovered'&&calls.length===3)audio.currentTime+=2;
   const before=calls.length;wait(2000);tick();if(calls.length>before)ready();
  }
  if(mode==='healthy'||mode==='slow'){
   assert.deepEqual(calls,['one','two']);assert.ok(station.audible('show'));return;
  }
  assert.deepEqual(calls,['one','two','two'],mode+' should retry exactly once');
  if(mode==='recovered'){expect('two',46.167);assert.ok(station.audible('show'));}
  else assert.equal(station.listening(),false,mode+' must exit the silent playing state');
 });
}
console.log('PASS foreground source replacement, silent clock, bounded retry, cached return, slow start and user pause');
