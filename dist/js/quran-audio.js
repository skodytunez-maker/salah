import{createPlaybackAudioSession}from './playback-audio-session.js';
import{loadSurahDurations,timelinePosition}from './quran-duration.js';
import{requestMediaOutput,prepareMediaOutput,clearMediaOutputSources}from './media-output-core.js';
import{reciterInfo}from './quran-reciters.js';
import{audioUrl,downloadAudioUrl}from './quran-data.js';
import{offlineAudioStore}from './quran-offline-store.js';
import{loadAyahTimings,ayahAtTime,timingUrl}from './quran-timing.js';
// Verified MP3Quran redirect destinations (2026-12-14). Keep canonical
// URLs for saved recordings, downloads and normal playback.
const directStreams=new Map([
 ['https://server10.mp3quran.net/bader/Rewayat-Hafs-A-n-Assem/','badr-turki'],
 ['https://server8.mp3quran.net/lhdan/','muhammad-luhaidan'],
 ['https://server11.mp3quran.net/sds/','abdulrahman-sudais'],
 ['https://server7.mp3quran.net/shur/','saud-shuraim'],
 ['https://server13.mp3quran.net/jhn/','abdullah-juhani'],
 ['https://server6.mp3quran.net/balilah/','bandar-baleela'],
 ['https://server6.mp3quran.net/s_bud/','salah-budair'],
 ['https://server8.mp3quran.net/qasm/','abdulmohsen-qasim'],
 ['https://server9.mp3quran.net/hthfi/','ali-hudhaifi'],
 ['https://server6.mp3quran.net/thubti/','abdulbari-thubaiti'],
 ['https://server8.mp3quran.net/buajan/','abdullah-buaijan'],
 ['https://server11.mp3quran.net/mohna/','khalid-mohanna'],
 ['https://server8.mp3quran.net/ahmad_huth/','ahmad-hudhaifi'],
 ['https://server6.mp3quran.net/abkr/','idrees-abkar'],
]);
// Same item and filenames on the Internet Archive storage mirror
// (metadata/Obaida-muafaq, 2026-12-15). Keep original keys for offline audio.
const archiveSource='https://archive.org/download/Obaida-muafaq/';
function alternateStream(number,reciter,chapter){
 if(reciterInfo(reciter).server===archiveSource)return 'https://ia600103.us.archive.org/17/items/Obaida-muafaq/'+String(chapter).padStart(3,'0')+'.mp3';
 const slug=directStreams.get(reciterInfo(reciter).server);
 return slug?'https://cdn.mp3quran.net/audio/'+slug+'/r1/'+String(chapter).padStart(3,'0')+'.mp3':downloadAudioUrl(number,reciter,chapter);
}
// Whole-surah handoffs reuse one native element. A late play result belongs
// to its original lease and must never pause a newer chapter using that element.
const mediaPlayLeases=new WeakMap();
const pendingMediaPlays=new WeakMap();
function requestTrackPlay(track,lease){
 let pending=pendingMediaPlays.get(track);if(!pending){pending=new Set();pendingMediaPlays.set(track,pending);}pending.add(lease);
 const settled=()=>{pending.delete(lease);if(!pending.size)pendingMediaPlays.delete(track);};
 let attempt;try{attempt=track.play();}catch(error){settled();throw error;}
 return Promise.resolve(attempt).finally(settled);
}
export function createQuranPlayer({surah,reciter,offlineOnly=false,automaticHandoff=false,onState,onVerse,onError,createAudio=url=>new Audio(url),loadTimings=loadAyahTimings,getAudio=url=>offlineAudioStore.getAudio(url),initialAudio=undefined,loadDurations=loadSurahDurations,setTimer=setTimeout,clearTimer=clearTimeout,now=Date.now,audioNavigator=globalThis.navigator,audioDocument=globalThis.document,audioWindow=globalThis.window,audioSessionOwner=null}){
 const whole=reciterInfo(reciter).format==='surah',timed=!!timingUrl(surah,reciter);
 let startOffset=0,next=null,durationTable=null,durationTask=null,durationStatus=whole?'ready':'loading';const durationController=new AbortController();
 let audio=null,objectUrl=null,token=0,disposed=false,current=0,continuous=false,status='stopped',ayah=null,timings=null,timingController=null,timingStatus=whole?(timed?'loading':'unavailable'):'ready';
 let finishMissedEnd=null;
 let watchdog=null,watchedPosition=0,watchedAt=0,useFallback=false,retryingSource=false,preparedTimings=null,resumeRevision=0,resumeTask=null,playWanted=false,lockResume=null,pendingNativeCompletion=false,completionPublication=null;
 const playOwner={};
 // The Quran queue owns one OS session across chapter players. Standalone
 // players still own and dispose their own controller.
 const sessionOwner=audioSessionOwner||{},sessionHooks={canResume:()=>!disposed&&status==='paused'&&!!audio?.paused&&!audio.ended,resume:resumeInterrupted};sessionOwner.current=sessionHooks;
 const audioSession=sessionOwner.controller??=createPlaybackAudioSession({nav:audioNavigator,doc:audioDocument,win:audioWindow,canResume:()=>sessionOwner.current?.canResume()===true,resume:()=>sessionOwner.current?.resume()});
 function stopObsoletePlay(track,lease){const current=mediaPlayLeases.get(track);if((current===lease||current?.owner===playOwner&&!playWanted)&&!track.paused)track.pause();}
  function resumeInterrupted(){const id=token,track=audio;if(disposed||!playWanted||!track||!track.paused||track.ended||status!=='paused')return;const lease={owner:playOwner};mediaPlayLeases.set(track,lease);status='loading';watch(id);emit();if(disposed||id!==token||!playWanted||status==='paused')return;return requestTrackPlay(track,lease).then(()=>{if(disposed||id!==token||track!==audio||mediaPlayLeases.get(track)!==lease||!playWanted||status==='paused'){stopObsoletePlay(track,lease);return;}if(!track.paused){status='playing';sync(id);prepareNext();emit();}}).catch(()=>{if(!disposed&&id===token&&track===audio&&mediaPlayLeases.get(track)===lease){clearWatchdog();status='paused';emit();}});}
 const sourceUrl=index=>useFallback&&!offlineOnly?alternateStream(surah.verses[index].number,reciter,surah.number):audioUrl(surah.verses[index].number,reciter,surah.number);
 function trackLockResume(track,{retried=false,remote=false}={}){
  // A buffered iOS Home Screen element can report Play before its clock starts.
  if(retried||audioNavigator?.standalone===true&&(remote||audioDocument?.hidden===true)){
   lockResume={retried,position:track.currentTime,at:now()};
   status='loading';
  }
 }
 function observeLockResume(){
  if(!lockResume||audio?.paused||audio?.seeking||!(audio.currentTime>lockResume.position+.01))return false;
  lockResume=null;
  status='playing';
  return true;
 }
 function clearCompletionPublication(){if(completionPublication!==null){clearTimer(completionPublication);completionPublication=null;}}
 function clearWatchdog(){if(watchdog!==null){clearTimer(watchdog);watchdog=null;}}
 function watch(id){
  clearWatchdog();watchedAt=now();watchedPosition=Number.isFinite(audio?.currentTime)?audio.currentTime:startOffset;
  watchdog=setTimer(()=>{watchdog=null;if(disposed||id!==token||!['loading','playing'].includes(status))return;
   // If iOS suspended delivery of every final media event, check the
   // same track and user intent before treating silence as a network stall.
   if(finishMissedEnd?.())return;
   if(observeLockResume()){sync(id);watch(id);emit();return;}
   if(lockResume){
    const track=audio,shouldReplay=!lockResume.retried&&!!track&&!track.paused&&!track.seeking&&track.readyState>=3;
    const afterPause=resumeRevision+1;
    pause();
    if(shouldReplay&&!disposed&&id===token&&track===audio&&resumeRevision===afterPause){
     void resume({remote:true,lockRetry:true});
    }
    return;
   }
   if(Number.isFinite(audio?.currentTime)&&audio.currentTime>watchedPosition+.01){watch(id);return;}
   recover(id,undefined,true);
  },lockResume&&audio?.readyState>=3?4000:15000);watchdog?.unref?.();
 }
 function recover(id,error,stalled=false){
  if(disposed||id!==token||!['loading','playing'].includes(status))return;
  const original=audioUrl(surah.verses[current].number,reciter,surah.number),alternative=alternateStream(surah.verses[current].number,reciter,surah.number);
  // Keep the existing provider fallback. A redirect or same-URL retry needs
  // a transport failure or stall. Some browsers report a failed initial URL
  // as MEDIA_ERR_SRC_NOT_SUPPORTED before any audio data arrives.
  const networkFailure=stalled||audio?.error?.code===2||error?.name==='NetworkError';
  const missingSource=alternative!==original&&(audio?.error?.code===4||error?.name==='NotSupportedError');
  const base=reciterInfo(reciter).server;
  const existingFallback=alternative!==original&&base!==archiveSource&&!directStreams.has(base);
  const retryStream=(networkFailure||missingSource)&&!objectUrl&&!audio?.ended&&audioNavigator?.onLine!==false;
  // A download of this exact track may have committed since playback began.
  // Recheck local storage once after losing connectivity, never open a URL on a miss.
  const retryLocal=audioNavigator?.onLine===false&&audio&&!objectUrl&&!audio.ended&&(networkFailure||missingSource);
  if(playWanted&&!offlineOnly&&!useFallback&&!retryingSource&&audioNavigator?.audioSession?.state!=='interrupted'&&
     error?.name!=='NotAllowedError'&&error?.name!=='AbortError'&&(retryLocal||retryStream||existingFallback&&audioNavigator?.onLine!==false)){
   const seconds=Number.isFinite(audio?.currentTime)&&audio.currentTime>0?audio.currentTime:startOffset;
   useFallback=!retryLocal&&alternative!==original;void play(current,continuous,seconds,true,true,!!retryLocal);return;
  }
  fail(id);
 }
 function startDurations(){
  if(whole||durationTask||disposed)return;
  durationTask=Promise.resolve().then(()=>disposed?null:loadDurations(surah,reciter,{signal:durationController.signal,offlineOnly})).then(table=>{if(!disposed){durationTable=table;durationStatus=table?'ready':'unavailable';emit();}}).catch(()=>{if(!disposed){durationStatus='unavailable';emit();}});
 }
 function emit(){if(!disposed)onState({index:current,status,awaitingAudioClock:!!lockResume,ayah,timingStatus,canPrevious:!whole&&current>0,canNext:!whole&&current<surah.verses.length-1})}
 function discardPrepared(r){r.audio.onended=r.audio.onerror=r.audio.onloadedmetadata=null;r.audio.pause();clearMediaOutputSources(r.audio);r.audio.src='';if(r.objectUrl)URL.revokeObjectURL(r.objectUrl);}
 function clearNext(){const pending=next;next=null;if(pending?.resource){discardPrepared(pending.resource);pending.resource=null;}}
 function prepareNext(){
  if(disposed||whole||!continuous||current>=surah.verses.length-1)return;
  clearNext();const pending={index:current+1,resource:null};next=pending;
  void(async()=>{let preparedUrl=null;try{
   const remoteUrl=sourceUrl(pending.index),cacheUrl=audioUrl(surah.verses[pending.index].number,reciter,surah.number);let url=remoteUrl,blob=null;try{blob=await getAudio(cacheUrl);}catch{}
   if(disposed||next!==pending)return;if(offlineOnly&&!blob){clearNext();return;}
   if(blob){preparedUrl=URL.createObjectURL(blob);url=preparedUrl;}
   const prepared=createAudio(url);prepareMediaOutput(prepared,remoteUrl,{networkAllowed:!offlineOnly});prepared.preload='auto';pending.resource={audio:prepared,objectUrl:preparedUrl};
   prepared.onerror=()=>{if(next===pending)clearNext();};prepared.load?.();
  }catch{if(next===pending){if(pending.resource)clearNext();else{next=null;if(preparedUrl)URL.revokeObjectURL(preparedUrl);}}}})();
 }
 function release(retainSource=false){finishMissedEnd=null;clearCompletionPublication();pendingNativeCompletion=false;resumeRevision++;resumeTask=null;lockResume=null;clearWatchdog();timingController?.abort();timingController=null;timings=null;if(audio){audio.onplay=null;audio.onpause=null;audio.onended=null;audio.onerror=null;audio.ontimeupdate=null;audio.onseeking=null;audio.onseeked=null;audio.onloadedmetadata=null;if(!retainSource){audio.pause();clearMediaOutputSources(audio);audio.src='';}audio=null}if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null}}
 function sync(id,force=false){
  if(disposed||id!==token||!audio||!whole)return;
  if(timings&&Number.isFinite(audio.duration)&&timings.at(-1).end>audio.duration+3){timings=null;timingStatus='unavailable';force=true}
  const n=ayahAtTime(timings,audio.currentTime);
  if(n!==ayah||force){ayah=n;if(n){current=n-1;onVerse(n)}emit()}
 }
 async function play(index=current,all=continuous,seconds=0,autoplay=true,retrying=false,localRecovery=false){
  if(disposed||!Number.isInteger(index)||index<0||index>=surah.verses.length)return;
  if(whole)index=0;
  // A manual retry starts a new attempt. A failed alternate must not
  // permanently pin playback to a server that is no longer reachable.
  if(!retrying&&status==='error')useFallback=false;
  const startingNext=automaticHandoff&&whole&&autoplay&&!retrying&&seconds===0;
  automaticHandoff=false;retryingSource=retrying;
  const prepared=!whole&&all&&next?.index===index?next.resource:null;if(prepared)next.resource=null;clearNext();
  const id=++token;release();playWanted=autoplay;startOffset=Number.isFinite(seconds)&&seconds>=0&&seconds<=86400?seconds:0;current=index;continuous=all;status='loading';ayah=whole?null:surah.verses[index].ayah;timingStatus=whole?(timed?'loading':'unavailable'):'ready';emit();if(!whole)onVerse(ayah);
  if(disposed||id!==token){if(prepared)discardPrepared(prepared);return;}
  audioSession.setIntent(autoplay);if(autoplay)watch(id);
  let playTrack=null,playLease=null;
  try{
   if(prepared){audio=prepared.audio;objectUrl=prepared.objectUrl;}else{
    const remoteUrl=sourceUrl(index),cacheUrl=audioUrl(surah.verses[index].number,reciter,surah.number);let url=remoteUrl,blob=null;
    if(localRecovery)blob=await getAudio(cacheUrl);
    else if(!retrying){if(initialAudio!==undefined){blob=initialAudio;initialAudio=undefined;}else try{blob=await getAudio(cacheUrl);}catch{}}
    if(blob){if(disposed||id!==token)return;objectUrl=URL.createObjectURL(blob);url=objectUrl}
    if(disposed||id!==token)return;
    if((offlineOnly||localRecovery)&&!blob)throw Error('Сура не скачана');
    audio=createAudio(url);prepareMediaOutput(audio,remoteUrl,{networkAllowed:!offlineOnly&&!localRecovery});
   }
   const track=audio,lease={owner:playOwner};playTrack=track;playLease=lease;mediaPlayLeases.set(track,lease);
   audio.onerror=()=>recover(id);
    audio.onplay=()=>{if(!disposed&&id===token&&!audio.paused){pendingNativeCompletion=false;const nativeResume=!playWanted;if(nativeResume){
     // A native OS Play may bypass our MediaSession action handler. Accept it
     // only after all app play() calls settled; an outstanding call can still
     // deliver a stale play event after a newer Pause, including across leases.
     if(status!=='paused'||pendingMediaPlays.get(audio)?.size){audio.pause();return;}
     mediaPlayLeases.set(audio,{owner:playOwner});playWanted=true;resumeRevision++;resumeTask=null;audioSession.setIntent(true);trackLockResume(audio);
    }audioSession.notifyPlaying();if(!lockResume)status='playing';watch(id);if(nativeResume){sync(id);prepareNext();startDurations();}emit();}};
   // Only a confirmed end of this track can continue after a native pause.
   // The native pause clock can lag behind; validate the actual final state.
   const finishTrack=event=>{
    if(disposed||id!==token||track!==audio||status==='ended')return;
    // A queued event can reach the same element after the source changed.
    if(event?.type==='ended'&&track.ended===false)return;
    clearCompletionPublication();
    const confirmedEnd=track.ended&&!track.seeking&&(!Number.isFinite(track.duration)||track.duration<=0||track.currentTime>=track.duration-.5);
    const finished=playWanted||pendingNativeCompletion&&confirmedEnd&&audioNavigator?.audioSession?.state!=='interrupted';
    pendingNativeCompletion=false;lockResume=null;clearWatchdog();
    if(!finished){status='paused';emit();return;}
    if(!whole&&continuous&&current<surah.verses.length-1)void play(current+1,true);
    else{status='ended';emit();if(!disposed)audioSession.setIntent(false);}
   };
   // A final pause/timeupdate can expose the native end even if the
   // dedicated event never arrives. Give onended the first turn and
   // recheck the same source, playback intent and position afterwards.
   const atFinalSample=()=>whole&&continuous&&playWanted&&status==='playing'&&
    track.ended&&track.paused&&!track.seeking&&!track.error&&Number.isFinite(track.duration)&&
    track.duration>0&&Number.isFinite(track.currentTime)&&Math.abs(track.duration-track.currentTime)<=.05;
   finishMissedEnd=()=>{
    if(track!==audio||id!==token||!atFinalSample())return false;
    if(audioNavigator?.audioSession?.state==='interrupted')pause();
    else finishTrack();
    return true;
   };
   const checkFinalSample=()=>{
    if(!atFinalSample()||completionPublication!==null)return;
    if(audioNavigator?.audioSession?.state==='interrupted'){pause();return;}
    completionPublication=setTimer(()=>{
     if(disposed||id!==token||track!==audio)return;
     completionPublication=null;
     if(!atFinalSample())return;
     if(audioNavigator?.audioSession?.state==='interrupted'){pause();return;}
     finishTrack();
    },0);
    completionPublication?.unref?.();
   };
   audio.onpause=()=>{
    const {currentTime,duration}=track;
    if(disposed||id!==token||!audio?.paused||!['playing','loading'].includes(status))return;
    if(track.ended){checkFinalSample();return;}
    // Resource selection can dispatch the old source's queued Pause. Keep the
    // pending play lease until the new source settles; explicit Pause clears
    // playWanted synchronously and always takes precedence.
    const selectingSource=typeof track.currentSrc==='string'&&track.src&&track.currentSrc!==track.src;
    if(selectingSource&&playWanted&&pendingMediaPlays.get(track)?.has(lease)&&audioNavigator?.audioSession?.state!=='interrupted')return;
    pendingNativeCompletion=playWanted&&status==='playing'&&continuous&&!audio.seeking&&
     audioNavigator?.audioSession?.state!=='interrupted';
    playWanted=false;resumeRevision++;resumeTask=null;lockResume=null;audioSession.setIntent(false,{retainPlayback:true});
    clearWatchdog();clearNext();status='paused';
    // Preserve the active system queue through the native completion task.
    // A locked runtime may stop draining media events after we publish Pause.
    if(pendingNativeCompletion&&audioDocument?.hidden===true&&Number.isFinite(duration)&&duration>0&&currentTime>=duration-.5){
     clearCompletionPublication();
     completionPublication=setTimer(()=>{completionPublication=null;if(disposed||id!==token||track!==audio)return;if(track.ended&&pendingNativeCompletion)finishTrack();else emit();},0);
     completionPublication?.unref?.();
     return;
    }
    emit();
   };
   audio.ontimeupdate=()=>{
     if(disposed||id!==token)return;
     if(track.ended&&pendingNativeCompletion){finishTrack();return;}
     if(track.ended)checkFinalSample();
     if(completionPublication!==null)return;
     if(observeLockResume()||!lockResume&&['loading','playing'].includes(status)&&audio.currentTime>watchedPosition+.01)watch(id);
     sync(id);emit();
    };
   audio.onseeking=()=>{pendingNativeCompletion=false;if(status==='playing')clearCompletionPublication();};
    audio.onseeked=()=>{
     if(lockResume){lockResume.position=audio.currentTime;watch(id);}
     audio.ontimeupdate();
    };
   const seekStart=()=>{if(disposed||id!==token||!audio)return;if(startOffset>0){try{audio.currentTime=Number.isFinite(audio.duration)&&audio.duration>0?Math.min(startOffset,Math.max(0,audio.duration-.1)):startOffset;}catch{}}sync(id,true)};audio.onloadedmetadata=seekStart;if(audio.readyState>=1)seekStart();
   audio.onended=finishTrack;
   if(whole&&timed){
    const controller=new AbortController();timingController=controller;
    const supplied=preparedTimings;preparedTimings=null;
    Promise.resolve().then(()=>supplied||loadTimings(surah,reciter,{signal:controller.signal,...(offlineOnly?{fetcher:async()=>{throw Error('Offline')}}:{})})).then(table=>{if(disposed||id!==token||!audio)return;timings=table;timingStatus=table?'ready':'unavailable';sync(id,true)}).catch(()=>{if(disposed||id!==token||!audio)return;timingStatus='unavailable';sync(id,true)});
   }
   if(!autoplay){status='paused';startDurations();emit();return;}
   const superseded=()=>disposed||id!==token||mediaPlayLeases.get(track)!==lease||!playWanted||status==='paused';
   await requestTrackPlay(track,lease);
   if(superseded()){stopObsoletePlay(track,lease);return;}
   // A fulfilled play() can leave the next source paused at zero without
   // a play event. Retry once on the same element and lease. A real pause,
   // interrupted session, rejected play or prior progress must never retry.
   if(startingNext&&status==='loading'&&track.paused&&track.currentTime===0&&
      !track.seeking&&!track.ended&&!track.error&&audioNavigator?.audioSession?.state!=='interrupted'){
    await requestTrackPlay(track,lease);
    if(superseded()){stopObsoletePlay(track,lease);return;}
   }
   if(track.paused){playWanted=false;audioSession.setIntent(false,{retainPlayback:true});clearWatchdog();status='paused';emit();return;}
   status='playing';sync(id);prepareNext();emit();
   startDurations();
  }catch(error){if(playTrack&&mediaPlayLeases.get(playTrack)!==playLease)return;recover(id,error)}
 }
 async function playFromAyah(number){
  if(disposed||!Number.isInteger(number)||number<1||number>surah.verses.length)return false;
  if(!whole||number===1){await play(number-1,true);return !disposed;}
  const id=++token;clearNext();release();current=0;ayah=null;status='loading';timingStatus=timed?'loading':'unavailable';emit();
  if(!timed){status='error';emit();return false;}
  const controller=new AbortController();timingController=controller;
  try{const table=await loadTimings(surah,reciter,{signal:controller.signal,...(offlineOnly?{fetcher:async()=>{throw Error('Offline')}}:{})});
   if(disposed||id!==token||controller.signal.aborted)return false;
   const point=table?.find(row=>row.ayah===number);
   if(!point){timingStatus='unavailable';status='error';emit();return false;}
   preparedTimings=table;await play(0,true,point.start);return !disposed;
  }catch{if(!disposed&&id===token){timingStatus='unavailable';status='error';emit();}return false;}
 }
 function fail(id){if(disposed||id!==token)return;playWanted=false;audioSession.setIntent(false);token++;clearNext();if(Number.isFinite(audio?.currentTime)&&audio.currentTime>0)startOffset=audio.currentTime;release();ayah=null;status='error';emit();onError()}
 function pause(){if(disposed)return;clearCompletionPublication();pendingNativeCompletion=false;playWanted=false;const retain=!!audio&&(status!=='loading'||!!resumeTask||!!lockResume);resumeRevision++;resumeTask=null;lockResume=null;audioSession.setIntent(false,{retainPlayback:retain});clearWatchdog();clearNext();if(status==='loading'&&!retain){if(Number.isFinite(audio?.currentTime)&&audio.currentTime>0)startOffset=audio.currentTime;token++;release();ayah=null}else{
  // Stop the native source before verse/UI notifications: a failing observer
  // must never prevent the listener's Pause from physically reaching audio.
  status='paused';audio?.pause();sync(token);
 }status='paused';emit()}
 function resume({remote=false,lockRetry=false}={}){
  if(disposed)return;
  clearCompletionPublication();
  pendingNativeCompletion=false;
  // Timers can be suspended while locked. A later explicit Play is a new
  // gesture, even if a stale play promise or the native flag says "playing".
  if(remote&&audio&&!lockRetry&&(lockResume||audioNavigator?.standalone===true&&status==='playing'&&!audio.paused)){
   if(observeLockResume()){sync(token);watch(token);emit();return resumeTask;}
   const point=lockResume?.position??watchedPosition,at=lockResume?.at??watchedAt;
   if(now()-at>=1200&&Math.abs(audio.currentTime-point)<.01&&!audio.seeking&&!audio.ended&&!audio.error&&
      (audio.paused||audio.readyState>=3)&&audioNavigator?.audioSession?.state!=='interrupted'){
    const track=audio,id=token,ticket=resumeRevision+1;
    pause();
    if(!disposed&&id===token&&track===audio&&ticket===resumeRevision)return resume({remote:true,lockRetry:true});
    return;
   }
  }
  if(audio&&['playing','loading'].includes(status)&&!audio.paused)return resumeTask;
  if(audio&&status==='loading'&&resumeTask)return resumeTask;
  if(!audio||!['paused','playing','loading'].includes(status))return play(current,continuous,['error','paused'].includes(status)?startOffset:0);
  const track=audio,lease={owner:playOwner},id=token,ticket=++resumeRevision;mediaPlayLeases.set(track,lease);playWanted=true;audioSession.setIntent(true,{reacquire:remote&&track.paused});status='loading';if(remote)trackLockResume(track,{remote:true,retried:lockRetry});watch(id);emit();
  if(disposed||id!==token||ticket!==resumeRevision||status==='paused')return;
  const isCurrentResume=()=>!disposed&&id===token&&track===audio&&ticket===resumeRevision;
  function rejected(error){if(!isCurrentResume()||!['loading','playing'].includes(status))return;
   if(error?.name==='NotAllowedError'||error?.name==='AbortError'){lockResume=null;clearWatchdog();playWanted=false;audioSession.setIntent(false,{retainPlayback:true});status='paused';emit();return;}recover(id,error);
  }
   let attempt;try{attempt=requestTrackPlay(track,lease);}catch(error){rejected(error);return;}
  const task=Promise.resolve(attempt).then(()=>{
   if(!isCurrentResume()){stopObsoletePlay(track,lease);return;}
   if(status==='paused'){if(!track.paused)track.pause();return;}
   // A silent acknowledgement without a pause event gets one retry on the
   // same buffered element. Pause, Stop, focus transfer and a new lease win.
   if(track.paused&&remote&&lockResume&&!lockResume.retried&&track.readyState>=3&&
      !track.seeking&&!track.ended&&!track.error&&track.currentTime===lockResume.position&&
      audioNavigator?.audioSession?.state!=='interrupted'){
    resumeTask=null;return resume({remote:true,lockRetry:true});
   }
   if(track.paused){lockResume=null;clearWatchdog();playWanted=false;audioSession.setIntent(false,{retainPlayback:true});status='paused';emit();return;}
   if(!lockResume)status='playing';sync(id);prepareNext();startDurations();emit();
  }).catch(rejected).finally(()=>{if(ticket===resumeRevision)resumeTask=null;});
  resumeTask=task;return task;
 }
 function toggle(){if(status==='playing'||status==='loading'){pause();return}return resume();}
 function move(delta){if(whole)return;const index=current+delta;if(index>=0&&index<surah.verses.length)void play(index,continuous)}
 function destroy({retainSource=false}={}){playWanted=false;if(!audioSessionOwner)audioSession.destroy();if(sessionOwner.current===sessionHooks)sessionOwner.current=null;disposed=true;durationController.abort();token++;clearNext();release(retainSource)}
 function seek(seconds){if(disposed||!audio||!Number.isFinite(seconds))return;clearCompletionPublication();pendingNativeCompletion=false;if(!whole&&durationTable){const point=timelinePosition(durationTable,seconds);if(point.index!==current){void play(point.index,continuous,point.seconds,status==='playing');return;}seconds=point.seconds;}try{audio.currentTime=Math.max(0,Math.min(seconds,Number.isFinite(audio.duration)?Math.max(0,audio.duration-.01):86400));if(lockResume){lockResume.position=audio.currentTime;watch(token);}sync(token,true);}catch{}}
 return{play,playFromAyah,resume,toggle,pause,move,destroy,seek,requestOutput:()=>requestMediaOutput(audio),get state(){return{index:current,status,ayah,timingStatus,durationStatus,durationSeconds:whole?(Number.isFinite(audio?.duration)?audio.duration:0):(durationTable?.total||0),trackPositionSeconds:Number.isFinite(audio?.currentTime)?Math.max(0,audio.currentTime):startOffset,positionSeconds:(durationTable?.starts[current]||0)+(Number.isFinite(audio?.currentTime)?Math.max(0,audio.currentTime):startOffset)}}}
}
