import{t,translateUi,subscribeLanguage}from './i18n.js';
import{uiLeaf,uiAttribute}from './ui.js';
import{reciterFilterTabs,recentReciters}from './quran-reciter-discovery.js';
import{listeningSummaryMarkup,updateListeningSummary,translateListeningSummary,createLiveListeningTotal,createLiveCompetitionRows,createSharedListeningMotion}from './listening-summary.js';
import{personalDataAllowed,showRestrictedFeature}from './audience.js';
import{captureCompetitionLayout,animateCompetitionChange}from './competition-motion.js';
import{showAwardWinners}from './quran-awards.js';
import{read,write}from './storage.js';
import{toast}from './ui.js';
import{counterSyncStatus}from './counter-account.js';
import{ownerVerified,ownerNeedsMfa,verifyOwner}from './owner-auth.js';
import{RECITERS,reciterIsAvailable,visibleReciters}from './quran-reciters.js';
import{RECITER_FAVORITES_KEY,normalizeReciterFavorites}from './quran-reciter-favorites.js';
import{RANK_INTENTION_PHRASES}from './reciter-ranking-core.js';
import{listenerPrivacyMarkup,bindPopularConsent}from './reciter-popularity.js';
import{guestCompetitionOwn}from './guest-competition.js';
import{loadCompetition,cachedCompetition,watchCompetitionUpdates,competitionListeningTotal,preloadCompetition,clearCompetitionCache,competitionOwn,localCompetitionTotals,refreshCompetitionOwn,saveCompetitionSettings,connectCompetitionNotifications,syncCompetitionNow}from './competition-client.js';
import{competitionMarkup,bindCompetitionView,updateCompetitionTimes,competitionScoreModeButton}from './competition-view.js';
import{renderRankingTimes,rankingErrorMessage}from './ranking-ui.js';
export function mountCompetition(host,heading){
 if(!personalDataAllowed()){showRestrictedFeature(host,t('rankingUi.salahTop'));return()=>{};}
 const params=new URLSearchParams(location.hash.split('?')[1]||'');let period=params.get('period')||read('competition-period','all'),rows=[],loading=true,error=false,closed=false,generation=0,busy=false,renderKey='',refreshing=null,resetMotionOnDraw=false,ownerCheck=null,mode='total';
 const selectedReciters=new Map();let stopLive=null,liveKey='',liveDay='',liveEpoch=0,fullRequested=false;
 if(!['day','week','month','all'].includes(period))period='all';
 const canSwitchMode=()=>period!=='week'&&period!=='month';
 const periods=[['day','rankingUi.day'],['week','rankingUi.week'],['month','rankingUi.month'],['all','rankingUi.allTime']],liveTotal=createLiveListeningTotal(),liveRows=createLiveCompetitionRows(),sharedMotion=createSharedListeningMotion();
 // Both counters already include this device's history: compare them, never add
 // a page-local delta to the cloud result. Saved pending time survives remounts;
 // time from other devices appears when the confirmed board refreshes.
 function previewState(){const registered=competitionOwn(),own=registered||guestCompetitionOwn(period),{signedIn}=counterSyncStatus();return{own,totals:registered?localCompetitionTotals(period):own?.totals||{},eligible:!!(own?.enabled===true&&['initial','profile'].includes(own.mode)&&(signedIn&&registered||!signedIn&&own.guest)),key:(own?.id||'none')+':'+period+':'+new Date().toDateString()};}
 function displayRows(state=previewState()){
  return liveRows.sample(rows,state.own,state.totals,state).flatMap(row=>{
   const reciters=row.reciters?.filter(item=>reciterIsAvailable(item.reciter));
   if(mode==='total'&&row.reciter==='ar.kamilsamigullin'){
    const first=reciters?.[0];
    return [{...row,reciters,reciter:first?.reciter??'@together',seconds:first?.seconds??row.totalSeconds??row.seconds,archived:!first}];
   }
   if(row.reciter!=='@together'&&!reciterIsAvailable(row.reciter))return [];
   return [reciters?{...row,reciters}:row];
  });
 }
 function checkRankOwner(){
  const {signedIn,userId}=counterSyncStatus();
  if(!signedIn||!userId){ownerCheck=null;return;}
  if(ownerCheck?.userId===userId)return;
  const check=ownerCheck={userId,allowed:ownerVerified()||ownerNeedsMfa()};
  if(!check.allowed)void verifyOwner().then(allowed=>{
   if(closed||ownerCheck!==check)return;
   check.allowed=allowed||ownerNeedsMfa();draw();
  }).catch(()=>{if(ownerCheck===check)ownerCheck=null;});
 }
 function liveScope(){const auth=counterSyncStatus(),registered=competitionOwn(),guest=auth.signedIn?null:guestCompetitionOwn(period);return(auth.signedIn?'account:'+auth.userId:'guest')+':'+(registered?.id||guest?.id||'none');}
 function requestFull(){if(closed||fullRequested)return;fullRequested=true;void Promise.resolve(refresh(true)).finally(()=>{fullRequested=false;});}
 function syncLive(){
  if(closed)return false;const day=new Date().toDateString(),key=period+':'+mode+':'+day+':'+liveScope()+':'+liveEpoch;if(key===liveKey)return false;
  stopLive?.();const midnight=!!liveDay&&liveDay!==day;liveDay=day;liveKey=key;
  if(midnight){rows=cachedCompetition(period,{mode})||[];loading=!rows.length;error=false;liveTotal.reset();liveRows.reset();sharedMotion.reset();}
  stopLive=watchCompetitionUpdates(period,{mode,getScope:liveScope,onUpdate:update=>{
   if(closed||liveKey!==key)return;const fresh=cachedCompetition(period,{mode}),roster=new Map((update.roster||[]).map(item=>[item.id,item]));
   if(fresh!==null){rows=fresh;loading=false;error=false;}else rows=rows.filter(row=>{const item=roster.get(row.id);return item&&item.mode===row.mode&&item.guest===!!row.guest;});
   draw();if(update.needsRefresh)requestFull();
  }});if(midnight)requestFull();return midnight;
 }
 function draw(){if(closed)return;syncLive();const preview=previewState(),shown=displayRows(preview),own=competitionOwn(),{signedIn:signed,userId}=counterSyncStatus(),count=visibleReciters().filter(r=>!r.variantOf).length,favorites=normalizeReciterFavorites(read(RECITER_FAVORITES_KEY,[]),RECITERS).length;
 // Keep the device's eligible radio line private and separate from each reciter.
 const radioSeconds=preview.eligible&&signed&&mode==='total'?Math.floor(preview.totals?.['@radio']||0):0;
 const confirmedTotal=competitionListeningTotal(period),confirmedOwn=rows.find(row=>row.id===preview.own?.id),shownOwn=shown.find(row=>row.id===preview.own?.id);
 if(shownOwn&&radioSeconds>0)shown[shown.indexOf(shownOwn)]={...shownOwn,radioSeconds};
 let target=liveTotal.sample(confirmedTotal,preview.totals,preview);
 // A detailed board and its aggregate come from the same response. Apply the
 // exact same self-only preview to both instead of independently rounding it.
 if(preview.eligible&&Number.isSafeInteger(confirmedTotal)&&confirmedOwn?.totalSeconds!==undefined&&shownOwn)target=confirmedTotal+Math.max(0,shownOwn.totalSeconds-confirmedOwn.totalSeconds);
 if(resetMotionOnDraw){sharedMotion.reset();if(!refreshing)resetMotionOnDraw=false;}
 const total=sharedMotion.sample(target,{server:competitionListeningTotal(period),key:(own?.id||'guest')+':'+period+':'+new Date().toDateString()+':'+signed+':'+own?.enabled+':'+own?.mode});
 const access={owner:!!(signed&&ownerCheck?.userId===userId&&ownerCheck?.allowed),ownId:signed?own?.id:null,
  viewerId:preview.eligible?preview.own.id:null,viewerGuest:!signed};
 const key=JSON.stringify({period,mode,busy,signed,hasRadio:radioSeconds>0||!!(shownOwn?.reciter==='@together'&&shownOwn.activeRadio&&shownOwn.listeningUntil>Date.now()),access,favorites,count,newCount:recentReciters(RECITERS).length,own:own?{id:own.id,mode:own.mode,enabled:own.enabled,notify:own.notify,period:own.period}:null,loading:loading&&!rows.length,error,rows:rows.map(({seconds,listeningUntil,togetherUntil,activeRadio,totalSeconds,reciters,...person})=>({...person,hasTotal:totalSeconds!==undefined,reciters:reciters?.map(item=>item.reciter)}))});
 if(key===renderKey){updateListeningSummary(host,total);updateCompetitionTimes(host,shown,mode);return;}renderKey=key;
 let html='<section class="quran-library quran-reciters-library rank-page competition-page">'+heading()+''+reciterFilterTabs(null,favorites,RECITERS)+"<nav class=\"reciter-top-tabs\" "+uiAttribute("rankingUi.tops",{},"aria-label")+"><a class=\"reciter-top-tab reciter-top-personal\" href=\"#quran?view=reciters&filter=my-top\"><span><strong>"+uiLeaf("rankingUi.myTop")+"</strong><small>"+uiLeaf("rankingUi.yourTime")+"</small></span></a><a class=\"reciter-top-tab reciter-top-global\" href=\"#quran?view=reciters&filter=salah-top\" aria-current=\"page\"><span><strong>"+uiLeaf("rankingUi.salahTop")+"</strong><small>"+uiLeaf("rankingUi.listeners")+"</small></span></a></nav>";
 html+='<div class="competition-heading"><p class="rank-intention" id="rank-intention" lang="ru" dir="ltr" translate="no" aria-live="off">'+RANK_INTENTION_PHRASES[Math.floor(Date.now()/15000)%RANK_INTENTION_PHRASES.length]+"</p></div><div class=\"reciter-period-tabs\" role=\"group\" "+uiAttribute("rankingUi.period",{},"aria-label")+">"+periods.map(([p,label])=>'<button type="button" data-competition-period="'+p+'" aria-pressed="'+(p===period)+'">'+uiLeaf(label)+'</button>').join('')+'</div>';
 html+=listeningSummaryMarkup(total);
 html+=loading&&!rows.length?"<p class=\"reciter-empty\">"+uiLeaf("rankingUi.loadingRanking")+"</p>":error&&!rows.length?"<p class=\"reciter-empty\">"+uiLeaf("rankingUi.rankingUnavailable")+"<button class=\"text-button\" id=\"competition-retry\">"+uiLeaf("rankingUi.retry")+"</button></p>":competitionMarkup(shown,access,mode,canSwitchMode());
 if(mode==='favorite'&&!rows.length)html+='<div class="competition-rating-actions">'+competitionScoreModeButton(mode)+'</div>';
 if(error&&rows.length)html+="<p class=\"muted competition-sync-note\">"+uiLeaf("rankingUi.lastLoaded")+"</p>";
 if(!signed)html+="<p class=\"muted competition-guest-note\">"+uiLeaf("rankingUi.guestHistory")+"</p><a class=\"text-button\" href=\"#account\">"+uiLeaf("rankingUi.signIn")+"</a>";
 else if(own){html+='<div class="competition-settings">'+(!own.enabled?"<p class=\"muted competition-explanation\">"+uiLeaf("rankingUi.creditDisabled")+"</p>":'')+(own.enabled?listenerPrivacyMarkup({allowJoin:false})+"<div class=\"rank-privacy-bar competition-notify-row\"><label class=\"switch-row\"><span>"+uiLeaf("rankingUi.notifyOvertaken")+"</span><input type=\"checkbox\" role=\"switch\" id=\"competition-notify\" "+uiAttribute("rankingUi.notifyOvertaken",{},"aria-label")+" "+(own.notify?'checked ':'')+(busy?'disabled':'')+'></label></div>':'')+'</div>';}
 html+="<button type=\"button\" class=\"competition-awards-link\" id=\"competition-awards\"><img src=\"./assets/icons/trophy.svg\" alt=\"\">"+uiLeaf("rankingUi.awardHistory")+"</button>";
 html+='</section>';const before=captureCompetitionLayout(host);host.innerHTML=html;bindCompetitionView(host,access,mode,selectedReciters,()=>{if(!canSwitchMode())return;mode=mode==='total'?'favorite':'total';const cached=cachedCompetition(period,{mode});rows=cached||[];loading=cached===null;error=false;draw();host.querySelector('[data-competition-score-mode]')?.focus({preventScroll:true});void refresh();});animateCompetitionChange(host,before);bindPopularConsent(host);
 host.querySelectorAll('[data-competition-period]').forEach(button=>button.onclick=()=>{if(period===button.dataset.competitionPeriod)return;period=button.dataset.competitionPeriod;if(!canSwitchMode())mode='total';selectedReciters.clear();write('competition-period',period);const cached=cachedCompetition(period,{mode});rows=cached||[];loading=cached===null;error=false;draw();resetMotionOnDraw=true;void refresh();});const retry=host.querySelector('#competition-retry');if(retry)retry.onclick=()=>void refresh(true);
 const awards=host.querySelector('#competition-awards');if(awards)awards.onclick=()=>void showAwardWinners({isActive:()=>!closed});
 const notify=host.querySelector('#competition-notify');if(notify)notify.onchange=()=>{const enabled=notify.checked;void act(async()=>{if(enabled)await connectCompetitionNotifications(period);else await saveCompetitionSettings({notify:false});});};
 }
 async function act(action){if(busy)return;busy=true;draw();try{await action();}catch(e){toast(rankingErrorMessage(e));}finally{busy=false;draw();}}
 async function refresh(force=false){if(closed||document.hidden)return;if(refreshing?.period===period&&refreshing.mode===mode)return refreshing.task;const selected=period,scoreMode=mode,token=++generation,entry={period:selected,mode:scoreMode,task:null};refreshing=entry;entry.task=(async()=>{try{const data=await loadCompetition(selected,{force,mode:scoreMode});if(closed||token!==generation)return;rows=data;loading=false;error=false;}catch{if(closed||token!==generation)return;loading=false;error=true;}finally{if(refreshing===entry)refreshing=null;}draw();})();return entry.task;}
 const privacyUpdate=()=>{stopLive?.();stopLive=null;liveKey='';liveEpoch++;clearCompetitionCache();liveTotal.reset();liveRows.reset();sharedMotion.reset();generation++;refreshing=null;const own=competitionOwn();if(own){rows=rows.filter(row=>row.id!==own.id);draw();}void refresh(true);};
 const ownUpdate=()=>{void refresh();},authUpdate=()=>{checkRankOwner();draw();void refreshCompetitionOwn().catch(()=>{});void refresh();},visible=()=>{resetMotionOnDraw=true;sharedMotion.reset();if(!document.hidden){checkRankOwner();void refresh(true);}};
 window.addEventListener('salah:listener-visibility',privacyUpdate);window.addEventListener('salah:competition-updated',ownUpdate);window.addEventListener('salah:guest-competition-updated',authUpdate);window.addEventListener('salah:popularity-updated',authUpdate);window.addEventListener('salah:counter-status',authUpdate);document.addEventListener('visibilitychange',visible);
 const progress=()=>{if(!closed&&!document.hidden)draw();};window.addEventListener('salah:personal-listening-progress',progress);
 const timer=setInterval(()=>void refresh(true),60000),phraseTimer=setInterval(()=>{const line=host.querySelector('#rank-intention');if(line&&!document.hidden)line.textContent=RANK_INTENTION_PHRASES[Math.floor(Date.now()/15000)%RANK_INTENTION_PHRASES.length];},15000);
 const presenceTimer=setInterval(()=>{if(!closed&&!document.hidden){if(syncLive())draw();else updateCompetitionTimes(host,displayRows(),mode);}},1000);
 const motionTimer=setInterval(()=>{if(!closed&&!document.hidden&&!resetMotionOnDraw)updateListeningSummary(host,sharedMotion.tick());},250);
 const offLanguage=subscribeLanguage(()=>{if(closed)return;translateUi(host);renderRankingTimes(host);translateListeningSummary(host);});
 rows=cachedCompetition(period,{mode})||[];loading=!rows.length;checkRankOwner();draw();resetMotionOnDraw=true;void refresh();void preloadCompetition();void refreshCompetitionOwn().catch(()=>{});
 return()=>{closed=true;stopLive?.();stopLive=null;liveKey='';offLanguage();generation++;clearInterval(timer);clearInterval(phraseTimer);clearInterval(motionTimer);clearInterval(presenceTimer);sharedMotion.reset();window.removeEventListener('salah:personal-listening-progress',progress);window.removeEventListener('salah:listener-visibility',privacyUpdate);window.removeEventListener('salah:competition-updated',ownUpdate);window.removeEventListener('salah:guest-competition-updated',authUpdate);window.removeEventListener('salah:popularity-updated',authUpdate);window.removeEventListener('salah:counter-status',authUpdate);document.removeEventListener('visibilitychange',visible);};
}
