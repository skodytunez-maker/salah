import{createMediaSession}from '../dist/js/media-session.js';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createQuranSession} from '../dist/js/quran-session.js';
import {createQuranPlayer} from '../dist/js/quran-audio.js';
import {reciterRecording} from '../dist/js/quran-reciter-recording.js';
const catalog=JSON.parse(await readFile(new URL('../dist/data/quran-index.json',import.meta.url),'utf8'));
const flush=async()=>{for(let i=0;i<5;i++)await new Promise(r=>setImmediate(r));};
class Audio {
 constructor(src){this.src=src;this.paused=true;this.playCalls=0;this.currentTime=0;this.duration=60;}
 play(){this.playCalls++;this.paused=false;this.ended=false;return Promise.resolve();}
 pause(){this.paused=true;}
}
for(const signal of ['manual','ended','suspended'])for(const {offline,pendingCache} of [{offline:false},{offline:true},{offline:false,pendingCache:true}]){
 const manual=signal==='manual',timers=new Map();
 const virtual=signal==='suspended'?{
  setTimer(fn,ms){timers.set(fn,ms);return fn;},
  clearTimer(fn){timers.delete(fn);}
 }:{};
 let controls,blocked=false,audio,cacheReads=0,metadataReads=0,category='auto';const categories=[],sources=[],updates=[],samples=[];
 const nav={audioSession:{get type(){return category;},set type(value){categories.push(value);category=value;}}};
 const session=createQuranSession({
  media:{update:(info,actions)=>{controls=actions;updates.push(info);}},
  loadCatalog:async()=>{metadataReads++;assert.equal(blocked,false,'No catalog wait at the chapter boundary');return catalog;},
  load:async n=>{metadataReads++;assert.equal(blocked,false,'No recording lookup at the chapter boundary');return reciterRecording(catalog,n);},
  loadSaved:async()=>[{surah:7},{surah:8}],
  getAudio:async()=>{cacheReads++;assert.equal(blocked,false,'Next cache lookup happens while audio is running');return pendingCache?new Promise(()=>{}):offline?new Blob(['test']):null;},
  createAudio:src=>{audio=new Audio(src);let value=src;Object.defineProperty(audio,'src',{get:()=>value,set:next=>{sources.push(next);value=next;}});return audio;},
  createPlayer:opts=>createQuranPlayer({...opts,...virtual,audioNavigator:nav,loadTimings:async()=>null,getAudio:async()=>{cacheReads++;assert.equal(blocked,false,'No IndexedDB wait after ended');return offline?new Blob(['test']):null;}})
 });
 session.subscribe(state=>samples.push(state));
 await session.start(reciterRecording(catalog,7),'ar.alafasycontinuous',0,true,offline);await flush();
 assert.equal(session.state.status,'playing');const original=audio,reads=cacheReads,lookups=metadataReads;
 categories.length=0;sources.length=0;updates.length=0;blocked=true;
 if(manual){audio.currentTime=21;controls.nexttrack();}
 else{audio.currentTime=60;audio.ended=true;audio.paused=true;
  if(signal==='suspended'){
   const probe=[...timers].find(([,delay])=>delay===15000)?.[0];
   assert.ok(probe);timers.delete(probe);probe();
   assert.equal(session.state.surah.number,8,'undelivered end must use the prepared chapter');
   audio.onended({type:'ended'});
  }else audio.onended();
 }
 assert.equal(session.state.surah.number,8,'The next chapter is selected in the ended handler');
 assert.equal(audio,original,'Keep the media element already allowed by the listener');
 assert.equal(audio.playCalls,2,'Start the next audio synchronously, before any async continuation');
 assert.equal(cacheReads,reads);assert.equal(metadataReads,lookups);
 assert.deepEqual(categories,[],'A chapter boundary must not release/reacquire the OS playback category');
 assert.ok(!sources.includes(''),'The background media element must not be unloaded between chapters');
 if(manual)assert(!samples.some(s=>s.status==='ended'),'Manual Next must not fabricate a completed recording');
 else assert.ok(samples.some(s=>s.status==='ended'&&s.surah.number===7&&s.trackPositionSeconds===60),'Listening meters receive the final old-chapter position before handoff');
 assert.ok(!updates.some(info=>info.status==='ended'),'The system session never receives an intermediate completed chapter');
 session.pause();assert.equal(audio.paused,true);await flush();assert.equal(session.state.status,'paused','A late play promise cannot undo Pause');
 session.stop();assert.equal(category,'auto','Stop releases the OS playback category');assert.equal(audio.src,'');
}
console.log('PASS: 7 → 8 starts on the same media element before any asynchronous callback; online/offline, no storage/catalog wait at ended or on system Next, pause wins over late play completion.');
// A retained queue must still release the category on terminal completion and
// cancellation. Returning to the foreground does not recreate the track.
{
 const doc=new EventTarget();doc.hidden=false;doc.hasFocus=()=>true;
 const win=new EventTarget(),nav={standalone:true,audioSession:{type:'auto'}};let audio,creates=0;
 const session=createQuranSession({loadCatalog:async()=>catalog,createAudio:src=>{creates++;return audio=new Audio(src);},createPlayer:opts=>createQuranPlayer({...opts,audioNavigator:nav,audioDocument:doc,audioWindow:win,loadTimings:async()=>null,getAudio:async()=>null})});
 await session.start(reciterRecording(catalog,113),'ar.yasseraldossaricontinuous');await flush();
 doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));audio.ended=true;audio.paused=true;audio.onended();await flush();
 assert.equal(session.state.surah.number,114);assert.equal(nav.audioSession.type,'playback');audio.currentTime=59;
 doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));win.dispatchEvent(new Event('pageshow'));await flush();
 assert.equal(audio.currentTime,59,'Foreground return keeps the next chapter position');assert.equal(creates,1);
 audio.ended=true;audio.paused=true;audio.onended();assert.equal(session.state.status,'ended');assert.equal(nav.audioSession.type,'auto','Final chapter releases its category');
 session.stop();await session.start(reciterRecording(catalog,113),'ar.yasseraldossaricontinuous');await flush();
 session.pause();const plays=audio.playCalls;doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));await flush();
 assert.equal(audio.playCalls,plays,'Manual pause remains authoritative after a chapter handoff');session.stop();assert.equal(nav.audioSession.type,'auto');
}
console.log('PASS: Daussari 113 → 114, foreground position retained, final completion releases category, queue restart and manual pause precedence.');

{
 const doc=new EventTarget();doc.hidden=true;doc.hasFocus=()=>false;
 const win=new EventTarget(),nav={standalone:true,audioSession:{type:'auto'}};
 const hints=[];let hint='none',audio,creates=0,controls={};
 nav.mediaSession={metadata:null,get playbackState(){return hint;},set playbackState(value){hints.push(value);hint=value;},setActionHandler(name,fn){controls[name]=fn;},setPositionState(){}};
 const session=createQuranSession({
  media:createMediaSession({nav,Metadata:class{constructor(info){Object.assign(this,info);}}}),
  loadCatalog:async()=>catalog,
  createAudio:src=>{creates++;audio=new Audio(src);const original=audio.play.bind(audio);audio.play=()=>{if(audio.playCalls&&hint==='paused')return Promise.reject(Object.assign(Error('Background queue was reported paused'),{name:'NotAllowedError'}));return original();};return audio;},
  createPlayer:opts=>createQuranPlayer({...opts,audioNavigator:nav,audioDocument:doc,audioWindow:win,loadTimings:async()=>null,getAudio:async()=>null})
 });
 await session.start(reciterRecording(catalog,90),'ar.idrisabkar');await flush();assert.equal(hint,'playing');hints.length=0;
 for(let n=90;n<110;n++){
  audio.currentTime=60;audio.ended=true;audio.paused=true;audio.onended();
  await flush();
  assert.equal(session.state.surah.number,n+1);
  assert.equal(session.state.status,'playing','Background queue continues beyond the fourth chapter');
  assert.equal(hint,'playing');
 }
 assert.equal(creates,1,'Twenty background boundaries retain one permitted audio element');
 assert.ok(!hints.includes('paused'),'No synthetic system Pause during a loading chapter');
 controls.pause();await flush();assert.equal(hint,'paused');assert.equal(session.state.status,'paused','Real system Pause remains authoritative');
 session.stop();assert.equal(hint,'none');assert.equal(nav.audioSession.type,'auto');
}
console.log('PASS: twenty consecutive hidden chapter transitions keep MediaSession playing; one audio element; actual system Pause and Stop still win.');

