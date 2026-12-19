import{mountBroadcast,watchRadioHome,prepareRadioState}from './radio-broadcast.js';
import{mountRadioStation}from './radio-station.js';
import{mountRadioHost}from './radio-host.js';
import{RADIO_VOICES,radioCandidateBatch,measureRadioTrack,continuousDay,planRadioDay,radioOrder,radioDayNumber,radioVerseLengths,scheduledRadioUrl}from './radio-candidates.js';
import{verifiedTeamPreviewId,teamPreviewVerified as ownerVerified,teamPreviewRadioHint,teamPreviewUnavailable,verifyTeamPreviewAccess as verifyOwner,onTeamPreviewChange as onOwnerChange}from './team-preview-access.js';
import{loadIndex,audioUrl}from './quran-data.js';
import{reciterInfo,reciterHasSurah,reciterIsAvailable}from './quran-reciters.js';
import{reciterRecording}from './quran-reciter-recording.js';
import{quranPlayback}from './quran-session.js';
import{reciterImageUrl}from './approved-catalog.js';
import{esc,setUiMessage,uiLeaf}from './ui.js';
import{subscribeLanguage,translateUi}from './i18n.js';
import{teamLeaf,teamAttr,teamMessage,teamMarkup}from './team-ui.js';
import{shuffleRadio,selectRadioProgram,measureRadioCandidates,probeRadioDuration}from './radio-program-core.js';
import{radioQuizQuestions,initialRadioQuiz,stepRadioQuiz}from './radio-quiz-core.js';
const TABS=[['air',teamLeaf('air')],['program',teamLeaf('program')],['quiz',teamLeaf('quiz')]];
export const radioBeacon=()=>'<svg viewBox="0 0 28 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="14" cy="14" r="2.5" fill="currentColor" stroke="none"/><path d="M8.5 8.5a7.8 7.8 0 0 0 0 11m11-11a7.8 7.8 0 0 1 0 11M5 5a12.7 12.7 0 0 0 0 18M23 5a12.7 12.7 0 0 1 0 18"/></svg>';
export function mountHomeRadioEntry(host,{publicQuiz=false}={}){
 if(!host)return()=>{};
 const draw=()=>{
  const verified=ownerVerified(),visible=verified||teamPreviewRadioHint();
  if(publicQuiz&&(!visible||(activeDispose?.parked&&!activeDispose.staff))){
   if(!host.querySelector('[data-listener-radio]')){
    host.innerHTML='<a class="home-radio-beacon" data-listener-radio href="#radio?listen=1">'+radioBeacon()+'<span>'+teamLeaf('radio')+'</span></a>';
    translateUi(host);
   }
   host.hidden=false;return;
  }
  if(host.querySelector('[data-listener-radio]'))host.replaceChildren();
  host.hidden=!visible;
  if(!visible){host.replaceChildren();return;}
  if(!host.firstElementChild)host.innerHTML='<a class="home-radio-beacon" '+teamAttr('radioTitle',{},'aria-label')+'>'+radioBeacon()+'<span>'+teamLeaf('radio')+'</span></a>';
  const entry=host.firstElementChild;
  if(verified||publicQuiz&&visible){entry.href='#radio';entry.removeAttribute('aria-disabled');}
  else{entry.removeAttribute('href');entry.setAttribute('aria-disabled','true');}
 };
 let removeDock=null;
 const syncDock=()=>{
  if(publicQuiz&&activeDispose?.parked){
   if(!removeDock)removeDock=mountRadioDock(host.ownerDocument,activeDispose);
  }else{removeDock?.();removeDock=null;}
 };
 const unwatch=publicQuiz?watchRadioHome(host):null;
 const refresh=()=>{draw();unwatch?.repaint?.();syncDock();};
 refresh();translateUi(host);const off=onOwnerChange(refresh),stopLocale=subscribeLanguage(()=>translateUi(host)),timer=setInterval(refresh,15000);
 homeDocks.add(syncDock);
 return()=>{homeDocks.delete(syncDock);removeDock?.();unwatch?.();stopLocale();off();clearInterval(timer);host.innerHTML='';host.hidden=true;};
}
// Conservative seconds from byte lengths and MP3 frame rates for the catalogue below.
// Already streamed by the Quran player. No copies of readings in the installation.
// [surah, MPEG audio duration (s), legacy rounded programme value].
// Match only the original starter plan, never override a custom measured recording.
const starter=[[79,195.056,199],[80,220.421,221],[81,114.051,118],[82,136.777,138],[83,191.06,195],[84,160.209,161],[86,100.232,101],[87,80.039,84],[88,134.165,135],[89,155.063,159],[90,120.033,121],[91,63.06,67],[92,111.621,113],[93,49.058,53],[94,43.024,44],[95,75.233,115],[96,95.138,96],[97,33.045,37],[98,126.459,127],[99,46.054,50],[100,70.034,71],[101,45.061,49],[102,62.616,64],[103,21.055,25],[104,58.044,59],[105,31.06,35],[106,42.553,43],[107,33.045,37],[108,24.529,25],[109,34.038,38],[110,34.952,36],[111,32.052,36],[112,21.708,23],[113,25.051,29],[114,50.051,51]];
const starterVoice=surah=>surah%2?'ar.mahermuaiqlycontinuous':'ar.alafasycontinuous';
function restoreProgramme(rows){
 const legacy=rows.length===starter.length&&rows.every(({surah,reciter,duration},i)=>
  surah===starter[i][0]&&reciter===starterVoice(surah)&&duration===starter[i][2]);
 return legacy?rows.map((r,i)=>({...r,duration:starter[i][1]})):rows;
}
function radioReadings(catalog,tracks){
 return tracks.map(track=>({...track,kind:'quran',src:track.url,title:catalog.surahs[track.surah-1].name,
  artist:reciterInfo(track.reciter).name.replace(' · сура целиком','')}));
}
function restoreRadioTracks(catalog,rows){
 return radioReadings(catalog,restoreProgramme(rows).flatMap(({surah,reciter,duration})=>{
  let info;try{info=reciterInfo(reciter);}catch{return [];}
  if(info?.id!==reciter||!catalog.surahs[surah-1])return [];
  if(!reciterIsAvailable(reciter)){
   const url=scheduledRadioUrl(reciter,surah,duration);
   return url?[{surah,reciter,duration,url,urls:[url],verseSeconds:undefined}]:[];
  }
  if(!reciterHasSurah(reciter,surah))return [];
  const {verses}=reciterRecording(catalog,surah);
  const urls=(info.format==='verse'?verses:verses.slice(0,1)).map(v=>audioUrl(v.number,reciter,surah));
  const verseSeconds=urls.length>1?radioVerseLengths(reciter,surah,duration):undefined;
  return [{surah,reciter,duration,url:urls[0],urls,verseSeconds}];
 }));
}
function connectBroadcast(station,root,catalog,staff,allowed,opening,prepareDay,stationZone){
 return mountBroadcast(root,{catalog,station,staff,allowed,opening,prepareDay,stationZone,advanceDay:continuousDay,restoreTracks:rows=>restoreRadioTracks(catalog,rows)});
}
function pausePersonalReading(){
 if(['playing','loading'].includes(quranPlayback.state?.status))quranPlayback.pause();
}
let activeDispose=null;
function sessionHref(session){return session?.staff&&(ownerVerified()||teamPreviewRadioHint())?'#radio':'#radio?listen=1';}
export function radioReturnHref(){return sessionHref(activeDispose?.parked?activeDispose:{staff:true});}
const homeDocks=new Set();
function mountRadioDock(doc,session){
 const win=doc.defaultView,dock=doc.getElementById('app-bottom-dock')||doc.body;
 const card=doc.createElement('section'),href=sessionHref(session);
 card.id='radio-home-player';card.className='quran-global-player';
 const icon=path=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
 // Two copies of each 32-unit curve let the crossing move right through the viewport.
 const softWave='c4 0 6 8 11 8s6 -18 10 -18 4 10 11 10';
 const brightWave='c5 0 7 -10 11 -10s5 20 10 20 5 -10 11 -10';
 const wave='<svg class="radio-dock-wave" aria-hidden="true" viewBox="0 0 34 40" fill="none" stroke="currentColor" stroke-linecap="round"><g>'+
  '<path opacity=".62" stroke-width="1.35" d="M1 20'+softWave.repeat(2)+'"/><path stroke-width="1.85" d="M1 20'+brightWave.repeat(2)+'"/></g></svg>';
 card.innerHTML='<a class="radio-dock-open" href="'+href+'">'+wave+
  '<span class="radio-dock-copy"><span class="radio-dock-brand">'+radioBeacon()+teamLeaf('radioTitle')+'</span><span class="radio-dock-title"><strong dir="auto"></strong>'+icon('m6 15 6-6 6 6')+'</span><small dir="auto"></small></span></a>'+
  '<div class="radio-dock-actions"><button type="button" data-toggle-radio></button>'+
  '<button type="button" data-stop-radio>'+icon('M6 6l12 12M6 18 18 6')+'<span>'+uiLeaf('player.close')+'</span></button></div>';
 const title=card.querySelector('strong'),artist=card.querySelector('small'),toggle=card.querySelector('[data-toggle-radio]');
 const render=()=>{
  const state=session.station.dockState();
  card.classList.toggle('is-playing',state.sounding);
  toggle.disabled=!state.canToggle;
  const mode=state.paused?'play':'pause';
  if(toggle.dataset.mode!==mode){
   toggle.dataset.mode=mode;
   toggle.innerHTML=icon(state.paused?'M6.5 5l11 7-11 7z':'M8 5v14M16 5v14')+'<span>'+uiLeaf('player.'+mode)+'</span>';
  }
  if(state.adhan){title.innerHTML=uiLeaf('notifyUi.adhan');title.append(' · '+state.title);}
  else title.textContent=state.title;
  artist.textContent=state.artist;
  if(state.paused)artist.innerHTML=uiLeaf('player.pausedState');
  if(state.offline)artist.innerHTML=teamLeaf('rsOffline');
 };
 toggle.onclick=()=>session.station.toggleListening();
 card.querySelector('[data-stop-radio]').onclick=()=>session.stopListening();
 const detach=session.station.watchDock(render);
 translateUi(card);
 const off=subscribeLanguage(()=>{render();translateUi(card);});
 const changed=()=>win.dispatchEvent(new win.Event('salah:radio-dock'));
 dock.append(card);changed();
 return ()=>{detach();off();card.remove();changed();};
}
export function radioAdhan(event){return activeDispose?.handleAdhan?.(event)===true;}
function attachPlayback(dispose,{host,root,station,broadcast,staff,allowBackground,canReturn,leave,enter}){
 // Only retain a user-started common broadcast. Detached pages must never
 // request a microphone, poll the private desk or navigate on access changes.
 dispose.staff=staff;dispose.station=station;dispose.handleAdhan=station.handleAdhan;
 dispose.stopListening=()=>{if(dispose.parked){station.stopListening();stopRadioPreview();}};
 dispose.park=()=>{
  if(!allowBackground()||!station.canPark())return false;
  if(!dispose.parked){
   dispose.parked=true;
   leave?.();broadcast.setParked(true);
   root.remove();station.tab('background');
  }
  return true;
 };
 dispose.resume=(target,asStaff)=>{
  if(!dispose.parked||target!==host||staff!==asStaff||!station.canPark()||!canReturn())return false;
  dispose.parked=false;
  host.replaceChildren(root);station.tab('air');enter?.();
  broadcast.setParked(false);translateUi(root);
  return true;
 };
}
function idleRadio(dispose){
 if(dispose===activeDispose&&dispose.parked)stopRadioPreview();
}
export async function showRadioListener(host,{readClock,allowed,allowBackground=()=>false,load=loadIndex}){
 if(allowed()&&activeDispose?.resume?.(host,false))return activeDispose;
 stopRadioPreview();
 let live=true,station,speaker,broadcast,root,opening,offAccess;
 const valid=()=>live&&host.isConnected&&(dispose.parked?allowBackground():allowed());
 const dispose=()=>{if(!live)return;live=false;offAccess?.();opening?.cancel();broadcast?.dispose();station?.dispose();speaker?.dispose();root?.remove();};
 activeDispose=dispose;
 if(!valid())return dispose;
 const loading=()=>'<a class="rq-entry" href="#radio?quiz=live">'+teamLeaf('quiz')+' →</a><p role="status">'+teamLeaf('opening')+'</p>';
 host.innerHTML='<section class="radio-preview radio-listener"><a class="radio-back" href="#home">'+teamLeaf('backHome')+'</a><h1>'+teamLeaf('radioTitle')+'</h1><div class="radio-pages">'+loading()+'</div></section>';
 root=host.querySelector('.radio-listener');
 // A push or a cold launch may open the public URL before verification
 // completes. Never replace an already playing public session on a grant.
 const desk=host.ownerDocument.createElement('a');
 desk.href='#radio';desk.className='radio-back';desk.innerHTML=teamLeaf('rbSettings');
 const refreshAccess=()=>{
  if(!live||activeDispose!==dispose)return;
  if(!ownerVerified()){desk.remove();return;}
  const location=host.ownerDocument.defaultView?.location;
  if(!dispose.parked&&valid()&&location?.hash==='#radio?listen=1'&&!station?.canPark()){
   location.replace('#radio');return;
  }
  root.querySelector('h1').after(desk);
 };
 offAccess=onOwnerChange(refreshAccess);refreshAccess();
 translateUi(root);
 const pages=root.querySelector('.radio-pages');
 async function connect(){
  if(!valid()||!root.isConnected)return;
  try{
   if(!host.ownerDocument.hidden)opening=prepareRadioState(host.ownerDocument.defaultView);
   const catalog=await load();
   if(!valid()||!root.isConnected){opening?.cancel();return;}
   pages.querySelector('p').remove();
   speaker=mountRadioHost(root,{allowed:valid,readState:()=>({tab:'air'})});
   // A hash change can precede route teardown by one visibility or media event.
   // Keep only an already playing public broadcast alive during that gap.
   // Chat, microphone and loading still require the current route.
   const audioAllowed=()=>valid()||!!(live&&host.isConnected&&allowBackground()&&station?.canPark());
   station=mountRadioStation(root,{readClock,host:speaker,allowed:audioAllowed,listener:true,onListen:pausePersonalReading,onIdle:()=>idleRadio(dispose)});
   broadcast=connectBroadcast(station,root,catalog,false,valid,opening,null,()=>readClock()?.zone);
   opening=null;
   attachPlayback(dispose,{host,root,station,broadcast,staff:false,allowBackground,canReturn:allowed});
   translateUi(root);
  }catch{
   opening?.cancel();opening=null;
   if(!valid()||!root.isConnected)return;
   broadcast?.dispose();station?.dispose();speaker?.dispose();
   broadcast=station=speaker=null;
   pages.innerHTML='<p role="status">'+teamLeaf('openFailed')+'</p><button type="button" class="button secondary" data-retry-radio-index>'+teamLeaf('rbRetry')+'</button>';
   const retry=pages.querySelector('[data-retry-radio-index]');
   retry.onclick=()=>{
    if(!valid()||!retry.isConnected||retry.disabled)return;
    retry.disabled=true;
    pages.innerHTML=loading();translateUi(pages);
    void connect();
   };
   translateUi(pages);
  }
 }
 await connect();
 return dispose;
}
export const studioIsPlaying=()=>activeDispose?.isStudioPlaying?.()===true;
export function stopRadioPreview({keepLive=false}={}){
 if(keepLive&&activeDispose?.park?.())return;
 const prev=activeDispose;
 activeDispose=null;prev?.();
 if(prev?.parked)for(const sync of homeDocks)sync();
}
export async function showRadioPreview(host,options={}){
 const {allowBackground=()=>false,readClock=()=>({}),verify=()=>verifyOwner(),isOwner=ownerVerified,subscribe=onOwnerChange,load=loadIndex,probe=probeRadioDuration,play=(catalog,track)=>quranPlayback.start(reciterRecording(catalog,track.surah),track.reciter)}=options;
 const parked=activeDispose;
 if(parked?.staff&&parked.parked&&!isOwner()&&teamPreviewRadioHint()){
  // Keep the detached player alive while the server renews the grant.
  // Never attach the private panel until both identity checks pass.
  const hash=host.ownerDocument.defaultView?.location?.hash;
  host.innerHTML='<section class="panel radio-private"><p role="status">'+teamLeaf('rbCheck')+'</p></section>';
  translateUi(host);
  try{await verify();}catch{}
  if(!host.isConnected||host.ownerDocument.defaultView?.location?.hash!==hash||
     activeDispose&&(activeDispose!==parked||!parked.parked))return parked;
  if(activeDispose===parked&&!isOwner()&&teamPreviewUnavailable()){
   host.innerHTML='<section class="panel radio-private" data-radio-retry><p role="status">'+teamLeaf('rbCheck')+'</p><button class="button secondary" type="button" data-radio-check>'+teamLeaf('rbRetry')+'</button></section>';
   const retry=host.querySelector('[data-radio-check]');
   retry.onclick=()=>{if(retry.isConnected&&activeDispose===parked){retry.disabled=true;void showRadioPreview(host,options);}};
   translateUi(host);return parked;
  }
 }
 if(isOwner()&&activeDispose?.resume?.(host,true))return activeDispose;
 stopRadioPreview();
 let alive=true,guard=null,controller=null,tab='air',catalog=null,questions=[],quiz=initialRadioQuiz(),program=null,busy=false,measured=0,total=0,notice='',root=null,voiceQuery='';
 let off=null,station=null,broadcast=null,hostVoice=null;
 const selected=new Set(),durations=new Map(),dirty=new Set(['air','program','quiz']);
 const current=()=>alive&&!dispose.parked&&host.isConnected;
 const stopLocale=subscribeLanguage(()=>{if(current())translateUi(host);});
 const dispose=()=>{if(!alive)return;stopLocale();alive=false;broadcast?.dispose();station?.dispose();hostVoice?.dispose();clearInterval(guard);controller?.abort();off?.();root?.removeEventListener('click',onClick);root?.removeEventListener('change',onChange);root?.removeEventListener('keydown',onKey);root?.removeEventListener('input',onVoiceSearch);root?.remove();};
 dispose.isStudioPlaying=()=>current()&&station?.listening()===true;
 activeDispose=dispose;
 const denied=message=>{
  controller?.abort();
  const temporary=teamPreviewUnavailable();
  const actions=temporary?'<div class="rb-recover"><button type="button" class="button secondary" data-radio-check>'+teamLeaf('rbRetry')+'</button><a href="#radio?listen=1">'+teamLeaf('rsListen')+'</a></div>':'<a href="#staff">'+teamLeaf('teamLogin')+'</a>';
  host.innerHTML='<section class="panel radio-private" data-radio-retry><h1>'+teamLeaf('radioTitle')+'</h1><p role="status">'+teamMarkup(temporary?teamMessage('rbCheck'):message)+'</p>'+actions+'</section>';
  const retry=host.querySelector('[data-radio-check]');
  if(retry)retry.onclick=()=>{if(activeDispose===dispose&&retry.isConnected)void showRadioPreview(host,options);};
 };
 const accessChanged=()=>{
  if(dispose.parked){
   if(!isOwner()&&!teamPreviewRadioHint()&&activeDispose===dispose)stopRadioPreview();
   return;
  }
  if(!current()||isOwner())return;
  // Close the private controls first. A remembered identity only permits
  // a fresh check, never a protected mount without a current grant.
  dispose();
  if(teamPreviewRadioHint()&&!teamPreviewUnavailable())void showRadioPreview(host,options);
  else denied(teamMessage('verifyAgain'));
 };
 host.innerHTML='<section class="panel radio-private"><p role="status">'+teamLeaf('opening')+'</p></section>';
 try{
  if(!await verify()||!isOwner()){if(current())denied(teamMessage('access'));return dispose;}
  if(!current())return dispose;
  RADIO_VOICES.filter(reciterIsAvailable).forEach(id=>selected.add(id));
  off=subscribe(accessChanged);
  catalog=await load();if(!current())return dispose;
  if(!isOwner()){accessChanged();return dispose;}
  questions=radioQuizQuestions(catalog);
  guard=setInterval(()=>{
   accessChanged();
   // Only update the on-screen draft. Never redraw or replace a live show at midnight.
   if(current()&&isOwner()&&tab==='program'&&!host.ownerDocument.hidden&&preview&&
      preview.day!==radioDayNumber(Date.now(),readClock()?.zone)&&!station?.programme().live)refreshProgramme();
  },5000);
 }catch{if(current())denied(teamMessage('openFailed'));return dispose;}
 const time=seconds=>{const s=Math.floor(seconds);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
 const durationLabel=seconds=>seconds<3600?time(seconds):Math.floor(seconds/3600)+':'+time(seconds%3600).padStart(5,'0');
 const VOICES=RADIO_VOICES.filter(reciterIsAvailable);
 const voiceName=id=>reciterInfo(id).name.replace(' · сура целиком','');
 const trackMarkup=(track,i)=>'<li><span class="radio-track-number">'+(i+1)+'</span><div><strong>'+esc(catalog.surahs[track.surah-1].name)+'</strong><small>'+esc(voiceName(track.reciter))+'</small></div><span dir="ltr">'+time(track.duration)+'</span><button type="button" class="radio-track-play" data-audition="'+i+'" '+teamAttr('listenSurah',{name:catalog.surahs[track.surah-1].name})+'>▷</button></li>';
 function airMarkup(){
  const cover=reciterInfo(program?.tracks[0]?.reciter||VOICES[0]);
  return '<article class="radio-air-card"><div class="radio-air-label">'+radioBeacon()+'<span>'+teamLeaf('readingProgram')+'</span></div><img class="radio-air-portrait" src="'+esc(reciterImageUrl(cover.portrait))+'" alt="'+esc(cover.name)+'"><h2>'+teamLeaf('quranRecitation')+'</h2><p>'+esc(voiceName(cover.id))+'</p><div class="radio-wave" aria-hidden="true">'+Array.from({length:17},(_,i)=>'<i style="--bar:'+((i*7)%11+5)+'"></i>').join('')+'</div><button type="button" class="button" data-open-program>'+teamLeaf('buildProgram')+'</button><small>'+teamLeaf('shortDifferent')+'</small></article><section class="panel radio-next"><span class="eyebrow">'+teamLeaf('quizBrand')+'</span><h2>'+teamLeaf('testKnowledge')+'</h2><p class="muted">'+teamLeaf('quizDescription')+'</p><button type="button" class="button secondary" data-open-quiz>'+teamLeaf('openQuiz')+'</button></section>';
 }
 const progressText=()=>busy?teamMessage('checking',{done:measured,total}):notice;
 const pageSize=48;
 let shownList,shownTracks,shownCurrent,shownHours,shownTimes,page=0,displayedPage=-1,follow=true;
 let seed=0,preview;
 function prepareDay(startedAt,hours){
  if(hours===0)return restoreRadioTracks(catalog,continuousDay(startedAt,readClock()?.zone).tracks);
  return planRadioDay(catalog,{startedAt,hours,seed,zone:readClock()?.zone,preferred:program?.tracks});
 }
 function draftView(hours){
  const startedAt=Date.now(),zone=readClock()?.zone,day=radioDayNumber(startedAt,zone);
  if(!preview||preview.hours!==hours||preview.zone!==zone||preview.day!==day||Math.abs(startedAt-preview.startedAt)>60000){
   preview={startedAt,hours,zone,day,tracks:radioReadings(catalog,prepareDay(startedAt,hours))};
  }
  return preview;
 }
 function refreshProgramme(){
  if(tab!=='program'||!station||!current()||!isOwner())return;
  const list=root.querySelector('[data-programme]');
  if(!list)return;
  const view=station.programme();
  if(!view.live){
   try{Object.assign(view,draftView(broadcast?.draftHours?.()??24));}
   catch{list.hidden=false;list.innerHTML=teamLeaf('checkFailed');shownList=null;return;}
  }
  list.hidden=!view.tracks.length;
  if(list.hidden)return;
  const changed=shownList!==list||shownTracks!==view.tracks||shownHours!==view.hours;
  const index=view.current?view.tracks.indexOf(view.current):-1;
  if(changed){
   shownList=list;shownTracks=view.tracks;shownHours=view.hours;
   shownTimes=radioOrder(view.tracks,view.startedAt,view.hours||24,readClock()?.zone);
  }
  if(changed||tabEntry){follow=true;page=0;}
  if(follow&&index>=0)page=Math.floor(index/pageSize);
  const from=page*pageSize,count=shownTimes.length;
  const redraw=changed||displayedPage!==page;
  if(redraw){
   displayedPage=page;
   const voiceCount=new Set(view.tracks.slice(0,count).map(t=>t.reciter)).size;
   list.innerHTML='<header><strong>'+(view.live?uiLeaf('quranUi.broadcastLive'):teamLeaf('quranRecitation'))+'</strong><span>'+teamLeaf('recordings',{count})+'</span></header>'+
    '<div class="radio-draw"><span>'+teamLeaf('shortHour')+'</span><strong>'+teamLeaf('voiceCount',{count:voiceCount,total:VOICES.length})+'</strong></div>'+
    '<ol class="radio-tracks" tabindex="0">'+view.tracks.slice(from,Math.min(count,from+pageSize)).map((t,i)=>
     '<li><time dir="ltr" class="radio-track-number">'+shownTimes[from+i]+'</time><div><strong><bdi>'+esc(t.title)+'</bdi></strong><small><bdi>'+esc(t.artist)+'</bdi></small></div><div class="radio-slot"><bdi dir="ltr">'+durationLabel(Math.round(t.duration))+'</bdi><small>'+teamLeaf('studioonair')+'</small></div></li>').join('')+'</ol>'+
    (count>pageSize?'<div class="radio-paging"><button data-page="-1" '+teamAttr('previousCard')+(page?'':' disabled')+'>‹</button><bdi dir="ltr">'+(page+1)+' / '+Math.ceil(count/pageSize)+'</bdi><button data-page="1" '+teamAttr('nextCard')+(from+pageSize<count?'':' disabled')+'>›</button></div>':'');
   translateUi(list);
  }
  if(!redraw&&!tabEntry&&shownCurrent===view.current)return;
  shownCurrent=view.current;
  list.querySelector('[aria-current]')?.removeAttribute('aria-current');
  const body=list.querySelector('ol'),row=body.children[index-from];
  if(row){
   row.setAttribute('aria-current','true');
   if(redraw||tabEntry){
    const previous=row.previousElementSibling;
    body.scrollTop=previous&&row.offsetTop+row.offsetHeight-previous.offsetTop<=body.clientHeight?previous.offsetTop:row.offsetTop;
   }
  }
 }
 let tabEntry=false;
 function programMarkup(){
  return '<section class="radio-running-order" data-programme hidden></section><section class="panel radio-program"><div class="radio-program-heading"><span class="eyebrow">'+teamLeaf('yourProgram')+'</span><h2>'+teamLeaf('shortHour')+'</h2><p class="muted">'+teamLeaf('programDescription')+'</p></div><fieldset '+(busy?'disabled':'')+'><legend>'+teamLeaf('chooseReciters')+' · <span data-voice-count>'+teamLeaf('voiceCount',{count:selected.size,total:VOICES.length})+'</span></legend><div class="radio-voice-tools"><input type="search" data-voice-search '+teamAttr('searchRadio',{},'aria-label')+' '+teamAttr('findReciter',{},'placeholder')+' value="'+esc(voiceQuery)+'"><div><button type="button" data-voices="all">'+teamLeaf('selectAll')+'</button><button type="button" data-voices="none">'+teamLeaf('clearSelection')+'</button></div></div><div class="radio-voices">'+VOICES.map(id=>'<label class="radio-voice" '+(voiceQuery&&!voiceName(id).toLocaleLowerCase().includes(voiceQuery)?'hidden':'')+'><input type="checkbox" name="radio-voice" value="'+id+'" '+(selected.has(id)?'checked':'')+'><img src="'+esc(reciterImageUrl(reciterInfo(id).portrait))+'" alt="" width="42" height="42" loading="lazy" decoding="async"><span>'+esc(voiceName(id))+'</span></label>').join('')+'</div></fieldset><div class="radio-build-status" '+(!busy&&!notice?'hidden':'')+'><p role="status" aria-live="polite" class="radio-progress">'+teamMarkup(progressText())+'</p><progress data-radio-progress max="'+Math.max(1,total)+'" value="'+measured+'" '+teamAttr('checked',{},'aria-label')+' '+(busy?'':'hidden')+'></progress></div><div class="radio-program-actions"><button type="button" class="button radio-build-button" data-build aria-busy="'+busy+'" '+(busy?'disabled':'')+'>'+(busy?'<span class="radio-button-spinner" aria-hidden="true"></span>'+teamLeaf('building'):program?teamLeaf('reshuffle'):teamLeaf('buildHour'))+'</button>'+(busy?'<button type="button" class="button secondary" data-cancel>'+uiLeaf('common.cancel')+'</button>':'')+'</div>'+(program?'<button type="button" class="button" data-to-air>'+teamLeaf('air')+' →</button><div class="radio-program-summary"><strong dir="ltr">'+time(program.duration)+'</strong><span>'+teamLeaf('recordings',{count:program.tracks.length})+' · '+teamLeaf(program.complete?'aboutHour':'partialProgram')+'</span></div><ol class="radio-tracks">'+program.tracks.map(trackMarkup).join('')+'</ol><p class="radio-program-hint">'+teamLeaf('auditionHint')+'</p>':'')+'</section>';
 }
 function quizMarkup(){
  if(quiz.phase==='finished')return '<div class="radio-quiz-card"><span class="eyebrow">'+teamLeaf('quizResults')+'</span><h2>'+teamLeaf('thanks')+'</h2><p class="radio-quiz-result">'+quiz.scores[0]+' : '+quiz.scores[1]+'</p><button type="button" class="button secondary" data-quiz="reset">'+teamLeaf('restart')+'</button></div>';
  const q=questions[quiz.round],shown=quiz.phase!=='ready',review=['review','scored'].includes(quiz.phase);
  const description={ready:teamMessage('quizReady'),question:teamMessage('quizQuestion'),answers:teamMessage('quizAnswers'),locked:teamMessage('quizLocked',{number:quiz.first+1}),review:teamMessage('quizReview'),scored:teamMessage('quizScored')}[quiz.phase];
  return '<div class="radio-quiz-score"><span>'+teamLeaf('participant',{number:1})+' <b>'+quiz.scores[0]+'</b></span><span>'+teamLeaf('participant',{number:2})+' <b>'+quiz.scores[1]+'</b></span></div><div class="radio-quiz-card"><span class="eyebrow">'+teamLeaf('questionProgress',{number:quiz.round+1,total:5})+'</span><h2>'+(shown?'<span lang="ru" dir="ltr" translate="no">'+esc(q.text)+'</span>':teamLeaf('readyStart'))+'</h2><p class="muted">'+teamMarkup(description)+'</p>'+
  (quiz.phase==='ready'?'<button type="button" class="button" data-quiz="show">'+teamLeaf('showQuestion')+'</button>':'')+
  (quiz.phase==='question'?'<button type="button" class="button" data-quiz="open">'+teamLeaf('openAnswers')+'</button>':'')+
  (quiz.phase==='answers'?'<div class="radio-quiz-actions"><button type="button" class="button" data-buzz="0">'+teamLeaf('participant',{number:1})+'</button><button type="button" class="button secondary" data-buzz="1">'+teamLeaf('participant',{number:2})+'</button></div>':'')+
  (quiz.phase==='locked'?'<button type="button" class="button" data-quiz="reveal">'+teamLeaf('revealAnswer')+'</button>':'')+
  (review?'<div class="radio-quiz-answer" lang="ru" dir="ltr" translate="no"><strong>'+esc(q.answer)+'</strong><small>'+esc(q.source)+'</small></div>':'')+
  (quiz.phase==='review'?'<div class="radio-quiz-actions"><button type="button" class="button" data-judge="yes">'+teamLeaf('correct')+'</button><button type="button" class="button secondary" data-judge="no">'+teamLeaf('incorrect')+'</button></div>':'')+
  (quiz.phase==='scored'?'<button type="button" class="button" data-quiz="next">'+teamLeaf(quiz.round===4?'results':'nextQuestion')+'</button>':'')+'</div>';
 }
 function draw(){
  if(!current())return;
  if(!isOwner()){accessChanged();return;}
  if(!root){
   host.innerHTML='<section class="radio-preview"><a class="radio-back" href="#home">'+teamLeaf('backHome')+'</a><header class="radio-header"><div class="radio-brand"><span class="radio-brand-mark" aria-hidden="true">'+radioBeacon()+'</span><h1>'+teamLeaf('radio')+' <span>SALAH</span></h1></div><p class="radio-subtitle">'+teamLeaf('radioSubtitle')+'</p></header><nav class="radio-tabs" role="tablist" '+teamAttr('radioSections',{},'aria-label')+'>'+TABS.map(([key,label])=>'<button type="button" role="tab" id="radio-tab-'+key+'" data-radio-tab="'+key+'" aria-controls="radio-pane-'+key+'" aria-selected="'+(tab===key)+'" aria-pressed="'+(tab===key)+'" tabindex="'+(tab===key?'0':'-1')+'">'+label+'</button>').join('')+'</nav><div class="radio-pages">'+TABS.map(([key])=>'<div id="radio-pane-'+key+'" role="tabpanel" aria-labelledby="radio-tab-'+key+'" '+(tab===key?'':'hidden')+'></div>').join('')+'</div></section>';
   root=host.querySelector('.radio-preview');root.addEventListener('click',onClick);root.addEventListener('change',onChange);root.addEventListener('keydown',onKey);root.addEventListener('input',onVoiceSearch);
  }
  // Keep the header, tabs and visited panes mounted. No reveal animation or
  // re-parsing the whole page on a tab tap; form choices and focus survive.
  for(const[key]of TABS){const active=tab===key,button=root.querySelector('[data-radio-tab="'+key+'"]'),pane=root.querySelector('#radio-pane-'+key);button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;pane.hidden=!active;if(active&&dirty.has(key)){pane.innerHTML=key==='air'?airMarkup():key==='program'?programMarkup():'<a class="rq-entry" href="#radio?quiz=live">Викторина для всех слушателей →</a><h3>Репетиция на этом устройстве</h3>'+quizMarkup();dirty.delete(key);}}
  if(tab==='program'){refreshProgramme();if(busy)updateProgress();}translateUi(host);
 }
 function updateProgress(){
  if(!current()||!root)return;const status=root.querySelector('.radio-progress'),bar=root.querySelector('[data-radio-progress]');
  if(status)setUiMessage(status,progressText());if(bar){bar.max=Math.max(1,total);bar.value=measured;}
 }
 function switchTab(next){if(!TABS.some(([key])=>key===next)||tab===next)return;hostVoice.stop();hostVoice.rehearsal(next==='quiz');station.tab(next);tab=next;tabEntry=true;draw();tabEntry=false;}
 function reflectVoices(){const count=root.querySelector('[data-voice-count]');if(count)setUiMessage(count,teamMessage('voiceCount',{count:selected.size,total:VOICES.length}));for(const input of root.querySelectorAll('[name="radio-voice"]'))input.checked=selected.has(input.value);}
 function onVoiceSearch(event){if(!event.target.matches('[data-voice-search]'))return;voiceQuery=event.target.value.trim().toLocaleLowerCase();for(const row of root.querySelectorAll('.radio-voice'))row.hidden=!!voiceQuery&&!row.textContent.toLocaleLowerCase().includes(voiceQuery);}
 function onChange(event){const input=event.target;if(!busy&&input?.matches('[name="radio-voice"]')&&VOICES.includes(input.value)){if(input.checked)selected.add(input.value);else selected.delete(input.value);reflectVoices();}}
 function onKey(event){const button=event.target.closest?.('[data-radio-tab]');if(!button||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const index=TABS.findIndex(([key])=>key===tab),next=event.key==='Home'?0:event.key==='End'?TABS.length-1:(index+(event.key==='ArrowRight'?1:-1)+TABS.length)%TABS.length;switchTab(TABS[next][0]);root.querySelector('[data-radio-tab="'+tab+'"]').focus({preventScroll:true});}
 function onClick(event){
  const button=event.target.closest?.('button');if(!button||button.disabled)return;
  if(button.hasAttribute('data-page')){follow=false;page+=Number(button.dataset.page);refreshProgramme();return;}
  if(button.hasAttribute('data-radio-tab')){switchTab(button.dataset.radioTab);return;}
  if(button.hasAttribute('data-to-air')){switchTab('air');root.querySelector('[data-track=stream]')?.focus();return;}
  if(button.hasAttribute('data-open-program')){switchTab('program');return;}
  if(button.hasAttribute('data-open-quiz')){switchTab('quiz');return;}
  if(button.hasAttribute('data-voices')){if(busy)return;selected.clear();if(button.dataset.voices==='all')for(const id of VOICES)selected.add(id);reflectVoices();return;}
  if(button.hasAttribute('data-build')){void build();return;}
  if(button.hasAttribute('data-cancel')){controller?.abort();return;}
  let action=null;
  if(button.hasAttribute('data-quiz'))action={type:button.dataset.quiz};
  if(button.hasAttribute('data-buzz'))action={type:'buzz',player:Number(button.dataset.buzz)};
  if(button.hasAttribute('data-judge'))action={type:'judge',correct:button.dataset.judge==='yes'};
  if(action){
   // The tab itself is not a start command. Recheck access on every quiz action.
   if(!current()||tab!=='quiz'||!root.querySelector('#radio-pane-quiz')?.contains(button))return;
   if(!isOwner()){accessChanged();return;}
   const next=stepRadioQuiz(quiz,action);if(next===quiz)return;
   hostVoice.stop();quiz=next;dirty.add('quiz');draw();
   if(quiz.phase==='question'||quiz.phase==='review')hostVoice.play();
   return;
  }
  if(button.hasAttribute('data-audition'))void audition(button);
 }
 async function audition(button){
  if(!isOwner()){draw();return;}const track=program?.tracks[Number(button.dataset.audition)];if(!track)return;
  hostVoice.stop();button.disabled=true;try{await play(catalog,track);}catch{if(current()){notice=teamMessage('auditionFailed');dirty.add('program');draw();}}finally{if(button.isConnected)button.disabled=false;}
 }
 async function build(){
  if(busy)return;if(!isOwner()){draw();return;}
  if(selected.size<2){notice=teamMessage('twoReciters');dirty.add('program');draw();return;}
  busy=true;measured=0;notice='';controller=new AbortController();const signal=controller.signal;
  const candidates=radioCandidateBatch(catalog,selected);
  total=candidates.length;dirty.add('program');draw();
  try{
   const tracks=await measureRadioCandidates(candidates,{signal,minimumCandidates:selected.size,targetDuration:5400,measure:(track,abort)=>measureRadioTrack(track,{probe,signal:abort,cache:durations}),onProgress:done=>{measured=done;updateProgress();}});
   if(!current()||!isOwner())return;
   const result=selectRadioProgram(tracks,{target:null});
   if(!result.tracks.length)notice=teamMessage('checkFailed');
   else if(new Set(result.tracks.map(x=>x.reciter)).size<2)notice=teamMessage('oneVoice');
   else{program=result;preview=null;seed=Math.floor(Math.random()*4294967296);station.setProgram(draftView(broadcast?.draftHours?.()||24).tracks);dirty.add('air');notice=result.complete?teamMessage('programReady'):teamMessage('programShort');}
  }catch(error){if(current())notice=error.name==='AbortError'?teamMessage('cancelled'):teamMessage('prepareFailed');}
  finally{busy=false;dirty.add('program');if(current())draw();}
 }
 draw();
 hostVoice=mountRadioHost(root,{allowed:()=>current()&&isOwner(),readState:()=>({tab,quiz})});
 const grant=()=>typeof verifiedTeamPreviewId==='function'?verifiedTeamPreviewId():null;
 const actor=grant();
 const allowed=()=>alive&&(dispose.parked?allowBackground():current()&&isOwner());
 let initial=[];
 try{initial=draftView(24).tracks;}catch{notice=teamMessage('checkFailed');}
 station=mountRadioStation(root,{readClock,initial,host:hostVoice,allowed,onProgramme:refreshProgramme,onListen:pausePersonalReading,onIdle:()=>idleRadio(dispose)});
 broadcast=connectBroadcast(station,root,catalog,true,allowed,null,(at,hours)=>{
  const day=prepareDay(at,hours);
  preview=null;
  return day;
 },()=>readClock()?.zone);
 attachPlayback(dispose,{host,root,station,broadcast,staff:true,allowBackground,
  canReturn:()=>alive&&isOwner()&&actor===grant(),
  leave:()=>{controller?.abort();hostVoice.stop();},
  enter:()=>switchTab('air')});
 translateUi(host);
 return dispose;
}
