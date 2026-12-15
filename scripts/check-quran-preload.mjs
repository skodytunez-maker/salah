import {createQuranSession} from '../dist/js/quran-session.js';
import {reciterRecording} from '../dist/js/quran-reciter-recording.js';
import assert from 'node:assert/strict';
import{createQuranPlayer}from '../dist/js/quran-audio.js';
import{readFile}from 'node:fs/promises';
import{loadIndex}from '../dist/js/quran-data.js';
const catalogue=JSON.parse(await readFile(new URL('../dist/data/quran-index.json',import.meta.url),'utf8'));const originalFetch=globalThis.fetch;globalThis.fetch=async()=>({ok:true,json:async()=>catalogue});await loadIndex();globalThis.fetch=originalFetch;
const surah={number:1,verses:[{number:1,ayah:1},{number:2,ayah:2},{number:3,ayah:3}]};
const flush=async()=>{for(let i=0;i<4;i++)await new Promise(r=>setImmediate(r));};
function setup(extra={}){const tracks=[],reads=[];let errors=0,state;class Audio{constructor(url){this.src=url;this.original=url;this.playCalls=0;this.loadCalls=0;this.pauseCalls=0;this.currentTime=0;this.readyState=1;}async play(){this.playCalls++;}pause(){this.pauseCalls++;}load(){this.loadCalls++;}}const player=createQuranPlayer({surah,reciter:'ar.yasseraldossari',getAudio:async url=>{reads.push(url);return null;},createAudio:url=>{const a=new Audio(url);tracks.push(a);return a;},onState:s=>state=s,onVerse(){},onError(){errors++;},...extra});return{player,tracks,reads,get errors(){return errors;},get state(){return state;}};}
const test=setup();await test.player.play(0,true);await flush();assert.equal(test.tracks.length,2);const [first,next]=test.tracks;assert.equal(first.playCalls,1);assert.equal(next.playCalls,0,'Preload cannot play over the current ayah');assert.equal(next.loadCalls,1);const preparedUrl=next.original;first.onended();assert.equal(next.playCalls,1,'Prepared audio must play in the same ended turn without a new cache lookup');await flush();assert.equal(test.state.index,1);assert.equal(test.reads.filter(url=>url===preparedUrl).length,1);assert.equal(test.tracks.length,3,'Lookahead remains bounded to one next ayah');test.player.pause();assert.equal(test.tracks[2].src,'');test.player.toggle();await flush();assert.equal(next.playCalls,2,'Resume retains current audio and position');test.player.destroy();assert.ok(test.tracks.every(a=>a.src===''));
const one=setup();await one.player.play(0,false);await flush();assert.equal(one.tracks.length,1);one.player.destroy();
const whole=setup({reciter:'ar.badralturki',loadTimings:async()=>null});await whole.player.play(0,true);await flush();assert.equal(whole.tracks.length,1,'Whole-surah recordings are unchanged');whole.player.destroy();
let resolveQueued,calls=0;const late=setup({getAudio:()=>++calls===1?Promise.resolve(null):new Promise(r=>resolveQueued=r)});await late.player.play(0,true);await flush();assert.equal(late.tracks.length,1);late.player.destroy();resolveQueued(new Blob(['audio'],{type:'audio/mpeg'}));await flush();assert.equal(late.tracks.length,1,'A late offline read cannot restart or allocate media after stop');
const failure=setup();await failure.player.play(0,true);await flush();failure.tracks[1].onerror();assert.equal(failure.errors,0,'Preload failure must not stop current audio');assert.equal(failure.state.status,'playing');failure.tracks[0].onended();await flush();assert.equal(failure.state.index,1,'Failed preload falls back to ordinary playback');failure.player.destroy();
console.log('PASS: Daussari next ayah preloads while paused, same-turn transition, bounded lookahead, no overlap, pause/stop/late-read cleanup, isolated preload error and whole-surah/single-ayah behavior.');

let interrupted;const handoffStop=setup({onState:s=>{if(s.status==='loading'&&s.index===1)interrupted.player.destroy();}});interrupted=handoffStop;await handoffStop.player.play(0,true);await flush();const queuedBeforeStop=handoffStop.tracks[1];handoffStop.tracks[0].onended();await flush();assert.equal(queuedBeforeStop.playCalls,0,'A state subscriber stopping during handoff must prevent queued playback');assert.equal(queuedBeforeStop.src,'');console.log('PASS: reentrant stop during queued handoff never restarts detached audio.');

function clock(){let sequence=0;const pending=new Map();return{setTimer(fn,ms){assert.equal(ms,15000);const id=++sequence;pending.set(id,fn);return id;},clearTimer:id=>pending.delete(id),fire(){assert.ok(pending.size<=1,'At most one active playback watchdog');const entry=pending.entries().next().value;if(!entry)return;const [id,fn]=entry;pending.delete(id);fn();},get size(){return pending.size;}};}
const stallClock=clock(),stalled=setup({reciter:'ar.alafasy',...stallClock});
await stalled.player.play(0,true);await flush();const primary=stalled.tracks[0],staleError=primary.onerror;
primary.currentTime=8;primary.ontimeupdate();stallClock.fire();await flush();
const recovered=stalled.tracks.find(a=>a.playCalls>0&&a!==primary);
assert.ok(recovered,'Stalled audio must recover through an alternate source');
assert.equal(recovered.original,'https://everyayah.com/data/Alafasy_128kbps/001001.mp3');
assert.equal(recovered.currentTime,8,'Recovery retains position within the same ayah');
assert.equal(stalled.state.index,0,'Recovery cannot skip an ayah');assert.equal(stalled.errors,0);
assert.equal(primary.src,'','Failed source is released before fallback starts');staleError();assert.equal(stalled.errors,0);
assert.ok(stalled.reads.every(url=>url.startsWith('https://cdn.islamic.network/')),'Offline cache keys remain canonical');
recovered.onended();await flush();const continued=stalled.tracks.filter(a=>a.playCalls>0).at(-1);
assert.equal(continued.original,'https://everyayah.com/data/Alafasy_128kbps/001002.mp3','Next ayah keeps the working source');
stallClock.fire();await flush();assert.equal(stalled.state.status,'error');assert.equal(stalled.errors,1,'Both failed sources produce one actionable error instead of a retry loop');assert.equal(stallClock.size,0);stalled.player.destroy();

const pausedClock=clock(),paused=setup({reciter:'ar.alafasy',...pausedClock});await paused.player.play(0,true);await flush();paused.player.pause();assert.equal(pausedClock.size,0,'Pause cancels recovery');paused.player.toggle();await flush();assert.equal(pausedClock.size,1);paused.player.destroy();assert.equal(pausedClock.size,0,'Stop cancels recovery');

let lateResolve;const hangingClock=clock(),hanging=setup({reciter:'ar.alafasy',...hangingClock,getAudio:()=>new Promise(resolve=>lateResolve=resolve)});void hanging.player.play(0,false);await flush();assert.equal(hanging.tracks.length,0);hangingClock.fire();await flush();assert.equal(hanging.tracks.length,1,'A stuck cache read cannot block the fallback');assert.ok(hanging.tracks[0].original.includes('everyayah.com'));hanging.player.destroy();lateResolve(null);await flush();assert.equal(hanging.tracks.length,1,'Late cache completion cannot restart playback');

let finishOldPlay;const pendingTracks=[],pendingClock=clock();const pendingPlay=setup({reciter:'ar.alafasy',...pendingClock,createAudio:url=>{const a={src:url,original:url,currentTime:0,readyState:1,play(){return pendingTracks[0]===a?new Promise(resolve=>finishOldPlay=resolve):Promise.resolve();},pause(){},load(){}};pendingTracks.push(a);return a;}});void pendingPlay.player.play(0,false);await flush();pendingClock.fire();await flush();assert.equal(pendingTracks.length,2);pendingClock.fire();assert.equal(pendingPlay.state.status,'error');finishOldPlay();await flush();assert.equal(pendingPlay.state.status,'error','Late play fulfillment cannot revive a failed attempt');pendingPlay.player.destroy();

const deniedClock=clock(),denied=setup({reciter:'ar.alafasy',...deniedClock,createAudio:url=>({src:url,currentTime:0,readyState:1,play:async()=>{throw Object.assign(Error('Permission'),{name:'NotAllowedError'});},pause(){},load(){}})});await denied.player.play(0,false);assert.equal(denied.state.status,'error');assert.equal(denied.errors,1);assert.equal(deniedClock.size,0,'Autoplay restrictions must not trigger automatic retry');denied.player.destroy();
const offlineClock=clock(),offline=setup({reciter:'ar.alafasy',offlineOnly:true,...offlineClock});await offline.player.play(0,true);assert.equal(offline.errors,1);assert.equal(offline.tracks.length,0,'Offline-only playback never requests a remote fallback');assert.equal(offlineClock.size,0);offline.player.destroy();
const healthyClock=clock(),healthy=setup({reciter:'ar.alafasy',...healthyClock});await healthy.player.play(0,false);healthy.tracks[0].currentTime=4;healthyClock.fire();assert.equal(healthy.state.status,'playing','Advancing audio must not be mistaken for a stall when timeupdate is delayed');assert.equal(healthy.tracks.length,1);healthy.player.destroy();
const baqaraClock=clock(),baqara=setup({surah:{number:2,verses:[{number:27,ayah:20},{number:28,ayah:21}]},reciter:'ar.alafasy',...baqaraClock});await baqara.player.play(0,true);await flush();baqara.tracks[0].onerror();await flush();assert.equal(baqara.tracks.filter(a=>a.playCalls>0).at(-1).original,'https://everyayah.com/data/Alafasy_128kbps/002020.mp3','Global ayah 27 must recover as Al-Baqara ayah 20');assert.equal(baqara.state.ayah,20);baqara.player.destroy();
console.log('PASS: bounded stalled-source recovery, same ayah/position, canonical offline keys, sticky fallback, pause/stop cleanup, late cache/play guards, no autoplay retry and offline isolation.');

// A provider redirect host may fail while its final HTTPS endpoint is reachable.
const networkPlayer=(extra={})=>setup({reciter:'ar.haithamaldukhain',loadTimings:async()=>null,loadDurations:async()=>null,...extra});
const redirected=networkPlayer({reciter:'ar.badralturki',surah:{number:2,verses:[{number:8,ayah:1}]}});
await redirected.player.play(0,true);
const firstAttempt=redirected.tracks[0],lateFailure=firstAttempt.onerror;
firstAttempt.currentTime=63;firstAttempt.error={code:2};lateFailure();await flush();
assert.equal(redirected.tracks[1]?.src,'https://cdn.mp3quran.net/audio/badr-turki/r1/002.mp3','Recover via the exact destination of the provider redirect');
assert.equal(redirected.tracks[1].currentTime,63);assert.deepEqual(redirected.reads,[firstAttempt.original]);
lateFailure();assert.equal(redirected.errors,0);
redirected.tracks[1].error={code:2};redirected.tracks[1].onerror();await flush();
assert.equal(redirected.errors,1);assert.equal(redirected.tracks.length,2);redirected.player.destroy();

for(const mode of ['network','stalled','pending-cache']){
 const timer=clock();let releaseCache;
 const stream=networkPlayer({...timer,...(mode==='pending-cache'?{getAudio:()=>new Promise(resolve=>releaseCache=resolve)}:{})});
 void stream.player.play(0,true,17);await flush();
 if(mode==='network'){stream.tracks[0].error={code:2};stream.tracks[0].onerror();}
 else timer.fire();
 await flush();releaseCache?.(null);await flush();
 const retry=stream.tracks.at(-1);
 assert.equal(stream.tracks.length,mode==='pending-cache'?1:2,mode);
 assert.equal(retry.src,'https://cdn.mp3quran.net/audio/haitham-dukhain/r1/001.mp3');
 assert.equal(retry.currentTime,17);assert.equal(stream.state.status,'playing');
 retry.error={code:2};retry.onerror();await flush();
 assert.equal(stream.errors,1);assert.equal(timer.size,0);
 stream.player.destroy();
}
for(const mode of ['pause','destroy','offline','decode','interruption']){
 const nav={audioSession:{state:'active'}};
 const f=networkPlayer({audioNavigator:nav,...(mode==='offline'?{offlineOnly:true,initialAudio:new Blob(['local'])}:{})});
 await f.player.play(0,true);const a=f.tracks[0],late=a.onerror;
 if(mode==='pause')f.player.pause();
 if(mode==='destroy')f.player.destroy();
 if(mode==='interruption')nav.audioSession.state='interrupted';
 a.error={code:mode==='decode'?3:2};late();await flush();
 assert.equal(f.tracks.length,1,mode+' must not start a network retry');
 if(mode==='pause')assert.equal(f.state.status,'paused');
 f.player.destroy();
}

{
 const tracks=[];
 class SharedTrack {
  constructor(url){this.src=url;tracks.push(this);}
  set src(value){this._src=value;this.paused=true;this.currentTime=0;this.readyState=1;this.error=null;}
  get src(){return this._src;}
  async play(){this.paused=false;}
  pause(){this.paused=true;}
 }
 const queue=createQuranSession({loadCatalog:async()=>catalogue,createAudio:url=>new SharedTrack(url),getAudio:async()=>null,media:{update(){}},
  createPlayer:opts=>createQuranPlayer({...opts,getAudio:async()=>null,loadTimings:async()=>null})});
 await queue.start(reciterRecording(catalogue,1),'ar.haithamaldukhain');await flush();
 const shared=tracks[0];shared.currentTime=19;shared.error={code:2};
 const stale=shared.onerror;stale();await flush();
 assert.equal(shared.currentTime,19);assert.equal(queue.state.status,'playing');
 shared.onended();await flush();stale();await flush();
 assert.equal(queue.state.surah.number,2);assert.equal(tracks.length,1);
 assert.ok(shared.src.endsWith('/002.mp3'));assert.equal(shared.currentTime,0);
 shared.error={code:2};shared.onerror();await flush();
 assert.equal(queue.state.status,'playing','Retry budget belongs to each chapter');
 queue.pause();shared.onerror();await flush();assert.equal(queue.state.status,'paused');
 queue.stop();
}
console.log('PASS: redirect recovery, network retry budget, stale events, original position and offline/pause guards.');

for(const code of [1,2,3,4]){
 const source=networkPlayer({reciter:'ar.badralturki'});
 await source.player.play(0,true);
 source.tracks[0].error={code};source.tracks[0].onerror();await flush();
 assert.equal(source.tracks.length,code===2||code===4?2:1,'Do not retry abort/decode errors on a redirect host');
 source.player.destroy();
}

// The current recording can be saved after streaming started. A connection
// loss must use that exact local file, without another network attempt.
for(const mode of ['saved','stall','missing','paused','stopped','blocked']){
 const timer=clock(),nav={onLine:true},reads=[];
 let finish;
 const f=networkPlayer({...timer,audioNavigator:nav,getAudio:async url=>{
  reads.push(url);
  if(reads.length===1)return null;
  if(mode==='blocked')throw Error('Storage unavailable');
  if(mode==='missing')return null;
  if(['paused','stopped'].includes(mode))return new Promise(resolve=>{finish=resolve;});
  return new Blob(['saved'],{type:'audio/mpeg'});
 }});
 await f.player.play(0,true);
 const track=f.tracks[0],error=track.onerror;
 track.currentTime=63;
 nav.onLine=false;
 if(mode==='stall'){timer.fire();timer.fire();}
 else{track.error={code:2};error();}
 await flush();
 assert.deepEqual(reads,[track.original,track.original],mode);
 if(finish){
  if(mode==='paused')f.player.pause();else f.player.destroy();
  finish(new Blob(['late'],{type:'audio/mpeg'}));await flush();
  assert.equal(f.tracks.length,1,mode);assert.equal(f.errors,0,mode);
  if(mode==='paused')assert.equal(f.state.status,'paused');
 }else if(['missing','blocked'].includes(mode)){
  assert.equal(f.tracks.length,1,mode);assert.equal(f.errors,1,mode);assert.equal(f.player.state.trackPositionSeconds,63);
 }else{
  assert.equal(f.tracks.length,2,mode);assert.match(f.tracks[1].src,/^blob:/);
  assert.equal(f.tracks[1].currentTime,63);assert.equal(f.state.status,'playing');
  error();assert.equal(f.errors,0);
  f.tracks[1].error={code:2};f.tracks[1].onerror();await flush();
  assert.equal(f.errors,1);assert.equal(f.tracks.length,2);assert.equal(reads.length,2);
 }
 f.player.destroy();assert.equal(timer.size,0);
}
console.log('PASS: offline recovery of current stream uses only its local file, retains time and respects pause, stop and read failures.');

// This archive redirects to a host that may be unreachable. Keep working
// streams untouched and fall back at most once to the identical item path.
for(let number=1;number<=114;number++){
 const f=networkPlayer({reciter:'ar.obaidamuafaq',surah:reciterRecording(catalogue,number)});
 await f.player.play(0,true);
 const primary=f.tracks[0],file=String(number).padStart(3,'0')+'.mp3';
 assert.equal(primary.original,'https://archive.org/download/Obaida-muafaq/'+file);
 primary.currentTime=5;primary.error={code:number%2?2:4};primary.onerror();await flush();
 assert.deepEqual(f.reads,[primary.original]);assert.equal(f.tracks.length,2);
 const mirror=f.tracks[1];
 assert.equal(mirror.src,'https://ia600103.us.archive.org/17/items/Obaida-muafaq/'+file);
 assert.equal(mirror.currentTime,5);
 mirror.error={code:2};mirror.onerror();await flush();
 assert.equal(f.errors,1);assert.equal(f.tracks.length,2);f.player.destroy();
}
console.log('PASS: bounded archive mirror for 114 chapter paths, original cache keys and retained offset.');
