import{bindNewsReactions}from './release-reactions.js';
import{t,getLocale,subscribeLanguage}from './i18n.js';
import{createUpdateDownloadProgress}from './update-download-progress.js';
import{illustratedReleaseMarkup,bindIllustratedRelease}from './release-gallery.js';
import{isPublicReleaseChange}from './release-illustrations.js';
import {APP_VERSION,APP_UPDATED_AT,APP_CHANGES,APP_ANNOUNCEMENT} from './app-release.js';
import {esc,modal,bindUiLanguage} from './ui.js';
import{mountHomeThemeNews}from './home-theme.js';
let manualCheck=null;
const CHECK_INTERVAL=5*60*1000;
const ENTRY_CHECK_INTERVAL=30*1000;
const LEGACY_SEEN_KEY='salah:update-last-seen-v1';
const SEEN_KEY='salah:update-announcement-seen-v2';
const SOFT_RELOAD_KEY='salah:update-reload-transition-v1';
const RESTORE_FAILSAFE_MS=1800;
let restoreTransition=false,restoreTransitionTimer=null;
try{restoreTransition=sessionStorage.getItem(SOFT_RELOAD_KEY)==='1';if(restoreTransition){sessionStorage.removeItem(SOFT_RELOAD_KEY);document.documentElement.classList.add('salah-update-restoring');restoreTransitionTimer=setTimeout(()=>finishAppUpdateTransition(),RESTORE_FAILSAFE_MS);}}catch{}
export function finishAppUpdateTransition(){if(!restoreTransition)return;restoreTransition=false;if(restoreTransitionTimer!==null){clearTimeout(restoreTransitionTimer);restoreTransitionTimer=null;}const root=document.documentElement;const reveal=()=>{root.classList.add('salah-update-restoring-done');setTimeout(()=>root.classList.remove('salah-update-restoring','salah-update-restoring-done'),360);};if(typeof requestAnimationFrame==='function')requestAnimationFrame(reveal);else reveal();}
export const isAppUpdateRestore=restoreTransition;
async function reloadAfterUpdate(canReload=()=>true){if(!canReload())return false;if(!document.documentElement?.classList||typeof requestAnimationFrame!=='function'){window.dispatchEvent?.(new Event('salah:before-update-reload'));location.reload();return true}const root=document.documentElement;root.classList.add('salah-update-leaving');requestAnimationFrame(()=>root.classList.add('salah-update-leaving-active'));await new Promise(resolve=>setTimeout(resolve,360));if(!canReload()){root.classList.remove('salah-update-leaving','salah-update-leaving-active');return false;}try{sessionStorage.setItem(SOFT_RELOAD_KEY,'1')}catch{}window.dispatchEvent?.(new Event('salah:before-update-reload'));location.reload();return true;}

export function publicReleaseChanges(changes){return Array.isArray(changes)?changes.filter(isPublicReleaseChange).slice(0,8):[];}
const currentRelease={version:APP_VERSION,date:APP_UPDATED_AT,changes:publicReleaseChanges(APP_CHANGES),announcement:APP_ANNOUNCEMENT};
export function releaseDate(value){return /^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value?new Intl.DateTimeFormat(getLocale(),{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(value)).replace(/ г\.$/,''):'';}
export function validatedRelease(value){
 if(!value||!Number.isSafeInteger(value.version)||value.version<1||!releaseDate(value.date)||!Array.isArray(value.changes))return null;
 const changes=publicReleaseChanges(value.changes);
 const announcement=value.announcement&&value.announcement.version<=value.version?validatedRelease({...value.announcement,announcement:null}):null;
 return changes.length?{version:value.version,date:value.date,changes,...(announcement?{announcement}:{})}:null;
}
function acknowledge(release=APP_ANNOUNCEMENT){try{localStorage.setItem(SEEN_KEY,String(Math.max(Number(localStorage.getItem(SEEN_KEY))||0,release.version)));}catch{}}
export function hasSeenAnnouncement(release=APP_ANNOUNCEMENT){try{return Math.max(Number(localStorage.getItem(SEEN_KEY))||0,Number(localStorage.getItem(LEGACY_SEEN_KEY))||0)>=release.version;}catch{return true;}}
export function showAppRelease(release=currentRelease.changes.length?currentRelease:APP_ANNOUNCEMENT,{available=false,acknowledgeAnnouncement=release?.version===APP_ANNOUNCEMENT.version,onClose=null,loadStories=()=>import('./video-stories.js')}={}){
 const safe=validatedRelease(release)||(available?{version:0,date:'',changes:[t('pwaUi.fallback')]}:currentRelease);
 modal('<div class="release-dialog"><span class="eyebrow">SALAH'+(safe.version?' · '+esc(String(safe.version)):'')+' · <time data-release-date datetime="'+esc(safe.date)+'">'+esc(releaseDate(safe.date))+'</time></span><h2 tabindex="-1" autofocus data-i18n="'+(available?'pwaUi.willChange':'pwaUi.whatsNew')+'">'+esc(t(available?'pwaUi.willChange':'pwaUi.whatsNew'))+'</h2>'+(illustratedReleaseMarkup(safe.version,safe.changes)||'<ul>'+safe.changes.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>')+'<button class="button secondary" type="button" data-close data-i18n="pwaUi.understood">'+esc(t('pwaUi.understood'))+'</button></div>');
 if(!available)bindNewsReactions(document.querySelector('.release-dialog'),safe.version);
 bindIllustratedRelease(document.querySelector('.release-dialog'));
 const themeTour=document.querySelector('.release-dialog [data-theme-tour]');
 if(themeTour){
  mountHomeThemeNews(themeTour.querySelector('[data-home-choice]'),available);
  bindUiLanguage(themeTour.closest('.release-dialog'));
 }
 const openStories=document.querySelector('.release-dialog [data-story-open]');
 if(openStories&&!available){
  const dialog=document.getElementById('modal');
  openStories.hidden=false;
  openStories.onclick=async()=>{
   if(openStories.disabled||!dialog.open)return;
   openStories.disabled=true;
   try{
    const {showVideoStories}=await loadStories();
    if(!dialog.open||!openStories.isConnected||openStories.closest('[aria-hidden="true"]'))return;
    // Let the release dialog finish closing before the story list takes its place.
    dialog.addEventListener('close',()=>{
     if(!dialog.open&&openStories.isConnected)showVideoStories();
    },{once:true});
    dialog.querySelector('.release-dialog [data-close]').click();
   }catch{
    if(dialog.open&&openStories.isConnected){
     const note=openStories.parentElement.querySelector('.release-feature-note');
     if(!note.querySelector('[role=status]')){
      const error=document.createElement('span');error.setAttribute('role','status');
      error.dataset.i18n='videoStories.loadFailed';error.textContent=t('videoStories.loadFailed');
      note.prepend(error,document.createElement('br'));
     }
    }
   }finally{openStories.disabled=false;}
  };
 }
 const releaseTime=document.querySelector('.release-dialog [data-release-date]'),offDate=subscribeLanguage(()=>{if(releaseTime?.isConnected)releaseTime.textContent=releaseDate(safe.date);});document.getElementById('modal').addEventListener('close',offDate,{once:true});
 if(typeof onClose==='function'){const dialog=document.getElementById('modal'),closed=()=>onClose();dialog.addEventListener('close',closed,{once:true});}
 if(!available&&acknowledgeAnnouncement)document.querySelector('.release-dialog [data-close]')?.addEventListener('click',()=>{acknowledge(safe);window.dispatchEvent(new Event('salah:release-dismissed'));},{once:true});
}
export async function checkAppUpdate(){return manualCheck?manualCheck(true):'unavailable';}
export const nativeUpdateRuntime=()=>globalThis.Capacitor?.isNativePlatform?.()===true||Number.isSafeInteger(globalThis.__SALAH_NATIVE_BOOT__?.versionCode);
export function downloadUpdateBlocked(doc=globalThis.document){const dataset=doc?.documentElement?.dataset;return['quranDownload','quranTextDownload','mushafDownload','offlineAutoDownload','translationTextDownload'].some(key=>dataset?.[key]==='active')||!!doc?.querySelector?.('[data-prayer-offline-busy]');}
export function updateStatusMessage(status){return ({current:t('pwaUi.current'),loading:t('pwaUi.loading'),offline:t('pwaUi.offline'),unavailable:t('pwaUi.unavailable'), 'native-unavailable':t('pwaUi.nativeUnavailable'), 'native-required':t('pwaUi.nativeRequired'), 'rolled-back':t('pwaUi.rolledBack')})[status]||'';}
export async function checkNativeUpdate(updater,{force=false,timeoutMs=20000}={}){
 if(navigator.onLine===false)return 'offline';
 if(downloadUpdateBlocked())return 'loading';
 if(typeof updater?.check!=='function')return 'native-unavailable';
 let timer;
 try{
  const result=await Promise.race([Promise.resolve().then(()=>updater.check({force})),new Promise(resolve=>{timer=setTimeout(()=>resolve({status:'loading'}),timeoutMs);})]);
  return ['current','available','loading','native-required','rolled-back'].includes(result?.status)?result.status:'native-unavailable';
 }catch{return 'native-unavailable';}finally{clearTimeout(timer);}
}
export async function registerAppWorker({toast=()=>{},canShowRelease=()=>true,canAutoUpdate=()=>true,canApplyUpdate=canAutoUpdate,showRelease=showAppRelease}={}) {
 const downloadProgress=createUpdateDownloadProgress({t,subscribeLanguage,serviceWorker:navigator.serviceWorker,currentVersion:APP_VERSION,doc:document,now:()=>Date.now(),Channel:MessageChannel});
 const nativeUpdater=globalThis.Capacitor?.Plugins?.SalahLiveUpdate;
 if(nativeUpdater||nativeUpdateRuntime()){
  manualCheck=async(force=false)=>{
   const status=await checkNativeUpdate(nativeUpdater,{force});
   if(force && status==='available')toast(t('pwaUi.downloaded'));
   return status;
  };
  // A service worker must never mask files from a new native web bundle.
  if('serviceWorker' in navigator){for(const registration of await navigator.serviceWorker.getRegistrations().catch(()=>[]))await registration.unregister().catch(()=>{});}
  void manualCheck().catch(()=>{});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void manualCheck().catch(()=>{});});
  return;
 }
 if(!('serviceWorker' in navigator))return;
 manualCheck=null;
 let requested=false,automaticRequested=false,reloaded=false,applyQueued=false,reloadPending=false,banner=null,lastCheck=0,checking=null,checkTimer=null,offerWorker=null,dismissedWorker=null;
 const startedAt=Date.now();let startupUntouched=true,lastInteraction=-Infinity;
 const cancelStartup=()=>{startupUntouched=false;lastInteraction=Date.now()};
 const inputs=['pointerdown','touchstart','keydown'];
 inputs.forEach(type=>document.addEventListener(type,cancelStartup,{capture:true,passive:true}));
 window.addEventListener('hashchange',cancelStartup);
 const finishStartup=()=>{startupUntouched=false};
 const watched=new WeakSet();
 let stopBannerLanguage=null;const clearBanner=()=>{stopBannerLanguage?.();stopBannerLanguage=null;banner?.remove();banner=null;};
 const blocked=()=>document.documentElement?.dataset?.qrLogin==='active'||downloadUpdateBlocked()||!canApplyUpdate();
 const automaticReloadSafe=()=>!blocked()&&document.visibilityState==='visible'&&Date.now()-lastInteraction>=5000&&!document.activeElement?.matches?.('input,textarea,select,[contenteditable="true"]')&&!document.querySelector?.('dialog[open],.founder-welcome,.series-celebration')&&canAutoUpdate();
 const canFinishReload=()=>!blocked()&&(!automaticRequested||automaticReloadSafe());
 // Activation and its fade can race with a new edit, reader or download. The
 // automatic request keeps waiting for the same safe state at both boundaries.
 const finishReload=async()=>{if(!reloadPending||reloaded||!canFinishReload())return;reloaded=true;if(!await reloadAfterUpdate(canFinishReload))reloaded=false;};
 const requestApply=()=>{automaticRequested=false;if(blocked()){applyQueued=true;return false;}applyQueued=false;requested=true;if(registration.waiting)registration.waiting.postMessage({type:'SALAH_APPLY_UPDATE'});else{reloadPending=true;void finishReload();}return true;};
 let registration;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  if(requested&&!reloaded){reloadPending=true;void finishReload();}
  else if(offerWorker){const announced=Boolean(banner);clearBanner();offerWorker=null;if(announced)toast(t('pwaUi.installed'));}
 });
 try {
  registration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
  function makeBanner({release=currentRelease,available=false}={}){
   downloadProgress.finish();clearBanner();banner=document.createElement('aside');banner.className='app-update';banner.setAttribute('role','status');banner.setAttribute('data-i18n-aria-label',available?'pwaUi.updateLabel':'pwaUi.updated');banner.setAttribute('aria-label',t(available?'pwaUi.updateLabel':'pwaUi.updated'));
   const copy=document.createElement('div');copy.className='app-update-copy';
   const title=document.createElement('strong');title.setAttribute('data-i18n',available?'pwaUi.newVersion':'pwaUi.updated');title.textContent=t(available?'pwaUi.newVersion':'pwaUi.updated');
   const detail=document.createElement('button');detail.type='button';detail.className='app-update-details';const paintDetail=()=>{const date=releaseDate(release.date),key=date?'pwaUi.releaseDetails':'pwaUi.viewChanges',params=date?{date}:{};detail.setAttribute('data-i18n',key);detail.setAttribute('data-i18n-params',JSON.stringify(params));detail.textContent=t(key,params);};paintDetail();stopBannerLanguage=subscribeLanguage(paintDetail);
   detail.onclick=()=>{showAppRelease(release,{available});if(!available)clearBanner();};copy.append(title,detail);
   const actions=document.createElement('div');actions.className='app-update-actions';
   if(available){const button=document.createElement('button');button.type='button';const key=blocked()?'pwaUi.afterListening':'settingsExtra.update';button.setAttribute('data-i18n',key);button.textContent=t(key);button.onclick=()=>{if(button.disabled)return;button.disabled=true;const applied=requestApply();if(!applied)dismissedWorker=registration.waiting;clearBanner();if(!applied)toast(t('pwaUi.queued'));};actions.append(button);}
   const close=document.createElement('button');close.type='button';close.className='app-update-dismiss';close.textContent='×';close.setAttribute('data-i18n-aria-label','pwaUi.closeUpdate');close.setAttribute('aria-label',t('pwaUi.closeUpdate'));close.onclick=()=>{if(available)dismissedWorker=registration.waiting;acknowledge(release.announcement||release);clearBanner();};actions.append(close);banner.append(copy,actions);document.body.append(banner);
  }
  async function offer(force=false){
   const worker=registration.waiting;
   if(requested||applyQueued&&!force||!worker||!navigator.serviceWorker.controller||(!force&&dismissedWorker===worker)||offerWorker===worker&&banner)return;
   offerWorker=worker;
   // Ask the waiting worker: an older offline shell must not label a new release with its own date.
   const release=await new Promise(resolve=>{
    let settled=false,channel;
    const done=value=>{if(settled)return;settled=true;clearTimeout(timer);channel?.port1.close();resolve(validatedRelease(value));};
    const timer=setTimeout(()=>done(null),1500);
    try{channel=new MessageChannel();channel.port1.onmessage=event=>done(event.data);worker.postMessage({type:'SALAH_RELEASE_INFO'},[channel.port2]);}catch{done(null);}
   });
   if(registration.waiting!==worker||requested||applyQueued&&!force||dismissedWorker===worker&&!force||offerWorker===worker&&banner)return;
   if(!force&&(!release?.announcement||hasSeenAnnouncement(release.announcement)))return;
   makeBanner({release:(!force?release.announcement:release)||{version:APP_VERSION+1,date:'',changes:[t('pwaUi.fallback')]},available:true});
  }
  function applyAutomatically(){
   if(requested||!registration.waiting||!navigator.serviceWorker.controller||!automaticReloadSafe())return false;
   try{requested=true;automaticRequested=true;registration.waiting.postMessage({type:'SALAH_APPLY_UPDATE'});return true;}catch{requested=false;automaticRequested=false;return false;}
  }
  function watch(worker){if(!worker||watched.has(worker))return;downloadProgress.track(worker);watched.add(worker);worker.addEventListener('statechange',()=>{if(worker.state==='installed'){downloadProgress.finish();if(!applyAutomatically())void offer();}else if(worker.state==='redundant')downloadProgress.finish();});if(worker.state==='installed'){downloadProgress.finish();if(!applyAutomatically())void offer();}}
  // A downloaded update can activate later too, once the app is at a safe resting screen.
  applyAutomatically();
  const quietStartup=startupUntouched&&document.visibilityState==='visible'&&Date.now()-startedAt<1000&&!document.activeElement?.matches?.('input,textarea,select,[contenteditable="true"]');
  finishStartup();watch(registration.installing);
  if(!requested){if(registration.waiting)void offer();else if(!hasSeenAnnouncement()){
   // Offer the installed release until acknowledged, without replacing an open form or dialog.
   if(quietStartup&&canShowRelease()&&!document.getElementById?.('modal')?.open){showRelease(APP_ANNOUNCEMENT);}else if(canShowRelease())makeBanner({release:APP_ANNOUNCEMENT});
  }}
  registration.addEventListener('updatefound',()=>watch(registration.installing));
  async function check(force=false,{entry=false}={}){
   if(!force&&applyAutomatically())return 'loading';
   void offer(force);
   if(registration.waiting&&navigator.serviceWorker.controller)return 'available';
   if(registration.installing){watch(registration.installing);return 'loading';}
   if(checking)return checking;
   if(navigator.onLine===false)return 'offline';
   const gap=Date.now()-lastCheck;if(!force&&gap>=0&&gap<(entry?ENTRY_CHECK_INTERVAL:CHECK_INTERVAL))return 'current';lastCheck=Date.now();
   checking=(async()=>{await registration.update();watch(registration.installing);void offer(force);return registration.waiting&&navigator.serviceWorker.controller?'available':registration.installing?'loading':'current';})();
   try{return await checking;}finally{checking=null;}
  }
  manualCheck=async(force=false)=>{try{const status=await check(force);if(force&&status==='loading')downloadProgress.start(registration.installing);else if(force)downloadProgress.finish();return status;}catch(error){downloadProgress.finish();throw error;}};
  const resume=()=>{if(checkTimer!==null)clearInterval(checkTimer);checkTimer=null;if(document.visibilityState!=='visible')return;void check(false,{entry:true}).catch(()=>{});checkTimer=setInterval(()=>{if(reloadPending){void finishReload();return;}if(applyQueued){requestApply();return;}if(!applyAutomatically())void check().catch(()=>{});},5000);};
  document.addEventListener('visibilitychange',resume);window.addEventListener('online',resume);window.addEventListener('pageshow',resume);resume();return registration;
 }catch{toast(t('pwaUi.offlineUnavailable'));}finally{finishStartup()}
}
