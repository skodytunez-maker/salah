import assert from 'node:assert/strict';
import{createQuranSession}from '../dist/js/quran-session.js';
import{createQuranPlayer}from '../dist/js/quran-audio.js';
import{createMediaSession}from '../dist/js/media-session.js';
// A device may expose MediaSession but reject only chapter actions.
{
 const keys={},os={setActionHandler(action,handler){if(action==='nexttrack')throw Error('unsupported');keys[action]=handler;}};
 const remote=createMediaSession({nav:{standalone:true,mediaSession:os},Metadata:null});
 const controls={seekforward(){},seekbackward(){},nexttrack(){},previoustrack(){}};
 remote.update({status:'playing',title:'1',preferChapters:true},controls);
 assert.equal(typeof keys.seekforward,'function');
 assert.equal(typeof keys.seekbackward,'function');
 remote.clear();
}
const handlers={},native={setActionHandler(n,f){handlers[n]=f;},setPositionState(v){this.position=v;}};class Metadata{constructor(info){Object.assign(this,info);}}
const appleAudioSession={type:'auto'},appleDoc=new EventTarget(),appleWin=new EventTarget();appleDoc.hidden=false;appleDoc.hasFocus=()=>!appleDoc.hidden;
const tracks=[],surah=n=>({number:n,verses:[{number:1,ayah:1}]}),catalog={surahs:Array.from({length:114},(_,i)=>({number:i+1,name:'Сура '+(i+1)}))};
class Audio{constructor(src){this.src=src;this.paused=true;this.currentTime=0;this.duration=100;this.readyState=1;this.plays=0;tracks.push(this);}async play(){this.plays++;this.paused=false;this.onplay?.();}pause(){this.paused=true;this.onpause?.();}}
const media=createMediaSession({nav:{mediaSession:native},Metadata});const session=createQuranSession({media,load:async n=>surah(n),loadCatalog:async()=>catalog,createPlayer:opts=>createQuranPlayer({...opts,audioNavigator:{standalone:true,audioSession:appleAudioSession},audioDocument:appleDoc,audioWindow:appleWin,getAudio:async()=>null,loadTimings:async()=>null,createAudio:src=>new Audio(src)})});
const flush=async()=>{for(let i=0;i<4;i++)await new Promise(r=>setImmediate(r));};
await session.start(surah(1),'ar.badralturki');await flush();const first=tracks.at(-1);assert.equal(native.metadata.title,'Сура 1');assert.equal(native.playbackState,'playing');first.currentTime=20;first.ontimeupdate();assert.equal(native.position.position,20);assert.equal(native.position.duration,100);
appleDoc.hidden=true;appleDoc.dispatchEvent(new Event('visibilitychange'));
const controlCenter=action=>{if(appleAudioSession.type!=='playback'||!native.metadata||typeof handlers[action]!=='function')return false;handlers[action]();return true;};
assert.equal(controlCenter('pause'),true);assert.equal(first.paused,true);assert.equal(appleAudioSession.type,'playback');assert.equal(native.playbackState,'paused');await flush();assert.equal(first.paused,true,'No automatic resume after pause');assert.equal(controlCenter('play'),true,'System play must remain routable');await flush();assert.equal(first.paused,false);assert.equal(first.currentTime,20);assert.equal(tracks.at(-1),first);assert.equal(controlCenter('pause'),true);assert.equal(first.paused,true);
handlers.seekto({seekTime:30});assert.equal(first.currentTime,30);assert.equal(first.paused,true,'Seeking paused media cannot auto-play');handlers.play();await flush();assert.equal(first.paused,false);assert.equal(tracks.at(-1),first);handlers.seekforward({seekOffset:10});assert.equal(first.currentTime,40);handlers.nexttrack();await flush();assert.equal(session.state.surah.number,2);assert.equal(first.src,'');assert.equal(native.metadata.title,'Сура 2');handlers.previoustrack();await flush();assert.equal(session.state.surah.number,1);
const current=tracks.at(-1),nativePlays=current.plays,source=current.src;current.currentTime=47;
current.paused=true;current.onpause();assert.equal(session.state.status,'paused');await flush();assert.equal(current.plays,nativePlays,'Native pause does not schedule recovery');
current.paused=false;current.onplay();assert.equal(session.state.status,'loading');assert.equal(native.position,undefined);assert.equal(current.currentTime,47);current.currentTime=47.25;current.ontimeupdate();assert.equal(session.state.status,'playing');assert.equal(native.playbackState,'playing');assert.equal(current.plays,nativePlays,'Direct native Play needs no second app play() call');assert.equal(current.src,source);assert.equal(appleAudioSession.type,'playback');
current.pause();await flush();assert.equal(session.state.status,'paused','A subsequent native Pause remains authoritative after native Play');assert.equal(native.playbackState,'paused');assert.equal(current.plays,nativePlays);
handlers.stop();assert.equal(session.state.status,'stopped');assert.equal(native.metadata,null);assert.equal(appleAudioSession.type,'auto');assert.ok(Object.values(handlers).every(v=>v===null));console.log('PASS: Quran lock-screen pause/resume, same audio, elapsed time, paused seek, previous/next surah, direct native Play without duplicate play(), authoritative native Pause and owner cleanup');

// iOS can acknowledge Play while the buffered element is still frozen.
for(const scenario of ['command','native','pause','seek','buffering','visible-command']){
 const nativePlay=scenario==='native';
 let timerId=0;
 const timers=new Map(),systems={};
 const nav={standalone:true,audioSession:{type:'auto',state:'active'}};
 const page=new EventTarget();page.hidden=false;
 const playHistory=[];
 class BufferedAudio extends Audio{
  readyState=scenario==='buffering'?2:4;
  play(){playHistory.push(this.currentTime);return super.play();}
 }
 const nativeFixture={setActionHandler(n,fn){systems[n]=fn;},setPositionState(value){this.position=value;}};
 const fixture=createQuranSession({
  media:createMediaSession({nav:{mediaSession:nativeFixture},Metadata}),
  load:async n=>surah(n),loadCatalog:async()=>catalog,
  createPlayer:opts=>createQuranPlayer({...opts,audioNavigator:nav,audioDocument:page,audioWindow:new EventTarget(),getAudio:async()=>null,loadTimings:async()=>null,
   createAudio:src=>new BufferedAudio(src),setTimer(fn,ms){const id=++timerId;timers.set(id,{fn,ms});return id;},clearTimer:id=>timers.delete(id)})
 });
 await fixture.start(surah(1),'ar.badralturki');await flush();
 const element=tracks.at(-1),originalSource=element.src;
 page.hidden=scenario!=='visible-command';page.dispatchEvent(new Event('visibilitychange'));
 element.currentTime=37;systems.pause();
 if(nativePlay){element.paused=false;element.onplay();}
 else systems.play();
 await flush();
 assert.equal(fixture.state.status,'loading','Acknowledging a system Play does not prove playback restarted');
 assert.equal(nativeFixture.playbackState,'paused','The OS must not receive a playing hint while verifying audio');
 assert.equal(nativeFixture.position,undefined,'The OS must not receive a position to extrapolate while resumed audio is unconfirmed');
 const tick=async()=>{
  assert.equal(timers.size,1,'At most one watchdog is scheduled');
  const [id,timer]=timers.entries().next().value;timers.delete(id);timer.fn();await flush();
 };
 if(scenario==='buffering'){
  assert.equal([...timers.values()][0].ms,15000,'An unbuffered resume is given the usual buffering allowance');
  await tick();
  assert.equal(fixture.state.status,'paused','An unbuffered frozen start returns to its original pause');
  assert.equal(element.currentTime,37);
  assert.equal(nativeFixture.position.position,37,'The confirmed pause restores the real timeline');
  assert.equal(playHistory.length,2,'Avoid replaying unavailable media');
  fixture.stop();continue;
 }
 if(scenario==='pause'){
  const stale=[...timers.values()][0].fn;
  systems.pause();stale();await flush();
  assert.equal(fixture.state.status,'paused','A later explicit Pause cancels verification and retry');
  assert.equal(playHistory.length,2);
  fixture.stop();
  assert.equal(timers.size,0);
  continue;
 }
 if(scenario==='seek'){
  systems.seekto({seekTime:45});element.ontimeupdate();
  assert.equal(fixture.state.status,'loading','A programmatic seek cannot confirm resume before seek events arrive');
  element.seeking=true;element.currentTime=50;element.ontimeupdate();
  assert.equal(fixture.state.status,'loading');
  element.seeking=false;element.onseeked();
  assert.equal(fixture.state.status,'loading','A seek updates the position without confirming playback');
  element.currentTime=50.25;element.ontimeupdate();
  assert.equal(fixture.state.status,'playing');
  assert.equal(playHistory.length,2,'An advancing audio track needs no replay');
  fixture.stop();
  continue;
 }
 const firstCount=playHistory.length;
 assert.equal([...timers.values()][0].ms,4000);
 await tick();
 assert.equal(playHistory.length,firstCount+1,'Retry a buffered false start once');
 assert.equal(playHistory.at(-1),37);
 assert.equal(element.src,originalSource,'Do not reload the file or discard the position');
 assert.equal(tracks.at(-1),element);
 if(nativePlay){
  await tick();
  assert.equal(fixture.state.status,'paused','A second false start leaves the track paused');
  assert.equal(element.paused,true);
  assert.equal(playHistory.length,firstCount+1);
 }else{
  element.currentTime=37.25;element.ontimeupdate();
  assert.equal(fixture.state.status,'playing','Advancing the actual media clock confirms playback');
  assert.equal(nativeFixture.playbackState,'playing');
  assert.equal(nativeFixture.position.position,37.25);
  assert.equal([...timers.values()][0].ms,15000,'Normal playback uses the existing watchdog');
 }
 fixture.stop();
 assert.equal(timers.size,0);
}
console.log('PASS: frozen lock-screen starts hidden, one same-source replay, verified media time and bounded fallback.');

// iPhone Home Screen: the web process may not drain timers or IndexedDB callbacks
// during a lock. A new explicit remote command must not rely on either one.
for(const scenario of ['next','nextSilent','stale','frozen','pending','silent','advanced','inactive']){
 let stamp=0,mode='normal',releasePending;
 const commands={},writes=[],streams=[],page=new EventTarget();
 const system={setActionHandler(key,fn){commands[key]=fn;},setPositionState(){}};
 let category='auto';
 const apple={get type(){return category;},set type(value){writes.push(value);category=value;}};
 if(scenario==='inactive')apple.state='inactive';
 const nav={standalone:true,audioSession:apple,mediaSession:system};
 class LockedAudio extends Audio{
  readyState=4;
  play(){
   streams.push([this.src,this.currentTime]);
   if(mode==='pending'){mode='normal';return new Promise(resolve=>{releasePending=resolve;});}
   if(mode==='silent'){mode='normal';return Promise.resolve();}
   return super.play();
  }
 }
 const fixture=createQuranSession({
  media:createMediaSession({nav,Metadata}),
  createAudio:src=>new LockedAudio(src),getAudio:async()=>null,watchAudio:()=>()=>{},
  load:async n=>surah(n),loadCatalog:async()=>catalog,
  createPlayer:opts=>createQuranPlayer({...opts,audioNavigator:nav,audioDocument:page,now:()=>stamp,
    getAudio:async()=>null,loadTimings:async()=>null,setTimer:()=>1,clearTimer:()=>{}})
 });
 await fixture.start(surah(2),'ar.yasseraldossaricontinuous');await flush();
 assert.equal(typeof commands.seekto,'function');
 assert.equal(commands.seekforward,null,'Reserve the iPhone remote buttons for chapters');
 assert.equal(commands.seekbackward,null);
 assert.equal(typeof commands.previoustrack,'function');assert.equal(typeof commands.nexttrack,'function');
 const retained=tracks.at(-1),firstUrl=retained.src;
 retained.currentTime=41;retained.ontimeupdate();page.hidden=true;
 if(scenario==='stale'){
  stamp=3000;
  commands.play();await flush();
  assert.equal(streams.length,2,'A stale playing flag must not discard a real Play when timers are frozen');
  assert.equal(retained.currentTime,41);assert(!retained.paused);
  commands.pause();assert(retained.paused);fixture.stop();continue;
 }
 commands.pause();
 writes.length=0;
 if(scenario==='next'||scenario==='nextSilent'){
  if(scenario==='nextSilent'){mode='silent';retained.currentTime=0;}
  commands.nexttrack();
  assert.equal(streams.length,2,'Next must call play on the original gesture stack before awaiting anything');
  assert.equal(tracks.at(-1),retained);assert.notEqual(retained.src,firstUrl);
  assert.equal(fixture.state.surah.number,3);assert.equal(system.metadata.title,'Сура 3');
  await flush();assert(!retained.paused);assert.equal(streams.length,scenario==='nextSilent'?3:2);
 }else{
  mode=scenario;commands.play();commands.play();
  assert.equal(streams.length,2,'No duplicate Play in the same gesture');await flush();
  if(scenario==='inactive')assert.deepEqual(writes.slice(0,2),['auto','playback']);
  else if(scenario==='silent')assert.equal(streams.length,3,'A resolved but paused remote start gets one same-gesture retry');
  else{
   stamp=2300;
   if(scenario==='advanced')retained.currentTime=42;
   commands.play();
   assert.equal(streams.length,scenario==='advanced'?2:3,'A later remote Play acts on the actual media clock without waiting for a timer: '+scenario);
   releasePending?.();await flush();
  }
  assert.equal(retained.src,firstUrl);
  assert.equal(retained.currentTime,scenario==='advanced'?42:41);
  assert.equal(retained.paused,false);retained.currentTime=43;retained.ontimeupdate();
  assert.equal(fixture.state.status,'playing');
 }
 commands.pause();await flush();assert(retained.paused);fixture.stop();
}
console.log('PASS: locked Next, repeated frozen and pending Play, advancing playback, inactive session, silent pause and manual pause precedence.');


