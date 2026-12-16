import{createQuranSleepTimer}from './quran-sleep-timer.js';
import{createMediaSession}from './media-session.js';
import{claimPlayback,registerPlayback}from './media-playback-focus.js';
import{offlineAudioStore}from './quran-offline-store.js';
import{setForegroundAudio}from './audio-focus.js';
import{createQuranPlayer}from './quran-audio.js';
import{clearMediaOutputSources}from './media-output-core.js';
import{loadIndex,audioUrl}from './quran-data.js';
import{reciterInfo,reciterHasSurah,adjacentReciterSurah}from './quran-reciters.js';
import{makeQuranPlaylist}from './quran-playlist.js';
import{reciterRecording}from './quran-reciter-recording.js';
import{normalizeQuranSession}from './quran-session-recovery.js';

// Playback belongs to the app session, independent of mounted reader screens.
export function createQuranSession({loadCatalog=loadIndex,load=async number=>reciterRecording(await loadCatalog(),number),createPlayer=createQuranPlayer,getAudio=url=>offlineAudioStore.getAudio(url),watchAudio=offlineAudioStore.watchAudio,createAudio=url=>new Audio(url),loadSaved=reciter=>offlineAudioStore.listRecordings(reciter),media=createMediaSession(),claim=()=>{},random=Math.random,sleepClock={}}={}){
 let player=null,request=0,view={status:'stopped',surah:null,meta:null,reciter:null,index:0,ayah:null,timingStatus:'unavailable'};
 let offlineOnly=false,savedSurahs=new Set(),playlist=[],playlistIndex=-1,playlistBuilding=false,playlistId=0;
 const listeners=new Set(),sleepListeners=new Set(),audioOwner={},audioSessionOwner={};
 const notify=(listener,value)=>{try{listener(value);}catch(error){try{globalThis.reportError?.(error);}catch{}}};
 const releaseAudioSession=()=>audioSessionOwner.controller?.setIntent(false);
 let continuation=null,stopping=false;
 // Resolve the next chapter and its cache lookup while the current audio is running.
 // The ended handler must be able to call play() without waiting on IndexedDB.
 function clearContinuation(){continuation?.unwatch?.();continuation=null;}
 function prepareContinuation(id){
  if(id!==request||continuation?.owner===id)return;
  const number=adjacent(1);if(number===null)return;
  const reciter=playlist.length?playlist[playlistIndex+1].reciter:view.reciter;
  const audioReciter=!offlineOnly&&globalThis.navigator?.onLine!==false?(reciterInfo(reciter).continuousReciter||reciter):reciter;
  const pending={owner:id,number,reciter,audioReciter,audioReady:false,blob:null,saved:new Set(savedSurahs)};continuation=pending;
  pending.task=Promise.all([load(number),loadCatalog()]).then(([surah,catalog])=>{
   pending.surah=surah;pending.catalog=catalog;
   if(id!==request||continuation!==pending)return surah;
   const url=audioUrl(surah.verses[0].number,audioReciter,number);
   function remember(blob){
    if(id!==request||continuation!==pending||pending.blob)return;
    pending.blob=blob;pending.audioReady=true;
    if(blob)pending.unwatch?.();
   }
   // A download can finish after a cache miss, or while that read is still pending.
   pending.unwatch=watchAudio?.(url,remember);
   void Promise.resolve().then(()=>getAudio(url)).then(remember).catch(()=>{if(!offlineOnly)remember(null);});
   return surah;
  }).catch(()=>null); // Prefetch failure leaves the current chapter playing.
 }
 const preparedContinuation=(number,reciter)=>continuation?.owner===request&&continuation.number===number&&continuation.reciter===reciter?continuation:null;
 // Reuse the media element the listener started across whole-surah tracks.
 // Mobile playback permission belongs to that element, not a new Audio object.
 let chapterAudio=null;
 const createChapterAudio=url=>{if(!chapterAudio)chapterAudio=createAudio(url);else chapterAudio.src=url;return chapterAudio;};
 const adjacent=delta=>{if(playlist.length)return playlist[playlistIndex+delta]?.surah??null;let number=view.surah?adjacentReciterSurah(view.reciter,view.surah.number,delta):null;while(offlineOnly&&number!==null&&!savedSurahs.has(number))number=adjacentReciterSurah(view.reciter,number,delta);return number;};
 const snapshot=()=>({...view,sleepTimer:sleepTimer.state,durationStatus:player?.state?.durationStatus||(view.durationSeconds?'ready':'loading'),durationSeconds:player?.state?.durationSeconds||view.durationSeconds||0,positionSeconds:player?.state?.positionSeconds??view.elapsedSeconds??view.positionSeconds??0,trackPositionSeconds:player?.state?.trackPositionSeconds??player?.state?.positionSeconds??view.positionSeconds??0,canSeek:!!player,offlineOnly,playlistBuilding,playlist:playlist.length?{id:playlistId,index:playlistIndex,tracks:playlist.slice()}:null,canPrevious:adjacent(-1)!==null,canNext:adjacent(1)!==null});
 const sleepTimer=createQuranSleepTimer({...sleepClock,onExpire:pause,onChange:state=>{for(const fn of sleepListeners)notify(fn,state);}});
 const emit=({handoff=false}={})=>{
  if(sleepTimer.check())return;
  // Keep automatic transitions distinct from a real pause for ambience listeners.
  view.automaticHandoff=handoff||(view.status==='loading'&&view.automaticHandoff===true);
  if(['loading','playing'].includes(view.status))claim();const s=snapshot(),r=view.reciter?reciterInfo(view.reciter):null;if(!handoff){media.update(view.surah?{preferChapters:true,status:view.status,awaitingAudioClock:view.awaitingAudioClock,title:view.meta?.name||'Коран',artist:r?.name||'SALAH',artwork:r?.portrait?new URL(r.portrait,globalThis.location?.href||'https://skodytunez-maker.github.io/salah/').href:null,duration:s.durationSeconds,position:s.positionSeconds}:null,{play:resumeRemote,pause,stop,seekto:e=>player?.seek?.(e.seekTime),seekbackward:e=>player?.seek?.(snapshot().positionSeconds-(e.seekOffset||10)),seekforward:e=>player?.seek?.(snapshot().positionSeconds+(e.seekOffset||10)),previoustrack:()=>changeSurah(-1),nexttrack:()=>changeSurah(1,false,true)});setForegroundAudio(audioOwner,['loading','playing'].includes(view.status));}for(const listener of listeners)notify(listener,snapshot())};
 function stop(){stopping=true;try{if(typeof player?.pause==='function'||!player&&(view.surah||playlistBuilding))pause();}finally{stopping=false}clearContinuation();offlineOnly=false;savedSurahs=new Set();playlist=[];playlistIndex=-1;playlistBuilding=false;request++;player?.destroy();player=null;releaseAudioSession();if(chapterAudio){chapterAudio.pause();clearMediaOutputSources(chapterAudio);chapterAudio.src='';}view={status:'stopped',surah:null,meta:null,reciter:null,index:0,ayah:null,timingStatus:'unavailable'};sleepTimer.clear();emit()}
 async function restoreSession(value){
  const saved=normalizeQuranSession(value);if(!saved||view.surah||player||playlistBuilding)return false;
  const id=++request;clearContinuation();offlineOnly=saved.offlineOnly;playlist=saved.playlist?.tracks||[];playlistIndex=saved.playlist?.index??-1;if(playlist.length)playlistId++;
  view={surah:{number:saved.surah},meta:{number:saved.surah,name:saved.name},reciter:saved.reciter,index:saved.index,ayah:saved.ayah,positionSeconds:saved.seconds,elapsedSeconds:saved.elapsed,durationSeconds:saved.duration,timingStatus:'unavailable',status:'paused'};emit();
  try{
   const [surah,catalog,records]=await Promise.all([load(saved.surah),loadCatalog(),offlineOnly?loadSaved(saved.reciter):[]]);
   if(id!==request)return false;
   if(saved.index>=surah.verses.length){stop();return false;}
   savedSurahs=new Set(records.map(record=>record.surah));view={...view,surah,meta:catalog.surahs[saved.surah-1]};emit();
  }catch{if(id!==request)return false;} // Keep the paused card; the next play tap can retry local metadata.
  return true;
 }
 async function start(surah,reciter,index=0,autoplay=true,offline=false,seconds=0,preferContinuous=true,keepPlaylist=false,fromAyah=false,{prepared=null,automaticHandoff=false,remoteNext=false}={}){
  reciterInfo(reciter);if(preferContinuous&&!offline&&globalThis.navigator?.onLine!==false&&autoplay&&index===0&&seconds===0&&reciterInfo(reciter).continuousReciter)reciter=reciterInfo(reciter).continuousReciter;if(!reciterHasSurah(reciter,surah?.number))return;
  if(!surah?.verses?.length||!Number.isInteger(index)||index<0||index>=surah.verses.length)return;
  if(!keepPlaylist){playlist=[];playlistIndex=-1;playlistBuilding=false;}
  if(player&&view.surah.number===surah.number&&view.reciter===reciter&&offlineOnly===offline){if(fromAyah)await player.playFromAyah(index+1);else player.play(index,true,seconds);emit();return}
  const id=++request;clearContinuation();player?.destroy();player=null;offlineOnly=offline;savedSurahs=new Set();
  view={surah,meta:{number:surah.number,name:'Сура '+surah.number},reciter,index,positionSeconds:seconds,ayah:reciterInfo(reciter).format==='verse'?surah.verses[index].ayah:null,timingStatus:reciterInfo(reciter).format==='verse'?'ready':'idle',status:'loading',automaticHandoff};emit();
  try{
   const catalog=prepared?.catalog||await loadCatalog();if(id!==request)return;
   view.meta=catalog.surahs[surah.number-1];
   if(offlineOnly){const saved=prepared?[...prepared.saved].map(surah=>({surah})):await loadSaved(reciter);if(id!==request)return;savedSurahs=new Set(saved.map(record=>record.surah));if(!savedSurahs.has(surah.number))throw Error('Сура не скачана');}
   if(!autoplay){releaseAudioSession();view.status='paused';emit();return}
   player=createPlayer({surah,reciter,offlineOnly,audioSessionOwner,automaticHandoff:automaticHandoff||remoteNext,...(prepared&&prepared.audioReciter===reciter&&(prepared.audioReady||!offlineOnly)?{initialAudio:prepared.blob}:{}),...(reciterInfo(reciter).format==='surah'?{createAudio:createChapterAudio}:{}),onState:state=>{if(id!==request||stopping&&state.status!=='paused')return;view={...view,index:state.index,status:state.status,awaitingAudioClock:state.awaitingAudioClock===true,ayah:state.ayah,timingStatus:state.timingStatus};if(state.status==='ended'&&sleepTimer.surahEnded())return;if(state.status==='playing')prepareContinuation(id);if(state.status==='ended'&&adjacent(1)!==null){emit({handoff:true});if(id===request&&view.status==='ended')void changeSurah(1,true);return;}emit()},onVerse:()=>{},onError:()=>{}});
   if(fromAyah)await player.playFromAyah(index+1);else player.play(index,true,seconds);
  }catch{if(id===request){releaseAudioSession();view.status='error';emit()}}
 }
 async function changeSurah(delta,automatic=false,remote=false){
  if(![-1,1].includes(delta)||!view.surah)return;
  if(playlist.length)return playPlaylistEntry(playlistIndex+delta,automatic,remote);
  const number=adjacent(delta);if(number===null)return;
  // Use the prepared recording on a system Next gesture, before iOS suspends
  // the JS task. Never block a manual skip on an unfinished prefetch.
  const reciter=view.reciter,prepared=nextSource(number,reciter,automatic,remote),id=++request;clearContinuation();releaseForNext(automatic,prepared);
  view={...view,surah:{number},meta:{number,name:'Сура '+number},index:0,positionSeconds:0,ayah:null,timingStatus:'loading',status:'loading',automaticHandoff:automatic};emit();
  try{const surah=prepared?.surah||await (prepared?.task?.then(data=>data||load(number))||load(number));if(id!==request)return;await start(surah,reciter,0,true,offlineOnly,0,true,false,false,{prepared,automaticHandoff:automatic,remoteNext:remote})}catch{if(id===request){releaseAudioSession();view.status='error';emit()}}
 }
 function nextSource(number,reciter,automatic,remote){
  const next=preparedContinuation(number,reciter);
  if(automatic)return next;
  if(!remote||!next?.surah||!next.catalog)return null;
  if(offlineOnly||globalThis.navigator?.onLine===false)return next.blob?next:null;
  return next;
 }
 function releaseForNext(automatic,prepared){
  const reuse=prepared&&chapterAudio&&reciterInfo(view.reciter).format==='surah'&&reciterInfo(prepared.audioReciter).format==='surah';
  player?.destroy({retainSource:automatic||!!reuse});player=null;
 }
 async function playPlaylistEntry(position,automatic=false,remote=false){
  const entry=playlist[position];if(!entry)return false;
  const prepared=nextSource(entry.surah,entry.reciter,automatic,remote),queue=playlist,id=++request;clearContinuation();releaseForNext(automatic,prepared);playlistIndex=position;
  view={...view,surah:{number:entry.surah},meta:{number:entry.surah,name:'Сура '+entry.surah},reciter:entry.reciter,index:0,positionSeconds:0,ayah:null,timingStatus:'loading',status:'loading',automaticHandoff:automatic};emit();
  try{const data=prepared?.surah||await (prepared?.task?.then(data=>data||load(entry.surah))||load(entry.surah));if(id!==request||queue!==playlist)return false;await start(data,entry.reciter,0,true,false,0,true,true,false,{prepared,automaticHandoff:automatic,remoteNext:remote});return true;}catch{if(id===request){releaseAudioSession();view.status='error';emit();}return false;}
 }
 async function startPlaylist(){
  if(offlineOnly||playlistBuilding)return false;
  const currentSurah=view.surah?.number,id=++request;clearContinuation();player?.destroy();player=null;playlist=[];playlistIndex=-1;playlistBuilding=true;view={...view,status:'loading',automaticHandoff:false};emit();
  try{const catalog=await loadCatalog();if(id!==request)return false;playlist=makeQuranPlaylist(catalog,{random,currentSurah});playlistId++;playlistBuilding=false;if(!playlist.length)throw Error('Нет доступных записей');return playPlaylistEntry(0);}catch{if(id===request){playlistBuilding=false;releaseAudioSession();view.status='error';emit();}return false;}
 }
 async function changeReciter(reciter){
  reciterInfo(reciter);if(!view.surah||!reciterHasSurah(reciter,view.surah.number))return false;
  const chosen=reciterInfo(reciter);
  if(!offlineOnly&&globalThis.navigator?.onLine!==false&&!chosen.variantOf&&chosen.continuousReciter&&(reciterInfo(view.reciter).format==='surah'||view.index===0))reciter=chosen.continuousReciter;
  if(reciter===view.reciter)return true;
  if(offlineOnly){const pending=request,number=view.surah.number;const records=await loadSaved(reciter);if(pending!==request||!view.surah||!records.some(record=>record.surah===number))return false;}
  const number=view.surah.number,surah=view.surah,autoplay=['playing','loading'].includes(view.status);
  const index=reciterInfo(view.reciter).format==='verse'&&reciterInfo(reciter).format==='verse'?view.index:0;
  const id=++request;clearContinuation();player?.destroy();player=null;
  view={...view,reciter,index,ayah:null,timingStatus:'loading',status:autoplay?'loading':'paused',automaticHandoff:false};emit();
  try{const data=surah.verses?surah:await load(number);if(id!==request)return false;await start(data,reciter,index,autoplay,offlineOnly,0,false);return true}catch{if(id===request){releaseAudioSession();view.status='error';emit()}return false}
 }
 function pause(){if(!player&&chapterAudio&&!chapterAudio.paused)chapterAudio.pause();try{if(player)player.pause();else if(view.surah||playlistBuilding){request++;playlistBuilding=false;releaseAudioSession();view.status='paused';emit()}}finally{if(chapterAudio&&!chapterAudio.paused)chapterAudio.pause();}}
 function resumeRemote(){return resume({remote:true});}
 function resume(options){
  if(!view.surah||sleepTimer.check())return;
  if(player){if(typeof player.resume==='function')return player.resume(options);if(!['playing','loading'].includes(view.status))return player.toggle();return;}
  if(view.status!=='loading')return toggle();
 }
 function toggle(){
  if(!view.surah||sleepTimer.check())return;
  if(player){player.toggle();return}
  if(view.status==='loading'){pause();return}
  const number=view.surah.number,reciter=view.reciter;
  const index=view.index,seconds=view.positionSeconds||0,keepPlaylist=playlist.length>0;
  if(view.surah.verses)start(view.surah,reciter,index,true,offlineOnly,seconds,false,keepPlaylist);else{
   const id=++request;clearContinuation();view={...view,status:'loading',automaticHandoff:false};emit();
   load(number).then(surah=>{if(id===request)start(surah,reciter,index,true,offlineOnly,seconds,false,keepPlaylist)}).catch(()=>{if(id===request){view.status='error';emit()}});
  }
 }
 return{restoreSession,subscribeSleepTimer(fn){sleepListeners.add(fn);notify(fn,sleepTimer.state);return()=>sleepListeners.delete(fn);},setSleepTimer:value=>view.surah?sleepTimer.set(value):false,checkSleepTimer:()=>sleepTimer.check(),startFromAyah:(surah,reciter,ayah)=>start(surah,reciter,ayah-1,true,false,0,false,false,true),seek:seconds=>player?.seek?.(seconds),start,startPlaylist,playPlaylistEntry,changeSurah,changeReciter,resume,toggle,pause,stop,requestOutput:()=>player?.requestOutput?.()||Promise.resolve({status:'no-media'}),get state(){return snapshot()},subscribe(listener){listeners.add(listener);notify(listener,snapshot());return()=>listeners.delete(listener)}};
}
const quranOwner={};export const quranPlayback=createQuranSession({claim:()=>claimPlayback(quranOwner)});registerPlayback(quranOwner,()=>quranPlayback.pause());
