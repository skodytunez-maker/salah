import {RECITERS,reciterIsAvailable} from './quran-reciters.js';
import {reciterImageUrl} from './approved-catalog.js';
import {esc,modal,uiLeaf,closeModal} from './ui.js';
import {getLocale,t,translateUi,subscribeLanguage} from './i18n.js';
import {OWNER_PROJECT_URL,OWNER_PUBLIC_KEY,ownerVerified,ownerPreviewAccessToken,verifyOwner,onOwnerChange,accountAuthClient} from './owner-auth.js';
import {claimPlayback,registerPlayback} from './media-playback-focus.js';
import {setForegroundAudio} from './audio-focus.js';
import {createPlayerWindowHistory} from './quran-player-navigation.js';

import {personalDataAllowed} from './audience.js';

const endpoint=OWNER_PROJECT_URL+'/functions/v1/video-stories';
const validId=value=>typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
const storyItem=item=>validId(item?.id)&&Number.isFinite(Date.parse(item.expiresAt))&&Number.isFinite(Date.parse(item.publishedAt))&&typeof item.highlighted==='boolean';
const accept='video/mp4,video/quicktime,.mp4,.mov';
const storyKey=key=>'videoStories.'+key;
const word=key=>t(storyKey(key));
const leaf=key=>uiLeaf(storyKey(key));
const seenKey='salah:video-stories-seen';
const seenHere=new Set();
function seenStories(){
 try{const stored=JSON.parse(window.localStorage.getItem(seenKey)||'[]');if(Array.isArray(stored))for(const id of stored.slice(-100))if(validId(id))seenHere.add(id);}catch{}
 return seenHere;
}
function rememberStory(id){
 const seen=seenStories();if(seen.has(id))return;
 seen.add(id);
 const recent=[...seen].slice(-100);
 for(const old of seen)if(!recent.includes(old))seen.delete(old);
 try{window.localStorage.setItem(seenKey,JSON.stringify(recent));}catch{}
 window.dispatchEvent(new window.Event('salah:video-story-seen'));
}
const activeStories=items=>items.filter(item=>Date.parse(item.expiresAt)>Date.now()).sort((a,b)=>Date.parse(a.publishedAt)-Date.parse(b.publishedAt));
const maxSeries=5,partMs=55000;

function clipType(file){
 const type=file.type?.split(';')[0].toLowerCase();
 if(['video/mp4','video/quicktime'].includes(type))return type;
 if(/\.mp4$/i.test(file.name))return 'video/mp4';
 return /\.mov$/i.test(file.name)?'video/quicktime':null;
}

function newDraftId(){
 const bytes=crypto.getRandomValues(new Uint8Array(16));
 bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
 const hex=Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('');
 return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}

function mediaAddress(value){
 const url=new URL(value,OWNER_PROJECT_URL);
 if(url.origin!==new URL(OWNER_PROJECT_URL).origin||!url.pathname.startsWith('/storage/v1/object/sign/salah-video-stories/'))throw Error('unavailable');
 return url.href;
}

function fetchStoryMedia(url,signal){
 return fetch(url,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal});
}

async function api(params={},options={}){
 const {method='GET',body,contentType,poll,owner=false,engagement=false,expectedActor=null,signal}=options;
 const timeout=AbortSignal.timeout(method==='POST'?90000:15000);
 const requestSignal=signal&&AbortSignal.any?AbortSignal.any([signal,timeout]):signal||timeout;
 const headers={apikey:OWNER_PUBLIC_KEY};
 if(owner){
  if(!ownerVerified()&&!await verifyOwner())throw Error('owner');
  headers.Authorization='Bearer '+await ownerPreviewAccessToken();
 }
 if(engagement&&!owner){
  let session;
  if(personalDataAllowed()){try{session=(await accountAuthClient().auth.getSession()).data?.session;}catch{}}
  if(method!=='GET'&&session?.user?.id!==expectedActor)throw Error('sign_in');
  if(session?.access_token)headers.Authorization='Bearer '+session.access_token;
  else if(method!=='GET')throw Error('sign_in');
 }
 if(requestSignal.aborted)throw Error('closed');
 if(poll)headers['X-Salah-Story-Poll']=encodeURIComponent(JSON.stringify(poll));
 if(contentType)headers['Content-Type']=contentType;
 const response=await fetch(endpoint+'?'+new URLSearchParams(params),{
  method,headers,body,signal:requestSignal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
 });
 if(!response.ok)throw Error((await response.json().catch(()=>null))?.error||'unavailable');
 return response.json();
}


const reactions = ['🤲', '❤️', '👍', '🔥', '✨', '👏'];

function pollFields(){
 return '<details data-story-poll-draft><summary>'+leaf('addPoll')+'</summary>'+
  '<input name="pollQuestion" maxlength="120" data-i18n-aria-label="videoStories.pollQuestion" data-i18n-placeholder="videoStories.pollQuestion">'+
  [1,2,3,4].map(number=>'<input name="pollChoice'+number+'" maxlength="60" data-i18n-aria-label="videoStories.pollChoice'+number+'" data-i18n-placeholder="videoStories.pollChoice'+number+'">').join('')+
  '</details>';
}

const storyIcon=paths=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+paths+'</svg>';
const smileIcon=storyIcon('<circle cx="12" cy="12" r="9.5"/><path d="M8.5 10h.1m6.8 0h.1M8 14a4.5 4.5 0 0 0 8 0"/>');
function engagementMarkup(){
 return '<div class="video-story-engagement" data-story-engagement hidden>'+
  '<button type="button" class="story-viewer-badge" data-story-action="viewers" aria-expanded="false" hidden>'+storyIcon('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>')+leaf('viewers')+'<b data-view-total></b></button>'+
  '<section class="video-story-responses" data-story-responses hidden></section>'+
  '<p data-story-engagement-status role="status"></p><div class="video-story-actions">'+
  '<button type="button" data-story-action="comment" aria-expanded="false">'+leaf('reply')+'</button>'+
  '<button type="button" data-story-action="like" aria-pressed="false" data-i18n-aria-label="videoStories.like">'+storyIcon('<path d="M12 21C9 18.7 2 13.8 2 8.3 2 3.1 8 1 12 5.7 16 1 22 3.1 22 8.3 22 13.8 15 18.7 12 21Z"/>')+'<span data-story-like-count></span></button>'+
  '<button type="button" data-story-action="react" aria-expanded="false" data-i18n-aria-label="videoStories.react">'+smileIcon+'</button>'+
  '<button type="button" data-story-action="poll" aria-expanded="false" data-i18n-aria-label="videoStories.poll" hidden>'+storyIcon('<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8 16v-4m4 4V7m4 9V9"/>')+'</button>'+
  '<button type="button" data-story-action="share" aria-expanded="false" data-i18n-aria-label="videoStories.share" hidden>'+storyIcon('<path d="M21 3 3 10l7 3 3 8 8-18Zm0 0L10 13"/>')+'</button>'+
  '</div></div>';
}

function watchStoryAccount(change){
 if(!personalDataAllowed())return ()=>{};
 const {data}=accountAuthClient().auth.onAuthStateChange((event,session)=>{
  if(event==='INITIAL_SESSION'||event==='SIGNED_IN'||event==='SIGNED_OUT'||event==='USER_UPDATED')change(session?.user?.email_confirmed_at&&!session.user.is_anonymous?session.user.id:null);
 });
 return ()=>data.subscription.unsubscribe();
}

// Use only the aggregate order. Do not retain listeners, profile data
// or modify the period currently selected on the rankings screen.
export async function weeklyReciter(signal,request=fetch){
 if(signal.aborted||!personalDataAllowed())return null;
 const response=await request(OWNER_PROJECT_URL+'/functions/v1/reciter-popularity?period=week',{
  headers:{apikey:OWNER_PUBLIC_KEY},credentials:'omit',referrerPolicy:'no-referrer',signal
 });
 if(!response.ok||signal.aborted)return null;
 const data=await response.json();
 if(signal.aborted||!personalDataAllowed()||data?.windowDays!==7||!Array.isArray(data.items))return null;
 for(const id of data.items.slice(0,100)){
  const reciter=RECITERS.find(item=>item.id===id&&!item.variantOf);
  if(reciter?.portrait&&reciterIsAvailable(id))return reciter;
 }
 return null;
}
export function videoStoriesMarkup(){
 return '<div class="video-stories"><div data-story-list><div class="modal-head"><h2 tabindex="-1" autofocus>'+leaf('title')+'</h2><button type="button" class="text-button" data-close>'+uiLeaf('common.close')+'</button></div>'+
  '<p class="muted" role="status" data-story-status></p><div class="video-story-feed" data-story-feed></div>'+
  '<section data-story-owner hidden><h3>'+leaf('newStory')+'</h3><p class="muted">'+leaf('limits')+'</p><div class="video-story-inputs">'+
  '<label class="button secondary video-story-file">'+leaf('record')+'<input type="file" accept="video/*" capture="user" data-story-input></label>'+
  '<label class="button secondary video-story-file">'+leaf('choose')+'<input type="file" accept="'+accept+'" data-story-input multiple></label></div>'+
  '<button class="button secondary" type="button" data-series-start hidden>'+leaf('series')+'</button>'+
  '<div data-series-live hidden><div class="video-story-progress"></div><video muted playsinline autoplay></video><button class="button" type="button" data-series-stop>'+leaf('stop')+'</button></div>'+
  '<form class="video-story-form" data-story-form hidden><video controls playsinline preload="metadata"></video>'+
  '<div data-series-preview hidden><div class="series-parts"></div><div class="series-tools">'+
  '<button type="button" data-series-earlier data-i18n-aria-label="videoStories.earlier"><span aria-hidden="true">←</span></button>'+
  '<button type="button" data-series-remove>'+leaf('removePart')+'</button>'+
  '<button type="button" data-series-later data-i18n-aria-label="videoStories.later"><span aria-hidden="true">→</span></button></div><small>'+leaf('batch')+'</small></div>'+
  '<label>'+leaf('duration')+' <select name="hours"><option value="24" data-i18n="videoStories.oneDay">'+esc(word('oneDay'))+'</option><option value="48" data-i18n="videoStories.twoDays">'+esc(word('twoDays'))+'</option></select></label>'+

  '<label><input type="checkbox" name="highlight"> '+leaf('addHighlight')+'</label>'+pollFields()+'<div class="button-row"><button class="button" type="submit" disabled>'+leaf('publish')+'</button>'+
  '<button class="text-button" type="button" data-story-discard>'+uiLeaf('common.cancel')+'</button></div></form>'+
  '<p class="muted" role="status" data-story-editor-status></p><div data-story-archive data-story-collection="archive"></div></section></div>'+
  '<section class="video-story-player" data-story-player data-i18n-aria-label="videoStories.title" hidden>'+
  '<div class="video-story-stage"><video muted playsinline webkit-playsinline preload="metadata"></video><header class="video-story-player-head">'+
  '<div class="video-story-progress" data-story-progress aria-hidden="true"></div><div class="video-story-player-brand">'+
  '<img src="./icon-192.png" alt="" width="32" height="32"><div class="video-story-byline"><strong>SALAH</strong><time data-story-date></time></div>'+
  '<button type="button" class="video-story-player-button" data-story-sound data-i18n-aria-label="notifyUi.sound" aria-pressed="false"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m11 4-5 4H3v8h3l5 4V4Z"/><path class="video-story-sound-on" d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/><path class="video-story-sound-off" d="m16 9 5 6m0-6-5 6"/></svg></button>'+
  '<select class="video-story-rate" data-story-speed data-i18n-aria-label="videoStories.speed"><option value="0.75">0.75×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option></select>'+
  '<button type="button" class="video-story-player-button" data-story-close data-i18n-aria-label="common.close">×</button></div></header>'+
  '<button type="button" class="video-story-player-button" data-story-toggle data-i18n-aria-label="player.play" disabled>'+storyIcon('<path fill="currentColor" d="M8 5L19 12 8 19Z"/>')+'</button>'+
  '<button type="button" class="video-story-player-button video-story-prev" data-story-step="-1" data-i18n-aria-label="duaUi.previous">‹</button>'+
  '<button type="button" class="video-story-player-button video-story-next" data-story-step="1" data-i18n-aria-label="duaUi.next">›</button>'+
  '<input type="range" class="story-scrub" data-story-seek min="0" max="1" value="0" step="0.05" disabled data-i18n-aria-label="videoStories.seek"><p class="video-story-player-status" role="status" data-story-play-status></p></div>'+engagementMarkup()+'</section></div>';
}

export function mountVideoStories(root,{request=api,ownerAccess=ownerVerified,confirmAccess=verifyOwner,observeAccess=onOwnerChange,resolveMedia=mediaAddress,watchActor=watchStoryAccount,loadWeek=null,openStories=null}={}){
 const life=new AbortController(),signal=life.signal,dialog=root.closest('dialog');
 const get=selector=>root.querySelector(selector),list=get('[data-story-list]'),feed=get('[data-story-feed]'),archive=get('[data-story-archive]'),
  editor=get('[data-story-owner]'),form=get('[data-story-form]'),preview=form.querySelector('video'),playback=get('[data-story-player]'),player=playback.querySelector('video'),
  status=get('[data-story-status]'),editorStatus=get('[data-story-editor-status]'),publish=form.querySelector('[type="submit"]'),discard=form.querySelector('[data-story-discard]'),
  playStatus=get('[data-story-play-status]'),progress=get('[data-story-progress]'),storyDate=get('[data-story-date]'),closeViewer=get('[data-story-close]'),
  previous=get('[data-story-step="-1"]'),next=get('[data-story-step="1"]'),sound=get('[data-story-sound]'),speed=get('[data-story-speed]');
 const inputs=[...root.querySelectorAll('[data-story-input]')];
 const startSeries=get('[data-series-start]'),live=get('[data-series-live]'),cameraView=live.querySelector('video'),stopSeries=get('[data-series-stop]');
 const draftStrip=get('[data-series-preview]'),parts=get('.series-parts'),inputRow=get('.video-story-inputs');
 const earlier=get('[data-series-earlier]'),later=get('[data-series-later]'),removePart=get('[data-series-remove]');
 const supported=!!(window.navigator?.mediaDevices?.getUserMedia&&window.MediaRecorder?.isTypeSupported?.('video/mp4'));
 let recording=null;
 startSeries.hidden=!supported;
 let items=[],owned=[],draft=null,draftUrl=null,validDraft=false,publishing=false,loaded=false,owner=false,requestId=0,playId=0,nextExpiry=Infinity;
 const stage=get('.video-story-stage'),surface=get('[data-story-toggle]');
 let viewer=null,press=null,skipTap=null;
 const viewerHistory=createPlayerWindowHistory({win:window,historyKey:'salahStoryViewer',dismiss:()=>stopViewer()});
 const alive=()=>!signal.aborted&&root.isConnected;

 const engagement=get('[data-story-engagement]'), responses=get('[data-story-responses]'), engagementStatus=get('[data-story-engagement-status]');
 const responseButtons=Object.fromEntries([...engagement.querySelectorAll('[data-story-action]')].map(button=>[button.dataset.storyAction,button]));
 const pollDraft=form.querySelector('[data-story-poll-draft]'), pollInputs=[...pollDraft.querySelectorAll('input')];
 let social=null,responsePanel=null,reply=null,socialPending=false,actor=null,actorEpoch=0;
 let resumeAfterPanel=false;
 let burst=null,burstTimer;
 function stopBurst(){
  clearTimeout(burstTimer);
  burst?.remove();burst=null;
  responseButtons.react.classList.remove('story-confirmed');
  responseButtons.like.classList.remove('story-confirmed');
 }
 function celebrateReaction(emoji,trigger,origin){
  if(document.hidden)return;
  if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||document.body.matches('.reduce-motion,.no-transitions')||!trigger.animate){
   trigger.classList.add('story-confirmed');
   burstTimer=setTimeout(stopBurst,900);return;
  }
  const bounds=playback.getBoundingClientRect();
  const w=bounds.width,h=responsePanel==='comment'?
   Math.min(bounds.height,viewport?.height||bounds.height):bounds.height;
  if(!w||!h)return;
  const start=origin||trigger.getBoundingClientRect();
  const x=start.left+start.width/2-bounds.left,y=start.top+start.height/2-bounds.top;
  const layer=burst=document.createElement('div');
  if(responsePanel==='comment')layer.style.zIndex='1';
  layer.className='story-reaction-burst';layer.setAttribute('aria-hidden','true');
  layer.style.setProperty('--reaction-glow',({'❤️':'#ff557c','👍':'#ffd260','🤲':'#ffe6b4','✨':'#fff3a0','👏':'#ffc45c'})[emoji]||'#fc8224');
  playback.append(layer);
  const pos=(u,v,k,r)=>'translate3d('+u+'px,'+v+'px,0) translate(-50%,-50%) scale('+k+') rotate('+r+'deg)';
  let end=0;
  for(let i=0;i<36;i++){
   const hero=i===0,spark=i%2===1;
   const node=document.createElement('span');
   node.textContent=spark?'✦':emoji;layer.append(node);
   const spread=(i*.618034+.07)%1;
   const u=hero?w*.5:w*(.03+.94*spread);
   const v=hero?h*.39:h*(.04+((i*7)%17)/24);
   const tilt=hero?0:(spread-.5)*(emoji==='🤲'?24:68);
   const k=hero?2.45:spark? .16+spread*.32:.5+(i%5)*.24;
   const curve=(u-x)*.16;
   const frames=[
    {transform:pos(x,y,.08,0),opacity:0},
    {transform:pos(x+(u-x)*.3,y+(v-y)*.35,k*.72,tilt*.3),opacity:1,offset:.14},
    {transform:pos(u,v,k,tilt),opacity:1,offset:.56}
   ];
   if(!spark){
    if(emoji==='❤️')frames.push({transform:pos(u,v-8,k*.86,tilt),offset:.66},{transform:pos(u,v-15,k*1.1,tilt),offset:.76});
    if(emoji==='👍')frames.push({transform:pos(u,v+12,k*.94,tilt-8),offset:.68},{transform:pos(u,v-10,k,tilt),offset:.78});
    if(emoji==='👏')frames.push(
     {transform:pos(u-5,v-2,k*.83,tilt-12),offset:.61},
     {transform:pos(u+4,v-8,k*1.08,tilt+7),offset:.67},
     {transform:pos(u-4,v-6,k*.86,tilt-10),offset:.73},
     {transform:pos(u+4,v-12,k*1.05,tilt+6),offset:.79});
    if(emoji==='✨')frames.push({transform:pos(u,v,k*.65,tilt+20),opacity:.58,offset:.68},{transform:pos(u,v,k*1.08,tilt+42),opacity:1,offset:.8});
   }
   const drift=emoji==='🤲'?-h*.12:emoji==='❤️'?-h*.08:hero?-40:55;
   frames.push({transform:pos(u+curve,v+drift,k*.4,emoji==='✨'?tilt+65:tilt*1.35),opacity:0});
   const duration=hero?1800:1250+i%7*92,delay=hero?0:i%5*60;
   end=Math.max(end,duration+delay);
   node.animate(frames,{duration,delay,easing:'cubic-bezier(.16,.54,.42,1)',fill:'both'});
  }
  burstTimer=setTimeout(stopBurst,end+60);
 }
 let shareJob=null, peopleJob=null;
 function clearShare(){
  shareJob?.controller.abort();
  if(shareJob?.url)URL.revokeObjectURL(shareJob.url);
  shareJob=null;
 }
 function canExport(){
  const item=viewer?.queue[viewer.index];
  return item&&viewer.collection!=='archive'&&(item.highlighted||Date.parse(item.expiresAt)>Date.now());
 }
 function renderShare(){
  const job=shareJob;
  const panel=responses.querySelector('[data-share-body]');
  if(!job||!panel)return;
  if(!job.file){
   panel.textContent=word(job.failed?'sendFailed':'loading');
   if(job.failed)panel.insertAdjacentHTML('beforeend','<button type="button" data-share-retry>'+leaf('retryShare')+'</button>');
   return;
  }
  panel.innerHTML='<small>'+leaf('shareHint')+'</small>'+
   (job.native?'<button type="button" data-share-send>'+leaf('share')+'</button>':'')+
   '<a data-save-clip>'+leaf('saveVideo')+'</a>';
  const link=panel.querySelector('[data-save-clip]');
  link.href=job.url;link.download=job.file.name;
 }
 async function prepareShare(){
  if(!canExport())return;
  clearShare();
  const job=shareJob={controller:new AbortController()};
  const id=viewer.queue[viewer.index].id;
  const current=()=>alive()&&job===shareJob&&responsePanel==='share'&&canExport();
  renderShare();
  const timer=setTimeout(()=>job.controller.abort(),60000);
  try{
   // Use a fresh public grant. A private archive URL must never leave the viewer.
   const {url}=await request({id},{signal:job.controller.signal});
   if(!current())return;
   const response=await fetchStoryMedia(resolveMedia(url),job.controller.signal);
   const mime=response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
   const limit=24*1024*1024;
   if(!response.ok||!['video/mp4','video/quicktime'].includes(mime)||Number(response.headers.get('content-length'))>limit)throw Error('format');
   const blob=await response.blob();
   if(blob.size<16||blob.size>limit)throw Error('size');
   const box=await blob.slice(4,8).text();
   if(box!=='ftyp'&&!(mime==='video/quicktime'&&box==='wide'))throw Error('format');
   if(!current())return;
   job.file=new window.File([blob],'SALAH-'+id.slice(0,8)+(mime==='video/mp4'?'.mp4':'.mov'),{type:mime});
   job.url=URL.createObjectURL(job.file);
   const nav=window.navigator;
   try{job.native=!!(nav.share&&nav.canShare?.({files:[job.file]}));}catch{job.native=false;}
  }catch{job.failed=true;job.file=null;}
  finally{
   clearTimeout(timer);
   if(alive()&&job===shareJob){
    if(canExport())renderShare();
    else showResponsePanel(null);
   }
  }
 }
 async function shareFile(){
  const job=shareJob;
  if(!job?.native||job.pending||!canExport())return;
  const current=()=>alive()&&job===shareJob&&responsePanel==='share';
  if(!current())return;
  // Keep the clip paused while the native sheet owns the screen.
  job.pending=true;
  syncResponseVisibility();
  try{
   // Keep the share call within the tap for iOS user activation.
   await window.navigator.share({files:[job.file]});
   if(current())showResponsePanel(null);
  }catch(error){
   if(!current())return;
   if(!canExport()){showResponsePanel(null);return;}
   if(error?.name!=='AbortError'){
    job.native=false;renderShare();engagementStatus.textContent=word('saveVideo');
   }
   job.pending=false;
   syncResponseVisibility();
   responses.querySelector('[data-share-send],[data-save-clip]')?.focus({preventScroll:true});
  }
 }
 function syncResponseVisibility(){
  const sharing=responsePanel==='share';
  responses.hidden=!responsePanel||Boolean(sharing&&shareJob?.pending);
  responseButtons.share.setAttribute('aria-expanded',String(sharing&&!responses.hidden));
 }
 const viewTotal=get('[data-view-total]');
 let selectedClip=0,viewStart=null,choice=null,viewReceipt={},viewEligible=false;
 const reported=new Set();
 const canIdentify=()=>actor&&!owner&&!ownerAccess()&&viewer&&viewer.collection!=='archive'&&personalDataAllowed()&&
  window.navigator?.doNotTrack!=='1'&&window.doNotTrack!=='1'&&!window.navigator?.globalPrivacyControl;
 const choiceKey=()=>'salah:story-name:'+actor;
 function readChoice(){
  try{
   const stored=window.localStorage.getItem(choiceKey());
   return stored===null||stored==='yes'?'yes':'no';
  }catch{return 'no';}
 }
 function choiceMarkup(){
  return '<span>'+leaf('nameSetting')+'</span><div>'+['yes','no'].map(value=>
   '<button type="button" data-name-choice="'+value+'" aria-pressed="'+(choice===value)+'">'+leaf(value==='yes'?'showName':'hideName')+'</button>'
  ).join('')+'</div>';
 }
 function syncCount(){
  const item=viewer&&owned.find(row=>row.id===viewer.queue[viewer.index].id);
  viewTotal.textContent=owner&&ownerAccess()&&Number.isSafeInteger(item?.viewers)?
   new Intl.NumberFormat(getLocale()).format(item.viewers):'';
 }
 function syncAudience(){
  const allowed=owner&&ownerAccess();
  responseButtons.viewers.hidden=!allowed||!!responsePanel;
  responseButtons.viewers.setAttribute('aria-expanded',String(responsePanel==='viewers'));
  if(!allowed||!viewTotal.textContent)syncCount();
  syncViewEligibility();
 }
 function syncViewEligibility(){
  viewEligible=!!canIdentify()&&choice==='yes';
 }
 function reportView(reconnected=false){
  if(!alive()||!viewEligible||!canIdentify()||choice!=='yes'||readChoice()!=='yes'||!viewStart||viewStart.actor!==actor||
     viewStart.step!==playId||!viewStart.played||viewStart.sent||document.hidden)return;
  const params=engagementParams(),key=actor+'/'+params.id,receipt=viewReceipt;
  if(reported.has(key)||receipt.done){viewStart.sent=true;return;}
  if(receipt.pending||window.navigator?.onLine===false||(!reconnected&&receipt.retryAt>Date.now()))return;
  receipt.pending=true;
  const retry=!!receipt.retryAt;
  // Retry only while the same viewer is still watching this clip. Never queue identity on disk.
  function failed(error){
   receipt.pending=false;
   if(retry||['sign_in','owner_required','invalid_change','invalid_request','closed'].includes(error?.message)){
    receipt.done=true;return;
   }
   receipt.retryAt=Date.now()+2000;
  }
  void request(params,{method:'POST',body:JSON.stringify({action:'view'}),contentType:'application/json',
   engagement:true,expectedActor:actor,signal}).then(result=>{
    if(result?.ok!==true){failed();return;}
    receipt.pending=false;receipt.done=true;
    reported.add(key);
    if(receipt===viewReceipt&&viewStart)viewStart.sent=true;
   },failed);
 }
 window.addEventListener('online',()=>{
  if(viewReceipt.pending||viewReceipt.done||!viewer||player.paused||player.seeking||
     responsePanel||needsRetry||sourceRequest||!viewStart?.played||document.hidden)return;
  reportView(true);
 },{signal});
 function viewerPanel(){
  const queue=viewer.queue;
  return '<h3>'+leaf('whoViewed')+' <b data-viewer-count></b></h3>'+
   (queue.length>1?'<div class="story-clip-tabs">'+queue.map((item,i)=>
    '<button type="button" data-view-clip="'+i+'" aria-pressed="'+(selectedClip===i)+'"><bdi>'+(i+1)+'</bdi>'+esc(date(item))+'</button>'
   ).join('')+'</div>':'')+'<small>'+leaf('namedOnly')+'</small><div data-reactors aria-live="polite"></div>';
 }
 async function loadPeople(page=0){
  const viewers=responsePanel==='viewers';
  if(!Number.isSafeInteger(page)||page<0||page>999999)return;
  if(!owner||!ownerAccess()||(!viewers&&responsePanel!=='react')||!viewer)return;
  const slot=responses.querySelector('[data-reactors]');
  if(!slot)return;
  const job=peopleJob={};
  const id=viewer.queue[viewers?selectedClip:viewer.index].id;
  const current=()=>alive()&&owner&&ownerAccess()&&peopleJob===job&&slot.isConnected;
  slot.textContent=word('loading');
  try{
   const data=await request({archive:'1',id,[viewers?'viewerPage':'reactorPage']:String(page)},{owner:true,signal});
   if(!current())return;
   const rows=viewers?data.viewers:data.reactors;
   if(!Array.isArray(rows))throw Error('unavailable');
   if(viewers){
    if(!Number.isSafeInteger(data.total)||data.total<0)throw Error('unavailable');
    const count=new Intl.NumberFormat(getLocale()).format(data.total);
    responses.querySelector('[data-viewer-count]').textContent=count;
    owned=owned.map(item=>item.id===id?{...item,viewers:data.total}:item);
    if(selectedClip===viewer.index)viewTotal.textContent=count;
   }
   slot.innerHTML=(rows.length?'<ul>'+rows.map(row=>
    '<li>'+(viewers?'<i aria-hidden="true">'+esc([...(row.nickname||'•')][0])+'</i>':'')+
    '<bdi>'+esc(row.nickname||word('noName'))+'</bdi><span>'+
    (row.liked?'<span class="story-liked" aria-label="'+esc(word('like'))+'">♥</span>':'')+
    (reactions.includes(row.reaction)?row.reaction:'')+'</span></li>'
   ).join('')+'</ul>':leaf(viewers?'noViews':'noReactions'))+
    (page?'<button type="button" data-people-page="'+(page-1)+'">'+uiLeaf('duaUi.previous')+'</button>':'')+
    (data.more?'<button type="button" data-people-page="'+(page+1)+'">'+uiLeaf('duaUi.next')+'</button>':'');
   translateUi(slot);responses.scrollTop=0;
  }catch{
   if(!current())return;
   slot.innerHTML='<span>'+leaf('loadFailed')+'</span> <button type="button" data-people-page="'+page+'">'+leaf('retryShare')+'</button>';
   translateUi(slot);
  }
 }
 const engagementParams=()=>({
  engagement:'1',id:viewer.queue[viewer.index].id,...(viewer.collection==='archive'?{archive:'1'}:{})
 });
 // Keep the reply sheet above the software keyboard without resizing the video.
 const viewport=window.visualViewport;
 const footerActions=engagement.querySelector('.video-story-actions');
 let dragSheet=null;
 function syncReplyViewport(){
  const open=responsePanel==='comment'&&viewer&&viewer.collection!=='archive';
  engagement.classList.toggle('story-reply-open',!!open);
  footerActions.hidden=!!open;
  playback.classList.toggle('story-writing',!!open);
  if(!open)dragSheet=null;
  if(!open||!viewport){
   engagement.style.removeProperty('--story-covered');
   engagement.style.removeProperty('--story-visible');
   return;
  }
  const bottom=playback.getBoundingClientRect().bottom;
  const covered=Math.max(0,Math.round(bottom-viewport.height-(viewport.offsetTop||0)));
  engagement.style.setProperty('--story-covered',covered+'px');
  engagement.style.setProperty('--story-visible',Math.floor(viewport.height)+'px');
  if(footerActions.hidden)responses.scrollTop=responses.scrollHeight;
 }
 for(const type of ['resize','scroll'])viewport?.addEventListener?.(type,()=>{
  if(responsePanel==='comment')syncReplyViewport();
 },{signal});
 // Only the grip initiates dismissal. Scrolling text or the reply history stays local.
 responses.addEventListener('pointerdown',event=>{
  const grip=event.target.closest('[data-story-grip]');
  if(!grip||responsePanel!=='comment'||event.isPrimary===false||event.button!==0)return;
  dragSheet={id:event.pointerId,y:event.clientY,x:event.clientX};
  grip.setPointerCapture?.(event.pointerId);
 },{signal});
 responses.addEventListener('pointercancel',()=>{dragSheet=null;},{signal});
 responses.addEventListener('pointerup',event=>{
  if(!dragSheet||event.pointerId!==dragSheet.id)return;
  const dy=event.clientY-dragSheet.y,dx=Math.abs(event.clientX-dragSheet.x);
  dragSheet=null;
  if(responsePanel==='comment'&&dy>=44&&dy>dx*1.4)showResponsePanel(null);
 },{signal});
 const replyEmoji=['😊','😂','😍','🥰','😮','🥹','😢','🤍','💚','🫶','💯','👋','🌹','🌙','🕋','🕌','📖','☀️'];
 function quickReactions(){
  return '<div class="story-quick" role="group" data-i18n-aria-label="videoStories.react">'+reactions.map(value=>
   '<button type="button" data-story-reaction="'+value+'" aria-pressed="'+(social.reaction===value)+'"><span class="story-mini-emoji">'+value+'</span></button>'
  ).join('')+'<button type="button" class="story-expand-emoji" data-story-expand aria-expanded="false" data-i18n-aria-label="videoStories.insertEmoji">'+storyIcon('<path d="m6 9 6 6 6-6"/>')+'</button></div>'+
   '<div class="story-extra-emoji" data-story-emoji-grid hidden><small>'+leaf('insertEmoji')+'</small>'+
   replyEmoji.map(value=>'<button type="button" data-story-insert="'+value+'"><span class="story-mini-emoji">'+value+'</span></button>').join('')+'</div>';
 }
 function clearEngagement(){
  stopBurst();
  clearShare();peopleJob=null;viewTotal.textContent='';viewStart=null;viewReceipt={};viewEligible=false;
  social=null;responsePanel=null;reply=null;socialPending=false;resumeAfterPanel=false;
  syncReplyViewport();
  responses.replaceChildren();responses.hidden=true;engagement.hidden=true;engagementStatus.textContent='';
 }
 function renderEngagement(){
  if(!social||!viewer)return;
  const isArchive=viewer.collection==='archive';
  engagement.hidden=false;syncAudience();
  responseButtons.share.hidden=!canExport();
  syncResponseVisibility();
  responseButtons.like.hidden=isArchive||!!social.offline;
  responseButtons.react.hidden=responseButtons.comment.hidden=!!social.offline;
  responseButtons.poll.hidden=!social.poll;
  responseButtons.comment.setAttribute('aria-expanded',String(responsePanel==='comment'));
  responseButtons.react.setAttribute('aria-expanded',String(responsePanel==='react'));
  responseButtons.poll.setAttribute('aria-expanded',String(responsePanel==='poll'));
  responseButtons.like.setAttribute('aria-pressed',String(social.liked));
  responseButtons.comment.innerHTML=leaf(isArchive?'comment':'reply');
  get('[data-story-like-count]').textContent=social.likes||'';
  if(social.reaction)responseButtons.react.textContent=social.reaction;
  else responseButtons.react.innerHTML=smileIcon;
  syncReplyViewport();
  if(!responsePanel){responses.replaceChildren();return;}
  const close='<button type="button" class="video-story-responses-close" data-story-response-close data-i18n-aria-label="common.close">×</button>';
  if(responsePanel==='viewers'&&owner&&ownerAccess()){
   responses.innerHTML=close+viewerPanel();
   responses.querySelector('[data-view-clip][aria-pressed=true]')?.scrollIntoView?.({block:'nearest',inline:'center'});
   void loadPeople();
  }else if(responsePanel==='share'){
   responses.innerHTML=close+'<h3>'+leaf('share')+'</h3><div class="story-share-body" data-share-body role="status"></div>';
   renderShare();
  }else if(responsePanel==='react'){
   responses.innerHTML=close+'<h3>'+leaf('react')+'</h3><div class="video-story-reactions">'+reactions.map(reaction=>
    '<button type="button" data-story-reaction="'+reaction+'" aria-pressed="'+String(social.reaction===reaction)+'"'+(isArchive?' disabled':'')+'>'+
     reaction+(social.reactionCounts?.[reaction]?'<small>'+esc(String(social.reactionCounts[reaction]))+'</small>':'')+'</button>'
   ).join('')+'</div>'+(owner&&ownerAccess()?
    '<button type="button" data-people-page="0">'+leaf('whoReacted')+'</button><div data-reactors aria-live="polite"></div>':
    '<small>'+leaf('visibleOwner')+'</small>'+(canIdentify()?'<div class="story-view-choice">'+choiceMarkup()+'</div>':''));
  }else if(responsePanel==='poll'&&social.poll){
   const counts=social.poll.choices.map((_,i)=>Math.max(0,Number(social.counts?.[i])||0));
   const total=counts.reduce((sum,n)=>sum+n,0);
   const percent=new Intl.NumberFormat(getLocale(),{style:'percent'});
   responses.innerHTML=close+'<h3><bdi>'+esc(social.poll.question)+'</bdi></h3><div class="video-story-poll-options">'+
    social.poll.choices.map((choice,index)=>{
     const ratio=total?counts[index]/total:0;
     const result=total?'<progress max="1" value="'+ratio+'" aria-hidden="true"></progress><small>'+esc(String(counts[index]))+' · '+esc(percent.format(ratio))+'</small>':'';
     return '<button type="button" data-story-vote="'+index+'" aria-pressed="'+String(social.vote===index)+'"'+
      (social.vote!==null||isArchive?' disabled':'')+'><span dir="auto">'+esc(choice)+'</span>'+result+'</button>';
    }).join('')+'</div>';
  }else if(responsePanel==='comment'){
   const grip='<div class="story-reply-grip" data-story-grip aria-hidden="true"></div>';
   const send=storyIcon('<path d="M12 19V5m-6 6 6-6 6 6"/>');
   responses.innerHTML=(isArchive?'':grip)+close+'<h3>'+leaf(isArchive?'comment':'quickReactions')+'</h3>'+
    (social.comments.length?'<ul class="video-story-comments">'+social.comments.map(comment=>'<li dir="auto">'+esc(comment.body)+'</li>').join('')+'</ul>':'')+
    (isArchive?'':quickReactions()+'<form data-story-comment-form><textarea dir="auto" data-story-comment-text maxlength="500" rows="1" required data-i18n-aria-label="videoStories.privateComment" data-i18n-placeholder="videoStories.privateComment">'+esc(reply.text)+'</textarea><button type="submit" data-i18n-aria-label="videoStories.sendComment">'+send+'</button></form>');
   if(!isArchive)fitReply(responses.querySelector('[data-story-comment-text]'));
  }
  translateUi(responses);
 }
 async function loadEngagement(){
  if(!viewer)return;
  syncViewEligibility();
  const step=playId,account=actorEpoch,params=engagementParams();
  reply=viewer.replies.get(params.id)||{text:'',attempt:null};
  viewer.replies.set(params.id,reply);
  try{
   const nextState=await request(params,{owner:params.archive==='1',engagement:true,signal});
   if(!alive()||step!==playId||account!==actorEpoch)return;
   if(!nextState||!Number.isInteger(nextState.likes)||!Array.isArray(nextState.comments))throw Error('unavailable');
   social=nextState;renderEngagement();
  }catch{if(alive()&&step===playId&&account===actorEpoch){
   if(canExport()){social={offline:true,liked:false};renderEngagement();}
   else engagement.hidden=true;
  }}
 }
 function showResponsePanel(panel){
  if(panel!=='share')clearShare();
  peopleJob=null;
  if(panel==='viewers'){
   if(!owner||!ownerAccess()||!viewer)return;
   selectedClip=viewer.index;
  }
  const focusBack=responsePanel&&responseButtons[responsePanel];
  if(panel&&responsePanel===null){
   resumeAfterPanel=!player.paused||!!press?.resume;
   cancelHold();player.pause();
  }
  responsePanel=panel;syncPause();engagementStatus.textContent='';renderEngagement();
  if(panel==='share')void prepareShare();
  if(panel)(responses.querySelector('[data-story-comment-text]')||responses.querySelector('[data-story-response-close]'))?.focus({preventScroll:true});
  else{
   focusBack?.focus();
   if(resumeAfterPanel&&!document.hidden)void startVideo();
   resumeAfterPanel=false;
  }
 }
 async function saveResponse(change,origin=null){
  if(!viewer||!social||socialPending)return;
  const step=playId,account=actorEpoch,params=engagementParams();
  const submitted=reply;
  const quick=change.action==='react'&&responsePanel==='comment'&&responses.querySelector('.story-quick');
  if(quick){
   quick.setAttribute('aria-busy','true');
   responses.querySelector('[type="submit"]').disabled=true;
  }
  const current=()=>alive()&&step===playId&&account===actorEpoch;
  socialPending=true;engagementStatus.textContent='';
  try{
   const nextState=await request(params,{method:'POST',body:JSON.stringify(change),contentType:'application/json',engagement:true,expectedActor:actor,signal});
   if(!nextState||!Array.isArray(nextState.comments))throw Error('unavailable');
   // The viewer may already be on another clip when a reply is acknowledged.
   if(change.action==='comment'&&submitted.attempt===change){
    if(submitted.text.trim()===change.text)submitted.text='';
    submitted.attempt=null;
   }
   if(!current())return;
   social=nextState;
   // A reaction acknowledgement must not rebuild a focused textarea or move its caret.
   if(change.action==='comment'&&responsePanel==='comment'&&responses.querySelector('[data-story-comment-form]')){
    const input=responses.querySelector('[data-story-comment-text]');
    if(!submitted.text){input.value='';fitReply(input);}
    let history=responses.querySelector('.video-story-comments');
    if(!history){
     history=document.createElement('ul');history.className='video-story-comments';
     responses.querySelector('.story-quick').before(history);
    }
    history.replaceChildren(...social.comments.map(comment=>{
     const row=document.createElement('li');row.dir='auto';row.textContent=comment.body;return row;
    }));
    history.scrollTop=history.scrollHeight;
    engagementStatus.textContent=word('commentSent');
    return;
   }
   if(change.action==='react'&&responsePanel==='comment'&&responses.querySelector('.story-quick')){
    for(const button of responses.querySelectorAll('[data-story-reaction]')){
     button.setAttribute('aria-pressed',String(button.dataset.storyReaction===social.reaction));
    }
    if(social.reaction)responseButtons.react.textContent=social.reaction;
    else responseButtons.react.innerHTML=smileIcon;
    stopBurst();
    if(quick?.isConnected&&reactions.includes(change.value)&&social.reaction===change.value){
     celebrateReaction(change.value,responseButtons.react,origin);
    }
    return;
   }
   const focused=document.activeElement;
   const control=focused?.dataset?.storyReaction!==undefined?'react':focused?.dataset?.storyVote!==undefined?'poll':null;
   renderEngagement();
   if(control)responses.querySelector('[data-story-response-close]')?.focus();
   if(change.action==='react'){
    stopBurst();
    if(!quick&&reactions.includes(change.value)&&nextState.reaction===change.value&&responsePanel==='react'){
     showResponsePanel(null);celebrateReaction(change.value,responseButtons.react,origin);
    }
   }else if(change.action==='like'){
    stopBurst();
    if(change.value&&nextState.liked&&!responsePanel)celebrateReaction('❤️',responseButtons.like,origin);
   }
   if(change.action==='comment')engagementStatus.textContent=word('commentSent');
  }catch(error){
   if(!current())return;
   engagementStatus.textContent=word(error.message==='sign_in'?'signIn':error.message==='comment_limit'?'commentLimit':'sendFailed');
  }finally{
   if(current()){
    socialPending=false;
    if(quick?.isConnected){
     quick.removeAttribute('aria-busy');
     responses.querySelector('[type="submit"]').disabled=false;
    }
   }
  }
 }
 engagement.addEventListener('pointerdown',event=>{
  if(event.target.closest('.story-quick button,[data-story-insert],[data-story-comment-form] button')&&document.activeElement?.matches('[data-story-comment-text]'))event.preventDefault();
 },{signal});
 engagement.addEventListener('click',event=>{
  if(event.target.closest('[data-save-clip]')&&!canExport()){event.preventDefault();showResponsePanel(null);return;}
  const button=event.target.closest('button');if(!button||button.disabled||!social)return;
  if(responsePanel==='comment'&&button.hasAttribute('data-story-expand')){
   const grid=responses.querySelector('[data-story-emoji-grid]');
   grid.hidden=!grid.hidden;
   button.setAttribute('aria-expanded',String(!grid.hidden));
   responses.scrollTop=responses.scrollHeight;return;
  }
  if(responsePanel==='comment'&&button.hasAttribute('data-story-insert')){
   const input=responses.querySelector('[data-story-comment-text]'),value=button.dataset.storyInsert;
   if(!input||!replyEmoji.includes(value))return;
   const start=input.selectionStart,end=input.selectionEnd;
   if(input.value.length-(end-start)+value.length>input.maxLength)return;
   input.setRangeText(value,start,end,'end');
   reply.text=input.value;
   input.focus({preventScroll:true});
   input.setSelectionRange(start+value.length,start+value.length);
   fitReply(input);return;
  }
  if(button.hasAttribute('data-share-send')){void shareFile();return;}
  if(button.hasAttribute('data-share-retry')){void prepareShare();return;}
  if(button.hasAttribute('data-name-choice')&&canIdentify()){
   const value=button.dataset.nameChoice;
   if(value!=='yes'&&value!=='no')return;
   choice=value;
   try{window.localStorage.setItem(choiceKey(),value);}catch{choice='no';}
   renderEngagement();reportView();return;
  }
  if(button.hasAttribute('data-view-clip')&&responsePanel==='viewers'&&owner&&ownerAccess()){
   const index=Number(button.dataset.viewClip);
   if(Number.isInteger(index)&&viewer?.queue[index]){
    selectedClip=index;renderEngagement();
    responses.querySelector('[data-view-clip][aria-pressed=true]')?.focus({preventScroll:true});
   }
   return;
  }
  if(button.hasAttribute('data-people-page')){void loadPeople(Number(button.dataset.peoplePage));return;}
  const {storyAction,storyReaction,storyVote,storyResponseClose}=button.dataset;
  if(storyResponseClose!==undefined){showResponsePanel(null);return;}
  if(storyAction==='like'){void saveResponse({action:'like',value:!social.liked},button.getBoundingClientRect());return;}
  if(storyAction){showResponsePanel(responsePanel===storyAction?null:storyAction);return;}
  if(storyReaction){void saveResponse({action:'react',value:social.reaction===storyReaction?null:storyReaction},button.getBoundingClientRect());return;}
  if(storyVote!==undefined)void saveResponse({action:'vote',value:Number(storyVote)});
 },{signal});
 function fitReply(input){
  input.style.height='auto';
  input.style.height=Math.min(92,Math.max(44,input.scrollHeight+2))+'px';
  responses.scrollTop=responses.scrollHeight;
 }
 engagement.addEventListener('input',event=>{
  if(event.target.matches('[data-story-comment-text]')){reply.text=event.target.value;fitReply(event.target);}
 },{signal});
 engagement.addEventListener('submit',event=>{
  event.preventDefault();
  const text=reply?.text.trim();if(!text||socialPending)return;
  if(reply.attempt?.text!==text)reply.attempt={action:'comment',text,id:newDraftId()};
  void saveResponse(reply.attempt);
 },{signal});
 const stopActor=watchActor(nextActor=>{
  if(nextActor===actor)return;
  const firstLogin=!actor&&nextActor;
  actor=nextActor;choice=actor?readChoice():null;
  if(!viewer)return;
  actorEpoch++;viewer.replies.clear();clearEngagement();
  if(firstLogin&&!player.paused&&player.hasAttribute('src')&&!document.hidden&&canIdentify()){
   viewStart={actor,step:playId,time:player.currentTime};
  }
  void loadEngagement();
 });

 const mediaOwner={},videos=[player,preview],pauseVideos=()=>{
  cancelHold();resumeAfterPanel=false;videos.forEach(video=>video.pause());
 };
 const unregisterPlayback=registerPlayback(mediaOwner,pauseVideos);
 const audible=video=>!video.paused&&!video.ended&&!video.muted&&video.volume>0;
 const updateAudio=()=>setForegroundAudio(mediaOwner,videos.some(audible));
 for(const video of videos){
  const updatePlaying=()=>{if(audible(video))claimPlayback(mediaOwner);updateAudio();};
  video.addEventListener('play',()=>{for(const other of videos)if(other!==video)other.pause();updatePlaying();},{signal});
  video.addEventListener('volumechange',updatePlaying,{signal});
  for(const name of ['pause','ended','error'])video.addEventListener(name,updateAudio,{signal});
 }
 const date=item=>new Intl.DateTimeFormat(getLocale(),{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(item.publishedAt));
 const storyButton=item=>'<button type="button" class="video-story-circle" data-story-play="'+esc(item.id)+'"><span aria-hidden="true">▷</span><small>'+esc(date(item))+'</small></button>';

 function render(){
  if(!alive())return;
  const active=activeStories(items),highlights=items.filter(item=>item.highlighted);
  nextExpiry=Math.min(Infinity,...active.map(item=>Date.parse(item.expiresAt)));
  const seen=seenStories(),start=active.find(item=>!seen.has(item.id))||active[0];
  feed.innerHTML=(start?'<div data-story-collection="active"><button class="story-series" type="button" data-story-play="'+esc(start.id)+'"><span class="video-story-progress" aria-hidden="true">'+active.map(item=>'<progress max="1" value="'+Number(seen.has(item.id))+'"></progress>').join('')+'</span><span>▷ &nbsp; SALAH · '+active.length+'</span><small>'+esc(date(start))+'</small></button></div>':'')+
   (highlights.length?'<h3>'+leaf('highlights')+'</h3><div class="video-story-row" data-story-collection="highlights">'+highlights.map(storyButton).join('')+'</div>':'');
  if(loaded&&!active.length&&!highlights.length&&!get('.story-week')&&status.dataset.loadError!=='1')status.textContent=word('empty');
  else if(loaded&&status.dataset.loadError!=='1')status.textContent='';
  archive.innerHTML=owner&&owned.length?'<h3>'+leaf('archive')+'</h3>'+owned.map(item=>'<div class="video-story-archive-row">'+
   '<button type="button" class="text-button" data-story-play="'+esc(item.id)+'" data-archive="1">'+esc(date(item))+'</button><button type="button" class="text-button" data-story-highlight="'+esc(item.id)+'" aria-pressed="'+item.highlighted+'">'+leaf(item.highlighted?'unpin':'addHighlight')+'</button><button type="button" class="text-button" data-story-remove="'+esc(item.id)+'">'+leaf('remove')+'</button></div>').join(''):'';
  translateUi(root);
 }

 async function refresh(){
  const token=++requestId;
  try{
   const result=await request({},{signal});
   if(!alive()||token!==requestId)return;
   if(!Array.isArray(result.items))throw Error('unavailable');
   items=result.items.filter(storyItem);loaded=true;delete status.dataset.loadError;render();
  }catch{if(alive()&&token===requestId){status.dataset.loadError='1';status.textContent=word('loadFailed');}}
  if(!alive()||token!==requestId||!owner)return;
  try{
   const result=await request({archive:'1'},{owner:true,signal});
   if(alive()&&token===requestId&&owner&&Array.isArray(result.items)){owned=result.items.filter(storyItem);syncCount();render();}
  }catch{if(alive()&&owner&&token===requestId)editorStatus.textContent=word('loadFailed');}
 }

 function syncOwner(){
  const allowed=ownerAccess();if(!alive()||allowed===owner)return;
  owner=allowed;editor.hidden=!owner;
  if(viewer)syncViewEligibility();
  if(viewer&&social){
   if(!allowed&&responsePanel==='viewers')showResponsePanel(null);
   else if(responsePanel==='react'){peopleJob=null;renderEngagement();}
   syncAudience();
  }
  if(!owner){cancelRecording();if(viewer?.collection==='archive')closePlayback();owned=[];resetDraft();render();}
  void refresh();
 }

 function cancelRecording(){
  const session=recording;if(!session)return;
  recording=null;clearInterval(session.timer);clearTimeout(session.stopTimeout);
  if(session.interrupt)for(const track of session.stream.getTracks())track.removeEventListener?.('ended',session.interrupt);
  if(session.recorder?.state==='recording')try{session.recorder.stop();}catch{}
  for(const track of session.stream?.getTracks()||[])track.stop();
  cameraView.srcObject=null;live.hidden=true;inputRow.hidden=false;startSeries.hidden=!supported;
 }
 function finishRecording(session,error=''){
  if(recording!==session)return;
  cancelRecording();
  if(!alive()||!owner||!ownerAccess())return;
  if(session.clips.length)prepare(session.clips);
  if(error)editorStatus.textContent=word(session.clips.length&&error==='cameraFailed'?'interrupted':error);
 }
 function lostStream(session){
  return session.stream.active===false||session.stream.getTracks().some(track=>track.readyState==='ended');
 }
 function endPart(session,final,error=''){
  if(recording!==session)return;
  if(final){session.stopping=true;stopSeries.disabled=true;}
  if(error)session.error=error;
  const recorder=session.recorder;
  if(!recorder){cancelRecording();return;}
  if(session.stopTimeout)return;
  clearInterval(session.timer);
  // A device interruption can leave an inactive recorder with no final event.
  session.stopTimeout=setTimeout(()=>finishRecording(session,'cameraFailed'),5000);
  try{if(recorder.state!=='inactive')recorder.stop();}
  catch{finishRecording(session,'cameraFailed');}
 }
 // Start a new independent MP4 for each segment. Raw timeslice chunks are
 // not standalone videos. Keep the stream open until the series is finished.
 function recordPart(session){
  if(recording!==session)return;
  if(!alive()||!ownerAccess()){cancelRecording();return;}
  if(document.hidden||lostStream(session)){finishRecording(session,'cameraFailed');return;}
  try{
   const recorder=new window.MediaRecorder(session.stream,{mimeType:'video/mp4',videoBitsPerSecond:1800000,audioBitsPerSecond:96000});
   const buffers=[],bar=live.querySelectorAll('progress')[session.clips.length];
   session.recorder=recorder;
   recorder.ondataavailable=event=>{if(event.data?.size)buffers.push(event.data);};
   recorder.onerror=()=>{if(session.recorder===recorder)finishRecording(session,'cameraFailed');};
   recorder.onstop=()=>{
    if(recording!==session||session.recorder!==recorder)return;
    // Only the scheduled split may open the next recorder. On a device-
    // initiated stop, keep any usable part and leave the camera off.
    if(!session.stopTimeout)session.error='cameraFailed';
    session.recorder=null;
    clearInterval(session.timer);clearTimeout(session.stopTimeout);session.stopTimeout=null;
    if(lostStream(session))session.error='cameraFailed';
    const clip=new window.Blob(buffers,{type:'video/mp4'});
    if(clip.size<16||clip.size>24*1024*1024){finishRecording(session,session.error||'size');return;}
    session.clips.push(clip);bar.value=1;
    if(session.stopping||session.error||session.clips.length===maxSeries||document.hidden||!ownerAccess())finishRecording(session,session.error);
    else recordPart(session);
   };
   recorder.start();
   const started=Date.now();
   session.timer=setInterval(()=>{
    if(recording!==session||session.recorder!==recorder)return;
    bar.value=Math.min(1,(Date.now()-started)/partMs);
    if(document.hidden||lostStream(session))endPart(session,true,'cameraFailed');
    else if(bar.value>=1)endPart(session,false);
   },150);
  }catch{finishRecording(session,'cameraFailed');}
 }
 startSeries.onclick=async()=>{
  if(!owner||!ownerAccess()||!supported||recording||publishing||draft||viewer)return;
  const session={clips:[],stopping:false};recording=session;
  inputRow.hidden=startSeries.hidden=true;live.hidden=false;stopSeries.disabled=false;
  editorStatus.textContent='';live.querySelector('.video-story-progress').replaceChildren(...Array.from({length:maxSeries},()=>{
   const bar=document.createElement('progress');bar.max=1;bar.value=0;return bar;
  }));
  try{
   const stream=await window.navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:true});
   if(recording!==session){for(const track of stream.getTracks())track.stop();return;}
   session.stream=stream;
   if(!alive()||!ownerAccess()||document.hidden){cancelRecording();return;}
   session.interrupt=()=>endPart(session,true,'cameraFailed');
   for(const track of stream.getTracks())track.addEventListener?.('ended',session.interrupt,{once:true});
   cameraView.muted=true;cameraView.srcObject=stream;
   await cameraView.play();recordPart(session);
  }catch{finishRecording(session,'cameraFailed');}
 };
 stopSeries.onclick=()=>{if(recording)endPart(recording,true);};
 function resetDraft(){
  inputRow.hidden=false;startSeries.hidden=!supported;draftStrip.hidden=true;parts.replaceChildren();discard.disabled=false;
  validDraft=false;draft=null;preview.pause();preview.removeAttribute('src');preview.load();
  if(draftUrl)URL.revokeObjectURL(draftUrl);
  draftUrl=null;form.hidden=true;publish.disabled=true;
  form.elements.hours.disabled=false;form.elements.highlight.disabled=false;
  for(const input of pollInputs){input.disabled=false;input.value='';}
  pollDraft.open=false;
 }

 function updateParts(){
  const locked=publishing||!!draft.options;
  earlier.disabled=locked||draft.index===0;
  later.disabled=locked||draft.index===draft.clips.length-1;
  removePart.disabled=locked;
  Array.from(parts.children).forEach((button,i)=>{
   const seconds=draft.clips[i].seconds;
   button.disabled=publishing;
   button.setAttribute('aria-pressed',String(i===draft.index));
   button.textContent=String(i+1);
   if(seconds){
    const time=document.createElement('small');time.dir='ltr';
    time.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');button.append(time);
   }
  });
 }
 function drawParts(){
  draftStrip.hidden=draft.clips.length===1;
  parts.replaceChildren(...draft.clips.map((clip,i)=>{
   const btn=document.createElement('button');btn.type='button';btn.onclick=()=>previewPart(i);return btn;
  }));
 }
 function movePart(step){
  if(!draft||publishing||draft.options)return;
  const {clips,index}=draft,target=index+step;
  if(!clips[target])return;
  [clips[index],clips[target]]=[clips[target],clips[index]];
  draft.index=target;updateParts();
 }
 earlier.onclick=()=>movePart(-1);
 later.onclick=()=>movePart(1);
 removePart.onclick=()=>{
  if(!draft||publishing||draft.options||draft.clips.length<2||!window.confirm(word('removePartConfirm')))return;
  draft.clips.splice(draft.index,1);
  editorStatus.textContent='';drawParts();
  previewPart(Math.min(draft.index,draft.clips.length-1));
 };
 function previewPart(index){
  if(!draft||publishing)return;
  preview.pause();if(draftUrl)URL.revokeObjectURL(draftUrl);
  draft.index=index;validDraft=false;publish.disabled=true;
  draftUrl=URL.createObjectURL(draft.clips[index].file);preview.src=draftUrl;
  updateParts();
 }
 function prepare(files){
  if(!owner||publishing||recording||draft||!files.length||!alive())return;
  if(files.length>maxSeries){editorStatus.textContent=word('batch');return;}
  const clips=files.map(file=>({file,type:clipType(file),id:newDraftId(),valid:false}));
  if(clips.some(c=>!c.type)){editorStatus.textContent=word('format');return;}
  if(files.some(file=>file.size<16||file.size>24*1024*1024)){editorStatus.textContent=word('size');return;}
  resetDraft();draft={clips,index:0,sent:0,options:null};
  inputRow.hidden=startSeries.hidden=true;drawParts();
  form.hidden=false;editorStatus.textContent='';previewPart(0);
 }
 for(const input of inputs)input.onchange=()=>{
  const files=Array.from(input.files||[]);input.value='';prepare(files);
 };
 preview.onloadedmetadata=()=>{
  if(!draft||preview.src!==draftUrl)return;
  const clip=draft.clips[draft.index];
  clip.valid=Number.isFinite(preview.duration)&&preview.duration>0&&preview.duration<=60.5;
  if(!clip.valid){validDraft=false;publish.disabled=true;editorStatus.textContent=word('length');return;}
  clip.seconds=Math.ceil(preview.duration);updateParts();
  const pending=draft.clips.findIndex(c=>!c.valid);
  if(pending>=0){previewPart(pending);return;}
  if(!draft.reviewed){draft.reviewed=true;if(draft.index!==0){previewPart(0);return;}}
  validDraft=true;
  publish.disabled=publishing||!validDraft;
 };
 preview.onerror=()=>{if(draft){validDraft=false;publish.disabled=true;editorStatus.textContent=word('format');}};
 discard.onclick=()=>{if(!publishing){resetDraft();editorStatus.textContent='';}};

 form.onsubmit=async event=>{
  event.preventDefault();if(!owner||!draft||!validDraft||publishing)return;
  const current=draft,hours=form.elements.hours.value,highlight=form.elements.highlight.checked?'1':'0';
  const [question,...choices]=pollInputs.map(input=>input.value.trim());
  const answers=choices.filter(Boolean);
  const poll=question||answers.length?{question,choices:answers}:null;
  if(poll&&(!question||answers.length<2||new Set(answers).size!==answers.length)){editorStatus.textContent=word('invalidPoll');return;}
  const options=JSON.stringify({hours,highlight,poll});
  if(current.options&&current.options!==options)return;
  current.options=options;
  publishing=true;publish.disabled=true;discard.disabled=true;updateParts();
  // A response can be lost after the server publishes. All retries of this
  // draft use the same ID and options until the owner discards the draft.
  form.elements.hours.disabled=true;form.elements.highlight.disabled=true;for(const input of pollInputs)input.disabled=true;editorStatus.textContent=word('sending');
  try{
   while(current.sent<current.clips.length){
    if(!alive()||draft!==current||!owner||!ownerAccess())return;
    const clip=current.clips[current.sent];
    editorStatus.textContent=word('sending')+' '+(current.sent+1)+' / '+current.clips.length;
    const result=await request({id:clip.id,hours,highlight},{method:'POST',body:clip.file,contentType:clip.type,poll:current.sent===0?poll:null,owner:true,signal});
    if(!alive()||draft!==current)return;
    if(!storyItem(result.item)||result.item.id!==clip.id)throw Error('unavailable');
    current.sent++;
   }
   resetDraft();editorStatus.textContent=word('published');void refresh();
  }catch{if(alive()&&draft===current){editorStatus.textContent=word('sendFailed')+' '+current.sent+' / '+current.clips.length;if(current.sent)void refresh();}}
  finally{publishing=false;if(alive()){if(draft===current)updateParts();publish.disabled=!validDraft;discard.disabled=false;}}
 };


 const scrub=get('[data-story-seek]');
 let sourceRequest=null,stuckTimer,needsRetry=false,resumeAt=0,attempt=0,lastPosition=-1;
 function disarm(){clearTimeout(stuckTimer);stuckTimer=null;}
 function clearSource(){
  attempt++;disarm();sourceRequest?.abort();sourceRequest=null;
 }
 function playbackFailure(){
  if(!viewer||!alive()||needsRetry)return;
  resumeAt=player.currentTime||resumeAt;
  clearSource();needsRetry=true;player.pause();scrub.disabled=true;
  surface.disabled=false;playStatus.textContent=word('playFailed')+' '+word('retryShare');
  syncPause();
 }
 function arm(){
  disarm();const current=attempt;
  stuckTimer=setTimeout(()=>{
   if(current!==attempt||!viewer||!alive()||needsRetry)return;
   if(sourceRequest||(!player.paused&&!player.ended&&!document.hidden&&!responsePanel&&!press?.held))playbackFailure();
  },12000);
 }
 async function startVideo(){
  if(!viewer||needsRetry||!alive()||document.hidden||responsePanel||press?.held)return;
  const current=attempt;arm();
  try{await player.play();}
  catch(error){
   if(current!==attempt||!viewer||!alive()||responsePanel||document.hidden||press?.held)return;
   if(error?.name==='NotAllowedError'||error?.name==='AbortError'&&player.paused){
    disarm();playStatus.textContent='';syncPause();return;
   }
   playbackFailure();
  }
 }
 async function loadSource(){
  clearSource();const current=attempt;
  const item=viewer.queue[viewer.index],archive=viewer.collection==='archive';
  needsRetry=false;lastPosition=-1;surface.disabled=true;syncPause();scrub.disabled=true;
  playStatus.textContent=word('loading');
  const controller=sourceRequest=new AbortController();
  arm();
  try{
   const {url}=await request({id:item.id,...(archive?{archive:'1'}:{})},{owner:archive,signal:controller.signal});
   if(!alive()||current!==attempt)return;
   sourceRequest=null;disarm();
   player.src=resolveMedia(url);surface.disabled=false;
   playStatus.textContent='';syncPause();
   if(responsePanel)resumeAfterPanel=true;
   else void startVideo();
  }catch{if(current===attempt)playbackFailure();}
 }
 player.addEventListener('loadedmetadata',()=>{
  if(!viewer||needsRetry||sourceRequest||!Number.isFinite(player.duration)||player.duration<=0)return;
  scrub.max=String(player.duration);scrub.disabled=false;
  if(resumeAt>0&&resumeAt<player.duration)player.currentTime=resumeAt;
  resumeAt=0;
 },{signal});
 scrub.oninput=()=>{if(!scrub.disabled)player.currentTime=Number(scrub.value);};
 player.addEventListener('pause',()=>{if(!sourceRequest&&player.paused)disarm();},{signal});
 player.addEventListener('playing',()=>{if(!needsRetry&&!sourceRequest&&viewer)arm();},{signal});
 player.addEventListener('waiting',()=>{if(!stuckTimer&&!player.paused&&viewer&&!needsRetry&&!sourceRequest)arm();},{signal});
  function resetPlayer(){playId++;clearSource();needsRetry=false;resumeAt=0;scrub.value="0";scrub.disabled=true;cancelHold();surface.disabled=true;clearEngagement();player.pause();player.removeAttribute('src');player.load();}

 function stopViewer(){
  if(!viewer)return;
  const {collection,origin,scrollTop}=viewer;
  viewer=null;resetPlayer();playback.hidden=true;list.hidden=false;
  if(!alive())return;
  if(openStories&&dialog?.open){dialog.close();return;}
  render();
  const originButton=collection==='active'?feed.querySelector('.story-series'):root.querySelector('[data-story-collection="'+collection+'"] [data-story-play="'+origin+'"]');
  (originButton||list.querySelector('h2')).focus({preventScroll:true});
  if(dialog)dialog.scrollTop=scrollTop;
 }

 function closePlayback(){viewerHistory.close();stopViewer();}

 async function playStory(index){
  if(!viewer)return;
  const item=viewer.queue[index];if(!item)return;
  viewer.index=index;resetPlayer();
  void loadEngagement();
  progress.replaceChildren(...viewer.queue.map((_,position)=>{
   const bar=document.createElement('progress');bar.max=1;bar.value=Number(position<index);return bar;
  }));
  const focused=document.activeElement;
  previous.disabled=index===0;next.disabled=index===viewer.queue.length-1;
  if((focused===previous&&previous.disabled)||(focused===next&&next.disabled))closeViewer.focus();
  storyDate.dateTime=item.publishedAt;storyDate.title=date(item);
  const minutes=Math.floor((Date.now()-Date.parse(item.publishedAt))/60000);
  storyDate.textContent=storyDate.title;
  if(minutes>=1&&minutes<2880){
   const unit=minutes<60?'minute':'hour',age=minutes<60?minutes:Math.floor(minutes/60);
   try{storyDate.textContent=new Intl.NumberFormat(getLocale(),{style:'unit',unit,unitDisplay:'short'}).format(age);}catch{}
  }
  storyDate.setAttribute('aria-label',storyDate.title);
  await loadSource();
 }

 function openViewer(collection,origin){
  if(recording)return;
  const queue=collection==='archive'?owned:collection==='highlights'?items.filter(item=>item.highlighted):activeStories(items);
  const index=queue.findIndex(item=>item.id===origin);
  if(index<0)return;
  viewer={queue,index,collection,origin,replies:new Map(),scrollTop:dialog?.scrollTop||0};
  player.muted=true;syncSound();
  playback.hidden=false;list.hidden=true;closeViewer.focus();viewerHistory.open();
  void playStory(index);
 }

 // One inline transport, including when iOS pauses video for power saving.
 function syncPause(){
  const paused=player.paused;
  surface.classList.toggle('is-paused',(paused||needsRetry)&&!surface.disabled&&!responsePanel&&!press?.held);
  surface.dataset.i18nAriaLabel=needsRetry?'videoStories.retryShare':paused?'player.play':'player.pause';
  surface.setAttribute('aria-label',t(surface.dataset.i18nAriaLabel));
 }
 function cancelHold(){
  if(!press)return;
  clearTimeout(press.timer);
  skipTap=press.target;press=null;syncPause();
 }
 stage.addEventListener('pointerdown',event=>{
  skipTap=null;
  const target=event.target.closest('[data-story-step],[data-story-toggle]');
  if(!viewer||!target||target.disabled||event.button!==0||event.isPrimary===false||responsePanel||surface.disabled)return;
  cancelHold();
  const touch={target,id:event.pointerId,x:event.clientX,y:event.clientY};
  press=touch;
  try{target.setPointerCapture?.(touch.id);}catch{}
  touch.timer=setTimeout(()=>{
   if(press!==touch||!viewer||responsePanel||document.hidden)return;
   touch.held=true;touch.resume=!player.paused&&!player.ended;
   if(touch.resume)player.pause();
   syncPause();
  },220);
 },{signal});
 window.addEventListener('pointermove',event=>{
  if(press&&press.id===event.pointerId&&!press.held&&Math.hypot(event.clientX-press.x,event.clientY-press.y)>14)cancelHold();
 },{signal});
 window.addEventListener('pointerup',event=>{
  if(!press||event.pointerId!==press.id)return;
  const touch=press;clearTimeout(touch.timer);press=null;
  if(!touch.held)return;
  skipTap=touch.target;
  if(touch.resume&&viewer&&!responsePanel&&!document.hidden&&alive())void startVideo();
  syncPause();
 },{signal});
 const onCancel=event=>{if(press&&event.pointerId===press.id)cancelHold();};
 window.addEventListener('pointercancel',onCancel,{signal});
 stage.addEventListener('lostpointercapture',onCancel,{signal});
 stage.addEventListener('contextmenu',event=>{
  if(event.target.closest('[data-story-step],[data-story-toggle]'))event.preventDefault();
 },{signal});
 for(const name of ['play','pause'])player.addEventListener(name,syncPause,{signal});

 root.addEventListener('click',async event=>{
  const button=event.target.closest('button');if(!button||button.disabled)return;
  const {storyPlay,storyHighlight,storyRemove,storyStep,storyClose}=button.dataset;
  if(skipTap===button&&event.detail>0){skipTap=null;return;}
  if(storyClose!==undefined){closePlayback();return;}
  if(viewer&&(storyStep||button===surface)&&responsePanel){showResponsePanel(null);return;}
  if(viewer&&button===surface){
   if(needsRetry){void loadSource();return;}
   if(player.paused)void startVideo();else player.pause();
   return;
  }
  if(viewer&&storyStep){void playStory(viewer.index+Number(storyStep));return;}
  if(storyPlay){
   openViewer(button.closest('[data-story-collection]')?.dataset.storyCollection,storyPlay);
   return;
  }
  const id=storyHighlight||storyRemove;if(!owner||!id)return;
  const item=owned.find(story=>story.id===id);if(!item)return;
  if(storyRemove&&!window.confirm(word('removeConfirm')))return;
  button.disabled=true;
  try{
   const change=storyRemove?{remove:true}:{highlighted:!item.highlighted};
   const result=await request({id},{method:'PATCH',owner:true,signal,body:JSON.stringify(change),contentType:'application/json'});
   if(!alive())return;
   if(storyRemove?result.removed!==true:!storyItem(result.item))throw Error('unavailable');
   editorStatus.textContent='';void refresh();
  }catch{if(alive())editorStatus.textContent=word('sendFailed');}
  finally{if(button.isConnected)button.disabled=false;}
 },{signal});
 player.addEventListener('timeupdate',()=>{
  if(!viewer||sourceRequest||needsRetry||!player.hasAttribute('src'))return;
  if(viewStart&&!viewStart.sent&&!player.paused&&!player.seeking&&!document.hidden&&!responsePanel&&
     player.currentTime>viewStart.time&&viewStart.step===playId&&viewStart.actor===actor){
   viewStart.played=true;
   if(choice==='yes'&&viewEligible)reportView();
  }
  if(!player.paused&&player.currentTime!==lastPosition){lastPosition=player.currentTime;arm();}
  if(!scrub.disabled)scrub.value=String(player.currentTime);
  if(viewer&&Number.isFinite(player.duration)&&player.duration>0)progress.children[viewer.index].value=Math.min(1,player.currentTime/player.duration);
 },{signal});
 player.addEventListener('seeking',()=>{viewStart=null;},{signal});
 player.addEventListener('playing',()=>{
  if(!viewer||!player.hasAttribute('src')||needsRetry||sourceRequest)return;
  rememberStory(viewer.queue[viewer.index].id);
  if(!document.hidden&&!responsePanel&&canIdentify())viewStart={actor,step:playId,time:player.currentTime};
 },{signal});
 player.addEventListener('ended',()=>{
  if(!viewer||needsRetry||sourceRequest||!player.hasAttribute('src')||responsePanel||press?.held||document.hidden)return;
  if(viewer.index+1<viewer.queue.length)void playStory(viewer.index+1);
  else closePlayback();
 },{signal});
 function syncSound(){sound.setAttribute('aria-pressed',String(!player.muted&&player.volume>0));}
 sound.onclick=()=>{player.muted=!player.muted&&player.volume>0;if(!player.muted&&player.volume===0)player.volume=1;syncSound();};
 speed.onchange=()=>{player.defaultPlaybackRate=player.playbackRate=Number(speed.value);};
 player.addEventListener('volumechange',syncSound,{signal});
 player.onerror=()=>{if(viewer&&!sourceRequest&&player.hasAttribute('src')&&player.error)playbackFailure();};
 playback.addEventListener('keydown',event=>{
  if(!viewer||responsePanel||engagement.contains(event.target)||event.target===player||event.target===speed)return;
  const step=event.key==='ArrowLeft'?-1:event.key==='ArrowRight'?1:0;
  if(step){event.preventDefault();void playStory(viewer.index+step);}
 },{signal});
 dialog?.addEventListener('cancel',event=>{
  if(!viewer)return;
  event.preventDefault();
  if(responsePanel)showResponsePanel(null);else closePlayback();
 },{signal});

 const stopLanguage=subscribeLanguage(render),stopOwner=observeAccess(syncOwner);
 const observer=new MutationObserver(()=>{if(!root.isConnected)dispose();});
 observer.observe(dialog?.querySelector('#modal-content')||root.parentNode,{childList:true,subtree:true});
 const suspendStories=()=>{
  stopBurst();
  if(recording)endPart(recording,true,'cameraFailed');
  if(viewer)pauseVideos();
 };
 const refreshVisibility=()=>{if(document.hidden)suspendStories();else if(alive())void refresh();};
 const timer=setInterval(()=>{
  if(!alive()||document.hidden)return;
  if(Date.now()>=nextExpiry)render();
  if(viewer&&!canExport()){
   if(responsePanel==='share')showResponsePanel(null);
   responseButtons.share.hidden=true;
  }
 },15000);
 window.addEventListener('pagehide',suspendStories,{signal});
 window.addEventListener('hashchange',dispose,{once:true});document.addEventListener('visibilitychange',refreshVisibility,{signal});
 dialog?.addEventListener('close',dispose,{once:true});
 function dispose(){
  if(signal.aborted)return;
  life.abort();observer.disconnect();clearInterval(timer);stopLanguage();stopOwner();stopActor();unregisterPlayback();setForegroundAudio(mediaOwner,false);
  viewerHistory.destroy();
  window.removeEventListener('hashchange',dispose);dialog?.removeEventListener('close',dispose);
  cancelRecording();resetDraft();if(viewer)stopViewer();else resetPlayer();
 }
 if(loadWeek&&personalDataAllowed()){
  const task=new AbortController();
  const timerId=setTimeout(()=>task.abort(),9000);
  signal.addEventListener('abort',()=>{clearTimeout(timerId);task.abort();},{once:true});
  void loadWeek(task.signal).then(reciter=>{
   if(!reciter||!alive()||task.signal.aborted||!personalDataAllowed())return;
   const box=document.createElement('details');
   box.className='story-week';
   box.innerHTML='<summary><img alt="" width="60" height="60"><span><small>'+leaf('reciterWeek')+'</small><strong></strong></span></summary>'+
    '<p>'+leaf('sevenDays')+'</p><a class="button" href="#quran?view=reciters&reciter='+encodeURIComponent(reciter.id)+'">'+uiLeaf('quranUi.listen')+'</a>';
   const image=box.querySelector('img');
   image.onerror=()=>{image.hidden=true;};
   image.src=reciterImageUrl(reciter.portrait);
   box.querySelector('strong').textContent=reciter.name;
   box.querySelector('a').onclick=()=>closeModal();
   feed.after(box);render();
  }).catch(()=>{}).finally(()=>clearTimeout(timerId));
 }
 if(ownerAccess())syncOwner();else{void refresh();void Promise.resolve().then(confirmAccess).then(syncOwner).catch(()=>{});}
 if(Array.isArray(openStories)){
  items=activeStories(openStories.filter(storyItem));
  const seen=seenStories(),story=items.find(item=>!seen.has(item.id))||items[0];
  if(story)openViewer('active',story.id);
 }
 return dispose;
}

export function showVideoStories(openStories=null){
 modal(videoStoriesMarkup());
 const root=document.querySelector('#modal-content .video-stories');
 if(root)mountVideoStories(root,{openStories,loadWeek:weeklyReciter});
}

let homeStories=[],homeFetched=0,pendingHomeStories=null;
function readHomeStories(){
 if(Date.now()-homeFetched<60000)return Promise.resolve(homeStories);
 if(!pendingHomeStories)pendingHomeStories=api().then(result=>{
  if(!Array.isArray(result.items))throw Error('unavailable');
  homeStories=result.items.filter(storyItem);homeFetched=Date.now();return homeStories;
 }).finally(()=>{pendingHomeStories=null;});
 return pendingHomeStories;
}

export function mountHomeVideoStories(slot){
 const life=new AbortController(),signal=life.signal;
 slot.innerHTML='<button type="button" data-i18n-aria-label="videoStories.title"><img width="28" height="28" src="./icon-192.png" alt=""></button>';
 const button=slot.firstElementChild;
 function paint(){
  if(signal.aborted||!slot.isConnected)return;
  const active=activeStories(homeStories),seen=seenStories(),unseen=active.some(item=>!seen.has(item.id));
  slot.hidden=!active.length;
  button.classList.toggle('is-unseen',unseen);
  button.dataset.i18nAriaLabel=storyKey(unseen?'unseen':'title');translateUi(slot);
 }
 function sync(){if(!document.hidden&&slot.isConnected){paint();void readHomeStories().then(paint).catch(()=>{});}}
 button.onclick=()=>{const active=activeStories(homeStories);if(active.length)showVideoStories(active);else paint();};
 document.addEventListener('visibilitychange',sync,{signal});
 window.addEventListener('salah:video-story-seen',paint,{signal});
 const timer=setInterval(sync,15000);
 sync();
 return ()=>{life.abort();clearInterval(timer);};
}
