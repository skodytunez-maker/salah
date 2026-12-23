import{mountQuickChoice,quickAccess,translateQuickAccess}from './quick-access.js';
import{configureNameLanguage}from './reciter-labels.js';
import{settingsSectionLabel}from './settings-section-label.js';
import{ADVANCED_SKY_AVAILABLE}from './sky-feature-policy.js';
import{initTeamPreviewAccess,teamPreviewVerified}from './team-preview-access.js';
import{t,translateUi,getLocale,getLanguage,subscribeLanguage}from './i18n.js';
import{words as khutbahWords}from './khutbah-labels.js';
import{fridayWindow,nearbyMosque}from './khutbah-time.js';
import{initializeInterfaceLanguage,languageSettingsMarkup,mountLanguageSettings}from './language-settings.js';
initializeInterfaceLanguage();
import{createTeamPreviewNews}from './team-preview-news.js';
import{initActivityPresence}from './activity-presence.js';
import{createHomeListeningNow}from './home-listening-now.js';
import{radioAdhan,radioReturnHref,mountHomeRadioEntry,showRadioListener,showRadioPreview,stopRadioPreview,studioIsPlaying}from './radio-preview.js';
import{mountLiveQuiz}from './radio-live.js';
let stopLiveQuiz=null;
let stopHomeRadioEntry=null,stopHomeVideoStories=null;
import{mountSettingsScreens}from './settings-screens.js';
let stopSettingsScreens=null,stopLanguageSettings=null,stopGlassSettings=null;
import{showAdmin}from './admin.js';
import{showLessonInvitation,stopStudentLesson,studentLessonBusy}from './lesson-route.js';
import{ownerLearningBusy,stopOwnerLearningPreview}from './owner-learning-frame.js';
import{ensureAudienceChoice,personalDataAllowed,showRestrictedFeature}from './audience.js';
await ensureAudienceChoice();
const errorReporter=createErrorReporter({version:APP_VERSION});
import{mountFinancialSupport}from './financial-support.js';
import{initFounderWelcome}from './founder-welcome.js';
import{initAwardCelebrations}from './award-celebration.js';
import{initLearningProgress}from './learning-progress.js';
import{applyApprovedReciters}from './approved-catalog.js';
import{RECITERS,configureReciterRollout,reciterIsAvailable,reciterPublicAt,visibleReciters}from './quran-reciters.js';
configureNameLanguage(getLanguage);
configureReciterRollout({isOwner:ownerCanPreviewReciters});
if(personalDataAllowed())await applyApprovedReciters(RECITERS);
import{showStaffCabinet,stopStaffCabinet,staffCabinetBusy}from './staff-cabinet.js';
import{createStaffMessageStatus}from './staff-message-status.js';
import{initStaffPush}from './staff-push.js';
import{initQuranListeningProgress}from './quran-listening-progress.js';
import{mountMenuAvatar,syncAvatarSession}from './account-avatar.js';
import{initTogether}from './listen-together.js';
import{initReciterPopularity,updateTogetherTime,personalListening,listeningCreditPaused}from './reciter-popularity.js';
import{initAppState}from './app-state.js';
import{initGuestRegistrationNudge}from './guest-registration-nudge.js';

import{quranPlayback}from './quran-session.js';
import{ruqyahPlayback}from './ruqyah-session.js';
import{initSoftDepth,mountSoftDepthSetting}from './soft-depth.js';
initSoftDepth();
import{initGlassInterface,mountGlassSettings}from './glass-settings.js';
initGlassInterface();
import{initHomeTheme,mountHomeTheme,mountHomeThemeNews}from './home-theme.js';
initHomeTheme();
import{initNativeSupportNotifications}from './native-support-push.js';

import{createErrorReporter,mountDiagnosticSetting}from './error-reporting.js';
import{createUserSupportStatus}from './user-support-status.js';
import{createOwnerSupportStatus}from './owner-support-status.js';
import{createSupportRpc}from './support-transport.js';
import{initEdgeBack}from './edge-back.js';
import{normalizeStandaloneLaunch,rememberStandaloneResume}from './app-start.js';
import{foregroundAudioBusy}from './audio-focus.js';
import{createNotificationInvite}from './notification-invite.js';
import{showSupport,stopSupport,refreshSupportAccess}from './support.js';
import{initAmbientAudio}from './ambient-audio.js';
import{mountAmbientSettings}from './ambient-settings.js';
import{initAccountPresence}from './account-presence.js';
import{initGuestPresence}from './guest-presence.js';
import{APP_VERSION,APP_CHANGES,APP_UPDATE_DATE,APP_UPDATED_AT,APP_ANNOUNCEMENT}from './app-release.js';
import{bindAppSharing,appSharingMarkup,createFriendInvite}from './app-sharing.js';
import{mountAccountReferrals,friendInviteActions}from './account-referrals.js';
const friendInvite=createFriendInvite({actions:content=>{
 const card=content.querySelector('.friend-invite-dialog');
 return friendInviteActions({readAccount:counterSyncStatus,visible:()=>card?.isConnected&&document.getElementById('modal')?.open&&currentRoute==='home'});
},canShow:()=>settings.onboarded&&personalDataAllowed()&&currentRoute==='home'&&!foregroundAudioBusy()&&!document.querySelector('.founder-welcome,.series-celebration')&&(hasSeenAnnouncement()||!releaseHighlightActive()),playback:quranPlayback});
import{showCounterAccount,initCounterAccounts,counterSyncStatus}from './counter-account.js';
import{initSeriesCelebration}from './series-celebration.js';
import{mountLandmarkSettings}from './landmark-settings.js';
import{openCityDialog}from './city-dialog.js';
import{analyticsSite,startAnalytics}from './analytics.js';
import{ownerVerified,verifiedOwnerId,verifyOwner,initOwnerAccess,accountAuthClient,ownerCanPreviewReciters,onReciterPreviewChange}from './owner-auth.js';
import{createOwnerReleaseCard}from './owner-release-card.js';
import{homeEvent}from './home-event.js';
import{createReminders}from './reminders.js';
import{initPortraitMode}from './orientation.js';
import{registerAppWorker,showAppRelease,finishAppUpdateTransition,isAppUpdateRestore,hasSeenAnnouncement,checkAppUpdate,nativeUpdateRuntime,updateStatusMessage}from './pwa-updates.js';
import{releaseHighlightActive}from './release-highlight.js';
import{travelHomeMarkup,bindTravelHome,mountTravelSettings,travelCitySelection}from './travel-mode.js';
import{mountCacheSettings}from './storage-cache.js';
import{mountPrayerOffline}from './prayer-offline-ui.js';
import{initAutomaticOffline}from './offline-auto.js';
import{mountOfflineAutoSetting}from './offline-auto-ui.js';
import{hijriForDay}from './hijri.js';
import{upcomingIslamicDates,remainingDaysLabel,remainingDaysMessage}from './calendar-occasions.js';
import{createBackup,validateBackup,restoreBackup}from './backup.js';
import{settings,updateSettings,history,markPrayer,read,write,storageAvailable,storageWarnings,storageNoticeKey}from './storage.js';
import{usesAlHakk,tyumenSource,prayers,methods,dateKey,addDays,cachedDays,loadMonth,timingsFor,asrInfo,nextPrayer,formatTime,countdown,bearing}from './prayers.js';
import{loadWeather,cachedWeather,weatherName,weatherFrame,weatherKey,WEATHER_REFRESH_INTERVAL,atmosphere,startScenePreview,startWeatherPreview}from './weather.js';
import{esc,toast,modal,closeModal,title,uiLeaf,uiAttribute,uiTextAttributes,uiMessage,setUiMessage,setUiAttribute}from './ui.js';
import{PrayerDisplay}from './prayer-display.js';
import{tahajjudFor,personalTime}from './tahajjud.js';
import{showKnowledge}from './knowledge.js';
import{preloadLearningCabinetLink}from './learning-cabinet-link.js';
import{mountQuranPlayer}from './quran-player-bar.js';
import{bindQiblaSwipe}from './home-swipe.js';
import{mountQibla,prepareQiblaAccess}from './qibla.js';
import{showLearning,stopLearning}from './learning.js';
import{showAdhkar,stopAdhkar,adhkarHomeCard,selectAdhkar,updateAdhkarPeriod}from './adhkar.js';
import{adhkarPeriod,canResumePreviousEvening}from './adhkar-period.js';
import{monthRows,createMonthFile}from './calendar-pdf.js';
import{syncNativePrayerWidget}from './native-widget.js';
const settingsIconPaths={
 stories:'<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l5.5-3.5Z"/>',
 language:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a17 17 0 0 1 0 18 17 17 0 0 1 0-18Z"/>',
 'support-salah':'<path d="M12 21S3 15 3 8a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 7-9 13-9 13Z"/>',
 account:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2Z"/>',
 qibla:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z"/>',
 settings:'<path d="M4 7h7m4 0h5M4 17h3m4 0h9M11 4v6M7 14v6"/>',
 support:'<path d="M20 11a8 8 0 1 0-15 4l-1 5 5-1a8 8 0 0 0 11-8Z"/><path d="M8 10h8m-8 4h5"/>',
 about:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/>',
 sahaba:'<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1m0-15c3-2 6-2 9-1v15c-3-1-6-1-9 1V5Z"/>',
 city:'<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
 landscape:'<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 7"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
 backup:'<path d="M5 3h12l3 3v14H4V3h1ZM8 3v6h8V3M8 20v-7h8v7"/>',
 refresh:'<path d="M20 7V3m0 4h-4M4 17v4m0-4h4M20 7a9 9 0 0 0-16 2m0 8a9 9 0 0 0 16-2"/>',
 sliders:'<path d="M4 7h7m4 0h5M4 17h3m4 0h9M11 4v6M7 14v6"/>',
 moon:'<path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18m-13 5h2m4 0h2"/>',
 play:'<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4Z"/>',
 rain:'<path d="M6 15a5 5 0 1 1 1-9 6 6 0 0 1 11 2 3.5 3.5 0 0 1 0 7M8 17l-1 3m6-3-1 3m6-3-1 3"/>',
 download:'<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',
 upload:'<path d="M12 15V3M8 7l4-4 4 4M4 16v5h16v-5"/>',
 phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4"/>',
 notes:'<path d="M14 3H5v18h14V8l-5-5Zm0 0v5h5M8 12h8m-8 4h6"/>',
 check:'<path d="m5 12 4 4L19 6"/>'
};
function settingsIcon(name){return '<svg class="settings-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+settingsIconPaths[name]+'</svg>';}
let historyPeriod='month',calendarMode='week',calendarStart=null,calendarRequestId=0;
let days=cachedDays(),weather=cachedWeather(),error='',errorKey='',loading=false,currentDay=dateKey(),currentRoute='',qiblaHandle=null,refreshId=0;
const routes=[['home','nav.home','⌂'],['knowledge','nav.knowledge','▧'],['quran','nav.quran','▤'],['adhkar','nav.adhkar','◌'],['more','nav.menu','⋯']];
let prayerDisplay='timetable',learningEntry=null,quranRenderedHash=null,umrahRenderedHash=null,umrahModule=null,umrahImport=null;
const app=document.getElementById('app');
window.addEventListener('salah:storage-notice',paintStorageNotice);
const homeListeningNow=createHomeListeningNow();
const staffMessageStatus=createStaffMessageStatus({getUserId:()=>counterSyncStatus().signedIn?counterSyncStatus().userId:null});
const userSupportStatus=createUserSupportStatus({getUserId:()=>counterSyncStatus().signedIn&&!ownerVerified()?counterSyncStatus().userId:null,getRpc:()=>createSupportRpc(accountAuthClient())});
const ownerSupportStatus=createOwnerSupportStatus({getOwnerId:verifiedOwnerId,getRpc:()=>createSupportRpc(accountAuthClient())});
normalizeStandaloneLaunch({locationObject:location,historyObject:window.history,isStandalone:navigator.standalone===true||window.matchMedia?.('(display-mode: standalone)').matches===true,isNative:window.Capacitor?.isNativePlatform?.()===true,navigationType:window.performance?.getEntriesByType?.('navigation')?.[0]?.type||'navigate',storageObject:window.sessionStorage});
rememberStandaloneResume({storageObject:window.sessionStorage,locationObject:location,documentObject:document,windowObject:window,isStandalone:navigator.standalone===true||window.matchMedia?.('(display-mode: standalone)').matches===true||window.Capacitor?.isNativePlatform?.()===true});
initEdgeBack(app,{reduced:()=>settings.motion||settings.transitions===false});
const topHeader=document.querySelector('.workspace>header'),locationControl=document.getElementById('location-button'),settingsControl=document.getElementById('settings-button');
function heardQuranDay(day){
 const data=personalListening(),total=Object.values(data.days?.[day]||{}).reduce((sum,value)=>sum+value,(data.extraDays||data.radioDays)?.[day]?.seconds||0);
 return total>=60?day:'';
}
const reminders=createReminders({radioAdhan,getSettings:()=>settings,updateSettings,onChange:()=>ensureTahajjudDays(),getContext:(today=dateKey())=>({today,days,quranMorning:true,heardDay:heardQuranDay(today),cityKey:JSON.stringify([settings.city?.latitude,settings.city?.longitude,settings.city?.timezone,settings.method,settings.school,settings.highLatitude,settings.tyumenTimeSource,settings.offsets,settings.tableOffsets,settings.mosque,settings.mosqueTimes]),timingsFor:day=>timingsFor(day,days)}),toast});
const notificationInvite=createNotificationInvite({getState:()=>({signedIn:counterSyncStatus().signedIn,city:settings.city,reminders:settings.reminders,push:reminders.invitationState()}),enable:()=>reminders.enableStandard({allowDisabled:true}),openSettings:()=>{location.hash='settings';}});
const ownerReleaseCard=createOwnerReleaseCard({getState:()=>({...counterSyncStatus(),ownerId:verifiedOwnerId(),active:currentRoute==='home'&&!document.hidden}),verify:()=>verifyOwner(),release:{version:APP_VERSION,date:APP_UPDATED_AT,label:APP_UPDATE_DATE,changes:APP_CHANGES},showRelease:showAppRelease,onVerified:id=>{if(!APP_CHANGES.length)return;const offer=()=>{if(!settings.onboarded||currentRoute!=='home'||location.hash.split('?')[0]!=='#home'||document.hidden||verifiedOwnerId()!==id||ownerReleaseCard.popupSeen(id))return;const sharedNews=APP_CHANGES.join('\n')===APP_ANNOUNCEMENT.changes.join('\n');if(sharedNews&&hasSeenAnnouncement()){ownerReleaseCard.markPopupSeen(id);return;}const dialog=document.getElementById('modal');if(dialog?.open){dialog.addEventListener('close',()=>setTimeout(offer,0),{once:true});return}ownerReleaseCard.markPopupSeen(id);showAppRelease(sharedNews?APP_ANNOUNCEMENT:{version:APP_VERSION,date:APP_UPDATED_AT,changes:APP_CHANGES},{acknowledgeAnnouncement:sharedNews,onClose:()=>ownerReleaseCard.acknowledge()})};setTimeout(offer,350)}});
const teamPreviewNews=createTeamPreviewNews({canShow:()=>settings.onboarded&&['home','more'].includes(currentRoute)&&!foregroundAudioBusy()&&!document.querySelector('.award-presentation,.series-celebration')});
if(personalDataAllowed())teamPreviewNews.start();
initPortraitMode();
mountQuranPlayer({onListReturnFailure:()=>errorReporter.queuePlayerNavigationFailure()});
// Compass permission is requested only when opening Qibla, never on ordinary app taps.
function nav(){
 const iconNames={home:'house',knowledge:'journal-bookmark',quran:'book',adhkar:'circle',more:'person'};
 const activeRoute=['learning','umrah'].includes(currentRoute)?'knowledge':['account','admin','staff','support','settings','about','sources','day','prayer','history','calendar','support-salah'].includes(currentRoute)?'more':currentRoute;
 // Keep the five links, their focus and their icons across route changes.
 // Language changes update their tagged labels in place.
 for(const id of ['desktop-nav','mobile-nav']){
  const target=document.getElementById(id);
  if(!target.firstElementChild){
   target.setAttribute('data-i18n-aria-label','nav.label');
   target.setAttribute('aria-label',t('nav.label'));
   target.innerHTML=routes.map(([key,name])=>'<a class="nav-item" href="#'+key+'"><span class="nav-symbol" aria-hidden="true"><img src="./assets/'+iconNames[key]+'.svg" alt=""></span><span data-i18n="'+name+'">'+esc(t(name))+'</span></a>').join('');
  }
  for(const link of target.children){
   const active=link.getAttribute('href')==='#'+activeRoute;
   if(active===link.classList.contains('active'))continue;
   link.classList.toggle('active',active);
   if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  }
 }
 const locationButton=document.getElementById('location-button'),label=settings.city?settings.city.name:t('home.chooseCity');
 if(locationButton.textContent!==label)locationButton.textContent=label;
 if(settings.city)locationButton.removeAttribute('data-i18n');
 else if(locationButton.getAttribute('data-i18n')!=='home.chooseCity')locationButton.setAttribute('data-i18n','home.chooseCity');
}
const hijriMonthKeys=['One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve'];
function publicDateMarkup(value,{zone='UTC',style='long'}={}){return '<span data-public-date="'+esc(value)+'" data-public-zone="'+esc(zone||'')+'" data-public-date-style="'+style+'">'+esc(publicDateText(value,zone,style))+'</span>'}
function publicDateText(value,zone,style){return new Intl.DateTimeFormat(getLocale(),{...(zone?{timeZone:zone}:{}),...(style==='short'?{dateStyle:'short',timeStyle:'short',hourCycle:'h23'}:{day:'numeric',month:'long',year:'numeric'})}).format(new Date(value))}
function publicHijriMarkup(day,month,year){const key=hijriMonthKeys[month-1];if(!key)return '';return '<span data-public-hijri-day="'+esc(day)+'" data-public-hijri-month="'+month+'" data-public-hijri-year="'+esc(year)+'">'+esc(t('hijriUi.date',{day,month:t('hijriUi.month'+key),year}))+'</span>'}
function publicPrayerAttribute(key,nameKey,attribute='aria-label'){return uiAttribute(key,{name:t(nameKey)},attribute)+' data-public-prayer-'+attribute+'="'+key+'" data-public-prayer-name="'+nameKey+'"'}
function updatePublicUi(){translateQuickAccess(getLanguage());for(const node of document.querySelectorAll('[data-public-date]'))node.textContent=publicDateText(node.dataset.publicDate,node.dataset.publicZone,node.dataset.publicDateStyle);for(const node of document.querySelectorAll('[data-public-hijri-day]')){const month=hijriMonthKeys[Number(node.dataset.publicHijriMonth)-1];if(month)node.textContent=t('hijriUi.date',{day:node.dataset.publicHijriDay,month:t('hijriUi.month'+month),year:node.dataset.publicHijriYear})}for(const node of document.querySelectorAll('[data-public-prayer-name]'))for(const attribute of ['aria-label','title']){const key=node.getAttribute('data-public-prayer-'+attribute);if(key)setUiAttribute(node,attribute,key,{name:t(node.dataset.publicPrayerName)})}for(const node of document.querySelectorAll('[data-public-weather-code]'))node.textContent=weatherName(Number(node.dataset.publicWeatherCode));const status=document.getElementById('weather-status');if(status)status.textContent=weatherLabel()}
subscribeLanguage(updatePublicUi);
function dateHeader(){const h=days[currentDay]?.hijri;return '<div class="date"><strong>'+ (h?publicHijriMarkup(h.day,h.month.number,h.year):'')+'</strong>'+publicDateMarkup(new Date().toISOString(),{zone:settings.city?.timezone||''})+'</div>'}
function schedule(){const times=timingsFor(currentDay,days),next=nextPrayer(Date.now(),currentDay,days);return '<div class="panel-head"><h2>'+uiLeaf('journalUi.todayPrayers')+'</h2><a class="text-button" href="#calendar">'+uiLeaf('menu.calendar')+'</a></div>'+prayers.map(([key])=>{const nameKey='home.'+key.toLowerCase();return '<div class="prayer-row '+(next?.key===key?'next':'')+'"><span class="name">'+uiLeaf(nameKey)+'</span><button class="schedule-time" data-time-toggle '+uiAttribute('journalUi.largeCountdown')+'><time>'+ (times?formatTime(times[key]):'—')+'</time></button><button class="mark '+(history[currentDay]?.[key]?'done':'')+'" data-mark="'+key+'" '+publicPrayerAttribute(history[currentDay]?.[key]?'journalUi.changeMark':'journalUi.addMark',nameKey)+'>'+(history[currentDay]?.[key]?'✓':'○')+'</button></div>'}).join('')+'<div class="sunrise"><span>'+uiLeaf('journalUi.sunriseNote')+'</span><time>'+(times?formatTime(times.Sunrise):'—')+'</time></div>'}
function dayPanel(){const count=prayers.filter(([k])=>history[currentDay]?.[k]).length;return '<section class="panel day"><div class="panel-head"><h2>'+uiLeaf('journalUi.today')+'</h2><span class="muted">'+uiLeaf('journalUi.todayMarks',{count})+'</span></div><div class="day-dots">'+prayers.map(([k])=>{const nameKey='home.'+k.toLowerCase();return '<div class="day-dot"><button class="day-mark '+(history[currentDay]?.[k]?'done':'')+'" data-day-mark="'+k+'" aria-pressed="'+Boolean(history[currentDay]?.[k])+'" '+publicPrayerAttribute(history[currentDay]?.[k]?'journalUi.doneLabel':'journalUi.unmarkedLabel',nameKey)+'>'+(history[currentDay]?.[k]?'✓':'○')+'</button>'+uiLeaf(nameKey)+'</div>'}).join('')+'</div><div class="progress"><span style="width:'+count*20+'%"></span></div><p class="muted" style="margin:17px 0 0">'+uiLeaf('journalUi.privateMarks')+'</p></section>'}
function hero(){const next=nextPrayer(Date.now(),currentDay,days);return '<section class="hero"><button class="time-toggle" data-time-toggle aria-expanded="'+(prayerDisplay==='focus')+'" '+uiAttribute(prayerDisplay==='focus'?'home.showDaySchedule':'journalUi.largeCountdown')+'><span class="eyebrow">'+uiLeaf('journalUi.nextPrayer')+'</span><span class="next-prayer-name" id="next-name">'+uiLeaf(next?'home.'+next.key.toLowerCase():settings.city?'home.schedule':'journalUi.yourCity')+'</span><span class="prayer-time" id="next-time">'+(next?formatTime(next.time):'—')+'</span><span class="countdown" id="countdown">'+(next?countdown(next.time-Date.now()):'— : — : —')+'</span><span class="hero-note" id="next-note">'+(next?'':uiLeaf(loading?'journalUi.loadingChecked':settings.city?'journalUi.unavailable':'journalUi.chooseCity'))+'</span><span class="toggle-hint">'+uiLeaf(prayerDisplay==='focus'?'journalUi.openScheduleHint':'journalUi.openCountdownHint')+'</span></button><div class="hero-bottom"><button class="weather-button" id="weather-status">'+esc(weatherLabel())+'</button><a href="#qibla" class="chip">◎ '+uiLeaf('menu.qibla')+'</a></div></section>'}
function weatherLabel(){if(!settings.weather)return t('weatherUi.off');if(weatherFrame(weather,Date.now()).fresh)return Math.round(weather.temperature_2m)+'° · '+weatherName(weather.weather_code);return t(weatherBusy?'weatherUi.refreshing':weather?'weatherUi.stale':'weatherUi.noFresh')}

function tahajjudEntry(now=Date.now(),chosenTime=''){const value=tahajjudFor(now,{previous:timingsFor(addDays(currentDay,-1),days),today:timingsFor(currentDay,days),next:timingsFor(addDays(currentDay,1),days)},chosenTime);return value?{...value,text:value.kind==='manual'?value.text:formatTime(value.time)}:null}
async function ensureTahajjudDays(){const id=refreshId,day=currentDay,previousDay=addDays(day,-1);if(!(settings.showTahajjud||settings.reminders?.tahajjud?.enabled||currentRoute==='radio')||!settings.city||days[previousDay])return;try{const fetched=await loadMonth(previousDay);if(id===refreshId&&day===currentDay)days={...days,...fetched}}catch{/* An absent adjacent date stays unavailable. */}}
function centralSurface(){const now=Date.now(),times=timingsFor(currentDay,days),next=homeEvent(now,nextPrayer(now,currentDay,days),times?.Sunrise,currentDay);return PrayerDisplay({mode:prayerDisplay,next,times,loading,hasCity:!!settings.city,asr:asrInfo(currentDay,days),nextAsr:next?asrInfo(next.day,days):null,tahajjud:settings.showTahajjud?{shown:true,...tahajjudEntry(now)}:null})}
function mountVideoStoriesOnHome(){
 const slot=document.getElementById('home-video-stories');
 stopHomeVideoStories?.();stopHomeVideoStories=null;
 void import('./video-stories.js').then(({mountHomeVideoStories})=>{
  if(slot?.isConnected&&currentRoute==='home')stopHomeVideoStories=mountHomeVideoStories(slot);
 }).catch(()=>{});
}
function updateFridayShortcut(now){
 const btn=document.getElementById('home-khutbah');
 if(!btn)return;
 const city=fridayWindow(now)&&nearbyMosque(settings.city);
 btn.hidden=!city||!personalDataAllowed();
 if(btn.hidden){btn.onclick=null;return;}
 const title=khutbahWords(getLanguage())[0];
 if(btn.textContent!==title)btn.textContent=title;
 if(btn.dataset.mosque!==city||!btn.onclick){
  btn.dataset.mosque=city;
  btn.onclick=()=>{if(personalDataAllowed())void import('./quran-broadcast.js').then(m=>{if(btn.isConnected&&!btn.hidden&&btn.dataset.mosque===city)m.openKhutbah(city);});};
 }
}
function home(){void preloadLearningCabinetLink(counterSyncStatus().signedIn?counterSyncStatus().userId:null);app.innerHTML='<div class="app-home-shell"><div class="home-prayer-center"><div class="app-home-top"><div class="app-home-brand">SALAH</div><span id="home-video-stories" class="home-video-stories" hidden></span><div class="home-status-row"><span id="home-radio-entry" class="home-radio-entry" hidden></span><div id="home-location-controls" class="home-location-controls"></div><span id="home-listening-now" class="home-listening-now" data-i18n-title="home.nowInSalah" title="'+esc(t('home.nowInSalah'))+'" hidden></span></div></div>'+travelHomeMarkup()+centralSurface()+quickAccess(getLanguage())+(prayerDisplay==='timetable'?'<div id="home-adhkar-suggestion"></div>':'')+'<button type="button" id="home-khutbah" hidden></button><div id="home-owner-update" hidden></div>'+(error?'<p class="error" role="status"'+(errorKey?' data-i18n="'+errorKey+'"':'')+'>'+esc(errorKey?t(errorKey):error)+'</p>':'')+(prayerDisplay==='timetable'?'<div id="home-notification-invite"></div>':'')+'</div></div>';stopHomeRadioEntry?.();stopHomeRadioEntry=mountHomeRadioEntry(document.getElementById('home-radio-entry'),{publicQuiz:personalDataAllowed()});homeListeningNow.mount(document.getElementById('home-listening-now'));mountVideoStoriesOnHome();updateFridayShortcut(Date.now());window.dispatchEvent?.(new Event('salah:together-home'));document.getElementById('home-location-controls').append(locationControl);notificationInvite.mount(document.getElementById('home-notification-invite'));ownerReleaseCard.mount(document.getElementById('home-owner-update'));bindMarks();bindTravelHome(app,travelHooks);bindQiblaSwipe(app.querySelector('.central-prayer.timetable'),()=>{prepareQiblaAccess();location.hash='qibla'})}
function dataNote(){const friday=new Intl.DateTimeFormat('en-US',{timeZone:settings.city?.timezone,weekday:'long'}).format(new Date())==='Friday';const juma=friday?'<section class="panel friday-card"><span class="eyebrow">ПЯТНИЦА</span><h3 style="margin-top:14px">Джума</h3><p class="muted">'+(settings.juma?'В вашей мечети: '+esc(settings.juma):'Уточните время в вашей мечети. В настройках можно сохранить его.')+'</p></section>':'';return juma+'<p class="muted" style="margin-top:22px">'+(usesAlHakk()?'<a href="'+esc(tyumenSource(currentDay,days).url)+'" target="_blank" rel="noopener">'+esc(tyumenSource(currentDay,days).label)+'</a> Аср: '+(Number(settings.school)===1?'ханафитский':'первое время · '+(asrInfo(currentDay,days)?.kind==='calculated'?'расчёт Aladhan':asrInfo(currentDay,days)?.label||'недоступно')+'')+'':settings.mosque?'Время вашей мечети · введено вручную':esc(methods[settings.method])+' · Аср: '+(Number(settings.school)===1?'ханафитский':'по трём другим имамам'))+'<a class="text-button" href="#settings">Настроить</a></p>'+(error?'<div class="error">'+esc(error)+' <button class="text-button" id="retry">Повторить</button></div>':'')}
function prayerPage(){historyPage()}
function togglePrayerView(event){
 const source=event.currentTarget;
 if(!app.contains(source)||source.dataset.switching)return;
 const animate=source.matches('.central-prayer')&&typeof source.animate==='function'&&
  !document.body.matches('.reduce-motion,.no-transitions')&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const previous=animate?app.querySelector('.app-home-top')?.getBoundingClientRect().top:null;
 prayerDisplay=prayerDisplay==='focus'?'timetable':'focus';
 render();
 const next=app.querySelector('.central-prayer');
 if(event.detail===0)next?.focus({preventScroll:true});
 if(!animate||!next)return;
 // Only one set of digits exists. Let the new view settle in place without moving the scene.
 const timing={duration:320,easing:'cubic-bezier(.27,.12,.27,1)'};
 const header=app.querySelector('.app-home-top');
 if(header&&Number.isFinite(previous)&&Math.abs(previous-header.getBoundingClientRect().top)>1)
  header.animate([{opacity:0},{opacity:1}],timing);
 const entrance=[{opacity:0,transform:'scale(.94)'},{opacity:1,transform:'scale(1)'}];
 app.querySelector('#home-adhkar-suggestion')?.animate(entrance,timing);
 const animation=next.animate(entrance,timing);
 next.dataset.switching='true';
 const unlock=()=>{delete next.dataset.switching;};
 animation.finished.then(unlock,unlock);
}
function bindMarks(){app.querySelectorAll('[data-day-mark]').forEach(b=>b.onclick=()=>{const key=b.dataset.dayMark;const saved=markPrayer(currentDay,key,history[currentDay]?.[key]?null:'done');render();if(!saved)toast(t('homeExtra.markSaveFailed'));if(saved&&settings.haptic)navigator.vibrate?.(12)});app.querySelectorAll('[data-adhkar-open]').forEach(a=>a.onclick=()=>selectAdhkar(a.dataset.adhkarOpen));app.querySelectorAll('[data-time-toggle]').forEach(b=>b.addEventListener('click',togglePrayerView));app.querySelector('#weather-status')?.addEventListener('click',weatherDialog);app.querySelectorAll('[data-mark]').forEach(b=>b.onclick=()=>markDialog(b.dataset.mark));app.querySelector('#retry')?.addEventListener('click',()=>refresh(true))}
function markDialog(key){const name=t('home.'+key.toLowerCase());modal('<div class="modal-head"><h2 data-i18n="home.'+key.toLowerCase()+'">'+esc(name)+'</h2><button class="icon-button" data-close data-i18n="common.close" data-i18n-aria-label="common.close" aria-label="'+esc(t('common.close'))+'">'+esc(t('common.close'))+'</button></div><p class="muted" data-i18n="homeExtra.personalMark">'+esc(t('homeExtra.personalMark'))+'</p><div class="button-row"><button class="button" data-value="ontime" data-i18n="homeExtra.markOnTime">'+esc(t('homeExtra.markOnTime'))+'</button><button class="button secondary" data-value="later" data-i18n="homeExtra.markLater">'+esc(t('homeExtra.markLater'))+'</button><button class="text-button" data-value="" data-i18n="homeExtra.markRemove">'+esc(t('homeExtra.markRemove'))+'</button></div>');document.querySelectorAll('[data-value]').forEach(b=>b.onclick=()=>{const saved=markPrayer(currentDay,key,b.dataset.value||null);closeModal();render();toast(saved?t('homeExtra.markSaved'):t('homeExtra.markSaveFailed'));if(settings.haptic)navigator.vibrate?.(12)})}
function pending(name,description){app.innerHTML=title(name)+'<section class="panel section"><span class="eyebrow">СЛЕДУЮЩИЙ ЭТАП SALAH</span><h2 style="margin-top:20px">'+description+'</h2><p class="muted">Этот раздел ещё не включён в первый релиз. Он появится после проверки религиозных текстов, источников и аудио.</p><p class="muted">Сейчас доступны время намаза, личные отметки, календарь, живая атмосфера и Кибла.</p><a class="button" href="#home">На главную</a></section>'}
function more(){
 const previousAdjr=app.querySelector('.ajr-menu-entry');
 const adjrFocus=previousAdjr?.contains(document.activeElement)?document.activeElement:null;
 const helperBadge="<span class=\"menu-helper-badge\" role=\"img\" aria-label=\"Помощник SALAH\" title=\"Помощник SALAH\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\"><defs><linearGradient id=\"salah-supporter-gold\" x1=\"0\" y1=\"0\" x2=\".7\" y2=\"1\"><stop stop-color=\"#fff0c9\"/><stop offset=\".44\" stop-color=\"#e8c884\"/><stop offset=\"1\" stop-color=\"#b99b5b\"/></linearGradient></defs><circle cx=\"16\" cy=\"16\" r=\"13.4\" fill=\"#162238\" stroke=\"url(#salah-supporter-gold)\" stroke-width=\"1.35\"/><circle cx=\"16\" cy=\"16\" r=\"10.7\" fill=\"none\" stroke=\"#e8ce97\" stroke-opacity=\".18\" stroke-width=\".65\"/><text x=\"16\" y=\"23\" text-anchor=\"middle\" font-family=\"Georgia,Times New Roman,serif\" font-size=\"22\" fill=\"url(#salah-supporter-gold)\">S</text></svg></span>";
 const signedIn=counterSyncStatus().signedIn,owner=ownerVerified(),nickname=counterSyncStatus().nickname,accountKey=signedIn?(nickname?null:'menu.account'):'menu.signIn',account=['account',signedIn?(nickname||t('menu.account')):t('menu.signIn'),signedIn?'':'menuExtra.accountNote',accountKey];
 app.innerHTML='<a class="menu-home-access" href="#home" data-i18n="common.backHome">'+esc(t('common.backHome'))+'</a>'+title(t('menu.title')).replace('<h1>','<h1 data-i18n="menu.title">')+'<section class="panel section">'+[account,['qibla',t('menu.qibla'),'menuExtra.qiblaNote','menu.qibla'],['calendar',t('menu.calendar'),'menuExtra.calendarNote','menu.calendar'],['settings',t('common.settings'),'menuExtra.settingsNote','common.settings'],['support',t(owner?'menu.supportOwner':'menu.supportUser'),'',owner?'menu.supportOwner':'menu.supportUser'],['support-salah','Поддержать SALAH','По желанию'],['about',t('menu.about'),'menuExtra.aboutNote','menu.about']].map(([r,n,s,key])=>'<a class="list-button'+(r==='account'?' account-entry'+(signedIn?' account-entry-compact':''):'')+'" href="#'+r+(r==='support'&&owner?'?owner=1':'')+'"><span class="menu-item-label">'+(r==='account'?'<span class="menu-avatar" data-menu-avatar>'+settingsIcon(r)+'</span>':settingsIcon(r))+(r==='account'?'<span class="menu-account-name"'+(key?' data-i18n="'+key+'"':'')+'>'+esc(n)+'</span>'+(signedIn&&owner?helperBadge:''):'<span'+(key?' data-i18n="'+key+'"':'')+'>'+esc(n)+'</span>')+'</span>'+(r==='support'?'<span class="support-state-dot" '+(owner?'data-owner-support-status':'data-user-support-status')+' hidden></span>':s?'<small'+(r==='support-salah'?'':' data-i18n="'+s+'"')+'>'+esc(r==='support-salah'?s:t(s))+'</small>':'')+'</a>'+(r==='account'&&!signedIn?appSharingMarkup():'')).join('')+'<button type="button" class="list-button menu-video-stories" id="menu-video-stories"><span class="menu-item-label">'+settingsIcon('stories')+'<span class="video-story-menu-icon" aria-hidden="true">▷</span><span data-i18n="videoStories.title">'+esc(t('videoStories.title'))+'</span></span></button></section>';

 const accountStatus=counterSyncStatus(),accountRow=app.querySelector('.account-entry');
 if(!accountStatus.signedIn)bindAppSharing(app);
 else if(accountStatus.userId&&accountRow?.parentElement){
  const {userId}=accountStatus;
  mountAccountReferrals(accountRow.parentElement,{userId,title:'referralUi.ajr',before:accountRow.nextSibling,previous:previousAdjr,
   isActive:()=>{const active=counterSyncStatus();return currentRoute==='more'&&active.signedIn&&active.userId===userId;}});
  if(adjrFocus?.isConnected)adjrFocus.focus({preventScroll:true});
 }
 mountMenuAvatar(app,accountStatus);
 const stories=app.querySelector('#menu-video-stories');
 stories.onclick=async()=>{try{const {showVideoStories}=await import('./video-stories.js');if(stories.isConnected&&currentRoute==='more')showVideoStories();}catch{if(stories.isConnected)toast(t('videoStories.loadFailed'));}};

}
window.addEventListener('salah:counter-status',()=>{syncAvatarSession(counterSyncStatus());if(currentRoute==='more'||currentRoute==='knowledge'&&app.querySelector('.knowledge-page')&&app.querySelector('.knowledge-page').dataset.learningUser!==(counterSyncStatus().signedIn?counterSyncStatus().userId:''))render();if(currentRoute==='home'){void preloadLearningCabinetLink(counterSyncStatus().signedIn?counterSyncStatus().userId:null);notificationInvite.refresh();ownerReleaseCard.refresh();}});
for(const name of ['salah:notification-status-changed','salah:settings-changed','storage'])window.addEventListener(name,()=>{if(currentRoute==='home')notificationInvite.refresh();});

let quranRouteModule=null,quranRouteImport=null,quranRouteEntry=null;
function stopQuran(){
 quranRouteEntry=null;
 quranRouteModule?.stopQuran();
}
function showQuran(container){
 if(quranRouteModule)return quranRouteModule.showQuran(container);
 const hash=location.hash;
 if(quranRouteEntry?.hash===hash&&quranRouteEntry.container===container)return;
 const entry={container,hash};
 quranRouteEntry=entry;
 const isCurrent=()=>quranRouteEntry===entry&&currentRoute==='quran'&&location.hash===hash&&container.isConnected;
 container.innerHTML='<section class="panel section"><h2>'+uiLeaf('nav.quran')+'</h2><p class="muted" role="status">'+uiLeaf('quranUi.libraryOpening')+'</p></section>';
 const importing=quranRouteImport??(quranRouteImport=import('./quran.js'));
 void importing.then(module=>{
  quranRouteModule=module;
  if(isCurrent()){
   quranRouteEntry=null;
   void module.showQuran(container);
  }
 },()=>{
  if(quranRouteImport===importing)quranRouteImport=null;
  if(!isCurrent())return;
  quranRouteEntry=null;
  container.innerHTML='<section class="panel section"><h2>'+uiLeaf('quranUi.textUnavailable')+'</h2><p class="muted">'+uiLeaf('quranUi.offlineTextHint')+'</p><button class="button" type="button" data-quran-retry>'+uiLeaf('common.retry')+'</button></section>';
  container.querySelector('[data-quran-retry]').onclick=()=>{
   if(currentRoute==='quran'&&location.hash===hash&&container.isConnected)showQuran(container);
  };
 });
}

function render({preserveSettingsForm=false}={}){if(!preserveSettingsForm){delete app.updateSkyAccess;stopGlassSettings?.();stopGlassSettings=null;stopLanguageSettings?.();stopLanguageSettings=null;stopSettingsScreens?.();stopSettingsScreens=null;}topHeader.append(locationControl,settingsControl);currentRoute=(location.hash.slice(1)||'home').split('?')[0];document.body.classList.toggle('home-page',currentRoute==='home');document.body.classList.toggle('settings-page',currentRoute==='settings');document.body.classList.toggle('menu-page',currentRoute==='more');document.body.classList.toggle('owner-page',currentRoute==='admin');document.body.classList.toggle('account-page',currentRoute==='account');document.body.classList.toggle('about-screen',['about','sources'].includes(currentRoute));document.body.classList.toggle('qibla-page-open',currentRoute==='qibla');const radioQuizRoute=currentRoute==='radio'&&location.hash==='#radio?quiz=live'&&personalDataAllowed();
if(!radioQuizRoute&&stopLiveQuiz){stopLiveQuiz();stopLiveQuiz=null;}
if(currentRoute!=='radio'||radioQuizRoute)stopRadioPreview({keepLive:personalDataAllowed()});if(currentRoute!=='home'){stopHomeRadioEntry?.();stopHomeRadioEntry=null;stopHomeVideoStories?.();stopHomeVideoStories=null;ownerReleaseCard.mount(null);homeListeningNow.mount(null);}if(currentRoute!=='qibla')stopCompass();if(currentRoute!=='lesson')stopStudentLesson();if(currentRoute!=='knowledge')stopOwnerLearningPreview();if(currentRoute!=='learning')stopLearning();if(currentRoute!=='quran')stopQuran();if(currentRoute!=='umrah'){umrahModule?.stopUmrah();umrahRenderedHash=null;}if(currentRoute!=='adhkar')stopAdhkar();if(currentRoute!=='support')stopSupport();if(!['staff','admin','account'].includes(currentRoute))stopStaffCabinet();if(!['admin','account'].includes(currentRoute)){app.ownerDispose?.();delete app.ownerDispose;}nav();if(!personalDataAllowed()&&['account','admin','staff','support','support-salah','lesson','radio'].includes(currentRoute)){showRestrictedFeature(app);return;}const footer=document.querySelector('.workspace>footer');footer.classList.add('author-footer');footer.innerHTML='<span class="author-brand">SALAH</span>';if(currentRoute==='home')home();else if(currentRoute==='prayer'||currentRoute==='day')prayerPage();else if(currentRoute==='knowledge')showKnowledge(app,{learningUserId:counterSyncStatus().signedIn?counterSyncStatus().userId:null,onStart:kind=>{learningEntry=kind;location.hash='learning'}});else if(radioQuizRoute){if(!app.querySelector('.rq-live')){stopLiveQuiz?.();stopLiveQuiz=mountLiveQuiz(app);}}else if(currentRoute==='radio'){if(!loading)void ensureTahajjudDays();const listener=location.hash==='#radio?listen=1'&&personalDataAllowed();if(!app.querySelector(listener?'.radio-listener':'.radio-preview:not(.radio-listener)'))void (listener?showRadioListener:showRadioPreview)(app,{allowBackground:personalDataAllowed,allowed:()=>personalDataAllowed()&&location.hash==='#radio?listen=1',readClock:()=>{const date=dateKey();const city=settings.city,yesterdayDate=addDays(date,-1),tomorrowDate=addDays(date,1);return {date,yesterdayDate,tomorrowDate,city:city?.name,zone:city?.timezone,place:[city?.latitude,city?.longitude],yesterday:city&&timingsFor(yesterdayDate,days),times:city&&timingsFor(date,days),tomorrow:city&&timingsFor(tomorrowDate,days),format:formatTime,reminders:settings.reminders,nativeAdhan:reminders.nativeAdhan()}}});}else if(currentRoute==='more')more();else if(currentRoute==='quran'){if(quranRenderedHash!==location.hash||!app.querySelector('.quran-reader,.quran-library,.mushaf-shell,.quran-recognition')){quranRenderedHash=location.hash;showQuran(app)}}else if(currentRoute==='umrah'){
 const requestedHash=location.hash;
 if(umrahRenderedHash!==requestedHash||!app.querySelector('.umrah-page')){
  umrahRenderedHash=requestedHash;app.innerHTML='<section class="umrah-page"><p role="status">Открываем урок Умры…</p></section>';
  const pending=umrahImport||(umrahImport=import('./umrah.js'));
  pending.then(module=>{umrahModule=module;if(currentRoute==='umrah'&&location.hash===requestedHash)return module.showUmrah(app)}).catch(()=>{umrahImport=null;if(currentRoute==='umrah'&&location.hash===requestedHash){umrahRenderedHash=null;app.innerHTML='<section class="umrah-page"><a href="#knowledge">‹ Знания</a><p>Не удалось открыть урок. Проверьте подключение или обновите SALAH.</p></section>'}});
 }
}else if(currentRoute==='adhkar')showAdhkar(app,adhkarPeriod(Date.now(),timingsFor(currentDay,days)),{resumeEvening:canResumePreviousEvening(Date.now(),timingsFor(currentDay,days))});else if(currentRoute==='learning'){const entry=learningEntry;learningEntry=null;showLearning(app,entry);}else if(currentRoute==='qibla')qibla();else if(currentRoute==='settings'){if(!preserveSettingsForm||!app.querySelector('#settings-form'))settingsPage();else updateSettingsSchedule()}else if(currentRoute==='history')historyPage();else if(currentRoute==='calendar')calendarPage();else if(currentRoute==='sources')sourcesPage();else if(currentRoute==='about')about();else if(currentRoute==='support-salah')mountFinancialSupport(app,{account:counterSyncStatus,client:accountAuthClient,previewCancellation:location.hash==='#support-salah?review=cancellation'});else if(currentRoute==='support'){if(!app.querySelector('#support-root')||app.dataset.supportHash!==location.hash)showSupport(app);}else if(currentRoute==='lesson')showLessonInvitation(app);else if(currentRoute==='account')showCounterAccount(app);else if(currentRoute==='staff'){if(!app.querySelector('.staff-cabinet'))void showStaffCabinet(app);}else if(currentRoute==='admin'){if(!ownerVerified()||!app.querySelector('.admin-intro'))void showAdmin(app,{errorReporter});}else {location.hash='home';return}document.getElementById('connection').hidden=navigator.onLine;paintStorageNotice();tick();teamPreviewNews.refresh();ownerSupportStatus.refresh({force:currentRoute==='more'});userSupportStatus.refresh({force:currentRoute==='more'});staffMessageStatus.refresh()}
function paintStorageNotice(){
 const key=!storageAvailable?storageNoticeKey:storageWarnings.length?'homeExtra.storageDamaged':'';
 const notice=app.querySelector('.storage-warning');
 if(!key){notice?.remove();return;}
 if(notice?.dataset.i18n===key)return;
 const node=notice||document.createElement('p');
 node.className='storage-warning';node.dataset.i18n=key;node.textContent=t(key);
 if(!notice)app.prepend(node);
}
function syncPrayerWidget(){if(typeof syncNativePrayerWidget!=='function')return Promise.resolve({status:'unavailable'});return syncNativePrayerWidget({city:settings.city,method:settings.method,school:settings.school,startDay:dateKey(),days,timingsFor,maxDays:7}).catch(()=>({status:'error'}))}
async function refresh(force=false,preserveSettingsForm=true){const paint=()=>render({preserveSettingsForm});const id=++refreshId;error='';errorKey='';if(!settings.city){days={};paint();syncPrayerWidget();return}loading=true;days=cachedDays();currentDay=dateKey();paint();try{let fetched=await loadMonth(currentDay,force);if(id!==refreshId)return;days=fetched;const tomorrow=addDays(currentDay,1);if(!days[tomorrow]){const nextMonth=await loadMonth(tomorrow);if(id!==refreshId)return;days=nextMonth}if(id!==refreshId)return;const timezone=days[currentDay]?.timezone;if(timezone&&timezone!==settings.city.timezone){updateSettings(travelCitySelection({...settings.city,timezone}));currentDay=dateKey();if(!days[currentDay]){const shifted=await loadMonth(currentDay);if(id!==refreshId)return;days=shifted}}await ensureTahajjudDays();if(id!==refreshId)return }catch(cause){if(id!==refreshId)return;errorKey=days[currentDay]?'homeExtra.cachedSchedule':cause.message?'':'homeExtra.scheduleFailed';error=errorKey?t(errorKey):cause.message}finally{if(id===refreshId){loading=false;paint();syncPrayerWidget()}}if(settings.weather&&!weatherBusy)refreshWeather()}
let lastTick=Date.now(),lastWeatherCheck=0,weatherRequestId=0,weatherBusy=false;
async function refreshWeather(force=false){
 if(weatherBusy)return false;
 let received=false;
 const id=++weatherRequestId,city=settings.city?{...settings.city}:null,key=weatherKey(city);
 lastWeatherCheck=Date.now();
 if(!settings.weather||!key){weather=null;weatherBusy=false;tick();return}
 weather=cachedWeather(city);weatherBusy=true;tick();
 try{const value=await loadWeather(city,{force});if(id===weatherRequestId&&settings.weather&&weatherKey(settings.city)===key){weather=value;received=Boolean(value)}}
 catch{if(id===weatherRequestId&&weatherKey(settings.city)===key)weather=cachedWeather(city)}
 finally{if(id===weatherRequestId){weatherBusy=false;tick()}}
 return received;
}
// Avoid resetting text nodes and translation attributes every second.
function setClockText(node,value){if(node.textContent!==value)node.textContent=value;}
function setClockKey(node,key){
 if(node.getAttribute('data-i18n')!==key){
  if(key===null)node.removeAttribute('data-i18n');else node.setAttribute('data-i18n',key);
 }
 setClockText(node,key===null?'':t(key));
}
function tick(){app.updateSkyAccess?.();const now=Date.now(),day=dateKey();reminders.tick(now);if(currentRoute==='home')updateFridayShortcut(now);if(day!==currentDay){currentDay=day;refresh();return}if(Math.abs(now-lastTick)>65000&&!loading){lastTick=now;refresh();return}lastTick=now;const period=adhkarPeriod(now,timingsFor(currentDay,days));if(currentRoute==='adhkar')updateAdhkarPeriod(period,{resumeEvening:canResumePreviousEvening(now,timingsFor(currentDay,days))});const suggestion=document.getElementById('home-adhkar-suggestion');if(suggestion){const html=adhkarHomeCard(period);if(suggestion.innerHTML!==html)suggestion.innerHTML=html;suggestion.hidden=!html}const next=nextPrayer(now,currentDay,days);const visibleNext=currentRoute==='home'?homeEvent(now,next,timingsFor(currentDay,days)?.Sunrise,currentDay):next;const el=document.getElementById('countdown');if(el&&visibleNext){el.textContent=countdown(visibleNext.time-now);const nextName=document.getElementById('next-name'),nextNameKey='home.'+visibleNext.key.toLowerCase();setClockKey(nextName,nextNameKey);setClockText(document.getElementById('next-time'),formatTime(visibleNext.time));setClockKey(document.getElementById('next-note'),null);const prefix=document.getElementById('next-prefix');if(prefix)setClockKey(prefix,visibleNext.key==='Sunrise'?null:'home.nextPrefix');const source=document.getElementById('next-source');if(source){const hide=!(visibleNext.key==='Asr'&&asrInfo(visibleNext.day,days)?.kind==='calculated');if(source.hidden!==hide)source.hidden=hide;}app.querySelectorAll('[data-prayer]').forEach(row=>row.classList.toggle('next',row.dataset.prayer===visibleNext.key&&visibleNext.day===currentDay))}const nightRow=app.querySelector('[data-prayer="Tahajjud"]');if(nightRow){const night=tahajjudEntry(now);nightRow.querySelector('time').textContent=night?.text||'—';if(night?.label){nightRow.removeAttribute('data-i18n-title');nightRow.title=night.label;}else{nightRow.setAttribute('data-i18n-title','home.noSavedCalculationData');nightRow.title=t('home.noSavedCalculationData');}}const w=document.getElementById('weather-status');if(w){if(w.hidden!==!settings.weather)w.hidden=!settings.weather;setClockText(w,weatherLabel());}atmosphere(now,days[currentDay]?{Fajr:Date.parse(days[currentDay].timings.Fajr),Sunrise:Date.parse(days[currentDay].timings.Sunrise),Maghrib:Date.parse(days[currentDay].timings.Maghrib)}:null,weather);if(settings.weather&&now-lastWeatherCheck>WEATHER_REFRESH_INTERVAL&&!weatherBusy)refreshWeather()}
const onboardingHighlights=['onboardingUi.chooseReciter','onboardingUi.resumeVerse','onboardingUi.dailyAdhkar'];
function welcomeFeatures(returning){
 if(!personalDataAllowed())return [...onboardingHighlights,'quranUi.mushafMadani','onboardingUi.liveWallpapers'];
 const tips=returning?['onboardingUi.resumeVerse','onboardingUi.dailyAdhkar','onboardingUi.ajrInvite']:onboardingHighlights;
 return ['onboardingUi.radioHome','onboardingUi.togetherInvite',...tips];
}
// A single feature tour per installation, independent of app updates and account changes.
const featureTourKey='onboarding-feature-tour-v2';
let onboardingHighlightsShown=false;
function onboarding(){showOnboarding(false)}
function featureLinks(returning){
 const saved=read('quran-last-position',null);
 const resume=Number.isInteger(saved?.surah)&&saved.surah>=1&&saved.surah<=114&&Number.isInteger(saved.ayah)&&saved.ayah>=1&&saved.ayah<=286;
 const publicMode=personalDataAllowed();
 const signed=returning&&publicMode&&counterSyncStatus().signedIn;
 const entries={
  radioHome:['teamUi.radioTitle','quranUi.broadcastLive','#radio?listen=1','M9 8a6 6 0 0 0 0 8m6-8a6 6 0 0 1 0 8M6 4a10 10 0 0 0 0 16M18 4a10 10 0 0 1 0 16M11 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0'],
  togetherInvite:['releaseUi.together627Title','videoStories.inviteTitle','together','M10 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8M2 20c0-7 15-7 15 0M16 5a4 4 0 0 1 0 7m2 3q4 1 4 5'],
  resumeVerse:['nav.quran',resume?'quranUi.resumeReading':'quranUi.surahs',resume?'#quran?surah='+saved.surah+'&ayah='+saved.ayah:'#quran','M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'],
  dailyAdhkar:['nav.adhkar','adhkarUi.periodIntro','#adhkar','M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1'],
  ajrInvite:['referralUi.ajr',signed?'shareExtra.inviteFriends':'rankingUi.signIn',signed?'#more':'#account','M12 4v16M4 12h16'],
  chooseReciter:['reciterUi.reciters','reciterUi.chooseVoice','#quran?view=reciters','M3 16v-4a9 9 0 1 1 18 0v4M3 13h4v7H5a2 2 0 0 1-2-2Zm18 0h-4v7h2a2 2 0 0 0 2-2Z'],
  mushafMadani:['quranUi.mushafTitle','quranUi.mushafMadani','#quran?view=mushaf','M5 3h14v18H5zM9 3v18m3-12 2-2 2 2-2 2z'],
  liveWallpapers:['onboardingUi.liveWallpapers','settings.appearance','#settings?section=appearance','M3 4h18v16H3ZM3 17l6-6 4 4 3-3 5 5M14 9h.1']
 };
 const sources={radioHome:'nav.home',togetherInvite:'teamUi.radioTitle',resumeVerse:'nav.quran',dailyAdhkar:'nav.adhkar',ajrInvite:'nav.menu',chooseReciter:'nav.quran',mushafMadani:'nav.quran',liveWallpapers:'settings.appearance'};
 const tips=welcomeFeatures(returning);
 const cards=tips.map((key,i)=>{
  const id=key.split('.')[1],[label,detail,route,d]=entries[id];
  const title=id==='resumeVerse'?detail:label;
  const explanation=returning&&id==='radioHome'?'releaseUi.radio627Text':key;
  const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
  const content=icon+'<strong>'+uiLeaf(title)+'</strong>';
  const action=returning?'<button type="button" class="feature-path" data-go="'+route+'"'+(id==='togetherInvite'?' data-together="radio"':'')+'>'+content+'</button>':'<span class="feature-path">'+content+'</span>';
  return '<li'+(i===0?'':' hidden')+'><div class="feature-example"><div class="feature-location">'+uiLeaf(sources[id])+'</div>'+action+'</div><p>'+uiLeaf(explanation)+'</p></li>';
 }).join('');
 const dots=tips.map((_,i)=>'<i'+(i===0?' class="current"':'')+'></i>').join('');
 return '<div class="feature-guide"><ul class="feature-paths'+(returning?'':' onboarding-highlights')+'" aria-live="polite" aria-atomic="true">'+cards+'</ul>'+
  '<div class="feature-steps"><button type="button" data-step="-1" '+uiAttribute('teamUi.previousCard')+' disabled>‹</button>'+
  '<div class="feature-progress"><span dir="ltr">1 / '+tips.length+'</span><div aria-hidden="true">'+dots+'</div></div>'+
  '<button type="button" data-step="1" '+uiAttribute('teamUi.nextCard')+'>'+uiLeaf('ownerUi.next')+' <b aria-hidden="true">›</b></button>'+
  (returning?'<button type="button" class="button" data-close hidden>'+uiLeaf('common.done')+'</button>':'')+'</div></div>';
}
let endFeatureVisit=null;
function featureVisit(index,total){
 endFeatureVisit?.();
 const bar=document.createElement('div');
 bar.className='feature-return';
 bar.innerHTML='<button type="button" data-resume-guide><b aria-hidden="true">‹</b> '+uiLeaf('onboardingUi.discover')+' <span dir="ltr">'+(index+1)+'/'+total+'</span></button><button type="button" '+uiAttribute('common.close')+'>×</button>';
 const origin=location.hash||'#home';
 const clear=()=>{bar.remove();window.removeEventListener('hashchange',back);endFeatureVisit=null;};
 const resume=()=>{clear();showOnboarding(true,true,index);};
 const back=()=>{
  if((location.hash||'#home')===origin&&!document.querySelector('dialog[open],[aria-modal="true"]:not([hidden]):not(dialog)'))resume();
 };
 bar.firstElementChild.onclick=resume;
 bar.lastElementChild.onclick=clear;
 endFeatureVisit=clear;
 window.addEventListener('hashchange',back);
 document.body.append(bar);
}
function bindFeatureGuide(root,initial){
 const list=root.querySelector('.feature-paths'),cards=Array.from(list.children);
 const prev=root.querySelector('[data-step="-1"]'),next=root.querySelector('[data-step="1"]'),done=root.querySelector('.feature-steps [data-close]');
 const count=root.querySelector('.feature-progress span'),dots=root.querySelectorAll('.feature-progress i');
 let index=0,gesture=null;
 function select(n){
  const step=Math.max(0,Math.min(n,cards.length-1)),last=step===cards.length-1;
  const focused=document.activeElement;
  cards.forEach((card,i)=>{card.hidden=i!==step;dots[i].classList.toggle('current',i===step)});
  count.textContent=(step+1)+' / '+cards.length;
  prev.disabled=step===0;
  next.disabled=last;
  if(done){next.hidden=last;done.hidden=!last}
  if((focused===next&&last)||(focused===prev&&!step)||focused===done||cards[index].contains(focused)){
   (last?done||prev:next).focus({preventScroll:true});
  }
  index=step;
 }
 prev.onclick=()=>select(index-1);
 next.onclick=()=>select(index+1);
 const rtl=()=>document.documentElement.dir==='rtl'?-1:1;
 root.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowRight','ArrowLeft'].includes(e.key))return;
  e.preventDefault();select(index+(e.key==='ArrowRight'?1:-1)*rtl());
 };
 root.addEventListener('touchstart',e=>{
  gesture=e.touches.length===1?e.touches[0]:null;
 },{passive:true});
 root.addEventListener('touchcancel',()=>{gesture=null});
 root.addEventListener('touchend',e=>{
  const start=gesture;gesture=null;
  if(!start||e.touches.length||!e.changedTouches.length)return;
  const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
  if(Math.abs(dx)<38||Math.abs(dx)<Math.abs(dy)*1.5)return;
  if(e.cancelable)e.preventDefault();
  select(index-Math.sign(dx)*rtl());
 },{passive:false});
 for(const button of list.querySelectorAll('[data-go]'))button.onclick=()=>{
  featureVisit(cards.indexOf(button.closest('li')),cards.length);
  followFeature(button);
 };
 select(initial);
}
function followFeature(button){
 const dest=button.dataset.go;
 closeModal();
 // The existing delegated Together handler owns sign-in, QR and consent.
 if(dest==='together')return;
 if(dest==='#more'){
  const expand=()=>{
   if(location.hash!=='#more'||!personalDataAllowed()||!counterSyncStatus().signedIn)return;
   const toggle=document.querySelector('#app [data-ajr-toggle]');
   if(toggle?.getAttribute('aria-expanded')==='false')toggle.click();
   toggle?.focus();
  };
  if(location.hash===dest)expand();
  else window.addEventListener('hashchange',expand,{once:true});
 }
 location.hash=dest;
}
function showOnboarding(returning,replay=false,initial=0){
 const showHighlights=replay||!onboardingHighlightsShown&&read(featureTourKey,false)!==true;
 if(returning&&!showHighlights)return;
 endFeatureVisit?.();
 const highlights=showHighlights?featureLinks(returning):'';
 const footer=returning?'':
  '<div class="welcome-theme" data-home-choice><strong id="theme-news-heading">'+uiLeaf('settingsExtra.homeTheme')+'</strong></div>'+
  '<p class="muted">'+uiLeaf('onboardingUi.note')+'</p><button class="button" id="begin">'+uiLeaf('onboardingUi.chooseCity')+'</button>';
 modal('<section class="salah-onboarding"><div class="modal-head"><div><span class="eyebrow">'+uiLeaf(returning?'onboardingUi.discover':'onboardingUi.welcome')+'</span><h2>SALAH</h2></div><button class="icon-button" data-close '+uiAttribute('common.close')+'>×</button></div>'+highlights+footer+'</section>');
 const guide=document.getElementById('modal')?.querySelector('.feature-guide');
 if(guide)bindFeatureGuide(guide,initial);
 if(showHighlights&&!replay){onboardingHighlightsShown=true;write(featureTourKey,true);}
 if(!returning){
  const picker=document.getElementById('modal')?.querySelector('.welcome-theme');
  if(picker)mountHomeThemeNews(picker);
  document.getElementById('begin').onclick=cityDialog;
 }
}
function initReturningWelcome(){
 if(!settings.onboarded||read(featureTourKey,false)===true)return;
 let timer;
 const home=()=>settings.onboarded&&currentRoute==='home'&&(!location.hash||location.hash==='#home')&&!document.hidden;
 const cancel=()=>{clearTimeout(timer);timer=undefined;};
 const listeners=[
  [window,'hashchange',schedule],[document,'visibilitychange',schedule],[document,'close',schedule],
  [document,'pointerdown',cancel],[document,'keydown',cancel],[window,'scroll',cancel]
 ];
 function schedule(){
  cancel();
  if(home())timer=setTimeout(offer,1200);
 }
 function offer(){
  if(!home()||foregroundAudioBusy()||window.scrollY>0||
   document.querySelector('dialog[open],[aria-modal="true"]:not([hidden]):not(dialog),.audience-gate,#quran-global-player.is-expanded,.founder-welcome,.award-presentation,.series-celebration,.lt-chip:not([hidden]),.salah-update-leaving,.salah-update-restoring')||
   document.activeElement?.matches('input,textarea,select,[contenteditable="true"]'))return;
  for(const [target,event,handler] of listeners)target.removeEventListener(event,handler,true);
  showOnboarding(true);
 }
 for(const [target,event,handler] of listeners)target.addEventListener(event,handler,true);
 schedule();
}
const travelHooks={onBeforeChange(){reminders.reset();calendarRequestId++;days={};weatherRequestId++;weatherBusy=false;weather=null;lastWeatherCheck=0;},onChange({cityChanged}){if(cityChanged)refresh(false,false);else if(currentRoute==='home')home();}};
function cityDialog(){openCityDialog(settings.city,selectCity)}
function selectCity(city){reminders.reset();calendarRequestId++;const saved=updateSettings({...travelCitySelection(city),onboarded:true});if(!saved){toast(t('cityUi.saveFailed'));return}closeModal();days={};weatherRequestId++;weatherBusy=false;weather=null;lastWeatherCheck=0;refresh(false,false);if(!settings.onboarded)onboarding();location.hash='settings';toast(t('cityUi.saved'))}
// Long presses belong to the app. Keep the system editor for typing,
// selection handles, password autofill and paste in editable fields.
function protectInterface(event){
 const target=event.target?.nodeType===3?event.target.parentElement:event.target;
 if(!target?.closest||target.isContentEditable||target.closest('input,textarea,select,[contenteditable=""],[contenteditable="true"],[contenteditable="plaintext-only"],audio,video'))return;
 if(event.type==='contextmenu'&&event.pointerType!=='touch'&&!event.sourceCapabilities?.firesTouchEvents&&
    !window.matchMedia?.('(pointer:coarse)').matches)return;
 event.preventDefault();
}
document.addEventListener('selectstart',protectInterface,true);
document.addEventListener('contextmenu',protectInterface,true);
document.addEventListener('click',event=>{const link=event.target.closest?.('a[href]');if(link?.getAttribute('href')==='#qibla')prepareQiblaAccess();if(link?.classList?.contains('competition-radio-link'))link.setAttribute('href',radioReturnHref());},true);
let committedRouteHash=location.hash;window.addEventListener('salah:route-history',()=>{committedRouteHash=location.hash;});
let visibleReciterCount=visibleReciters().length;
function refreshReciterAvailability(){
 const count=visibleReciters().length;
 const reciter=quranPlayback.state.reciter;
 if(reciter&&!reciterIsAvailable(reciter))quranPlayback.stop();
 if(count===visibleReciterCount||document.hidden)return;
 if(count>visibleReciterCount&&currentRoute==='quran'&&document.activeElement?.id==='reciter-search')return;
 visibleReciterCount=count;
 if(currentRoute==='quran'&&!document.hidden)render();
}
window.setInterval(()=>{if(!document.hidden)refreshReciterAvailability();},15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshReciterAvailability();});
window.addEventListener('hashchange',()=>{if((staffCabinetBusy()||studentLessonBusy())&&location.hash!==committedRouteHash&&!window.confirm('Перейти в другой раздел без сохранения изменений?')){history.replaceState(history.state,'',committedRouteHash);return;}committedRouteHash=location.hash;if(currentRoute==='admin'&&app.ownerHandleRoute?.(location.hash))return;if(currentRoute==='settings'&&app.settingsHandleRoute?.(location.hash))return;if(currentRoute==='qibla')stopCompass();render();window.scrollTo({top:0,behavior:'instant'})});window.addEventListener('online',()=>refresh());window.addEventListener('offline',()=>render({preserveSettingsForm:true}));let tickTimer=null;const resumeTicks=()=>{if(tickTimer!==null)clearInterval(tickTimer);tickTimer=null;if(document.hidden){atmosphere(Date.now(),null,null);return}if(settings.weather&&!weatherBusy&&Date.now()-lastWeatherCheck>=60000)refreshWeather(true);tick();tickTimer=setInterval(tick,1000)};document.addEventListener('visibilitychange',resumeTicks);document.getElementById('location-button').onclick=cityDialog;document.getElementById('settings-button').onclick=()=>location.hash='settings';resumeTicks();refresh();finishAppUpdateTransition();friendInvite.start();initReturningWelcome();if(!settings.onboarded&&currentRoute==='home')setTimeout(()=>{if(!settings.onboarded&&currentRoute==='home')onboarding()},500);registerAppWorker({toast,canShowRelease:()=>settings.onboarded,canApplyUpdate:()=>!staffCabinetBusy()&&!foregroundAudioBusy()&&!ownerLearningBusy()&&!studentLessonBusy(),canAutoUpdate:()=>!staffCabinetBusy()&&settings.onboarded&&!['support','staff','lesson','radio'].includes(currentRoute)&&!app.querySelector('.staff-cabinet,.adhkar-shell,.dhikr-list-shell,.lesson-complete,.dua-reader,.quran-reader,.lesson-content,.quran-recognition,.alphabet-page,[data-cache-clearing],[data-prayer-offline-busy],.owner-learning-shell')&&counterSyncStatus().status!=='saving'&&!foregroundAudioBusy()&&!ownerLearningBusy()});initAmbientAudio();if(personalDataAllowed()){startAnalytics();initCounterAccounts({onSlowCodeRequest:()=>errorReporter.queueSlowCodeRequest()});initAccountPresence();initActivityPresence({playback:quranPlayback});initGuestPresence();initLearningProgress({getAccount:counterSyncStatus});}if(personalDataAllowed())initStaffPush({getUserId:()=>counterSyncStatus().signedIn?counterSyncStatus().userId:null});const together=initTogether({playback:quranPlayback,ruqyah:ruqyahPlayback,getAccount:counterSyncStatus,getClient:accountAuthClient,credit:updateTogetherTime});initReciterPopularity({playback:quranPlayback,ruqyah:ruqyahPlayback,onMeasured:together.measured,getAccount:counterSyncStatus,getClient:accountAuthClient});initAppState({playback:quranPlayback,getAccount:counterSyncStatus,getClient:accountAuthClient,getCreditPaused:listeningCreditPaused});initGuestRegistrationNudge({getAccount:counterSyncStatus,getListeningSeconds:()=>personalListening().totalSeconds,canShow:()=>settings.onboarded&&currentRoute==='quran'});initQuranListeningProgress({playback:quranPlayback,getAccount:counterSyncStatus,restoreAfterUpdate:isAppUpdateRestore});initSeriesCelebration({getAccount:counterSyncStatus});if(personalDataAllowed())initFounderWelcome({getAccount:counterSyncStatus,getClient:accountAuthClient,canShow:()=>!foregroundAudioBusy()&&!document.querySelector('.award-presentation,.series-celebration'),isReduced:()=>settings.motion||settings.transitions===false||matchMedia('(prefers-reduced-motion: reduce)').matches,playback:quranPlayback});if(personalDataAllowed())initAwardCelebrations({getAccount:counterSyncStatus,canShow:()=>settings.onboarded&&!foregroundAudioBusy()&&(hasSeenAnnouncement()||!releaseHighlightActive()),playback:quranPlayback});if(personalDataAllowed()){onReciterPreviewChange(refreshReciterAvailability);initOwnerAccess(()=>{app.updateSkyAccess?.({ownerChanged:true});if(currentRoute==='home'||currentRoute==='settings')tick();ownerReleaseCard.refresh();ownerSupportStatus.refresh({force:true});userSupportStatus.refresh({force:true});if(currentRoute==='support'){refreshSupportAccess(app)}else if(currentRoute==='more'||currentRoute==='admin'||currentRoute==='knowledge')render()},{keepPreviewActive:()=>{const at=reciterPublicAt(quranPlayback.state.reciter);return at!==null&&Date.now()<at;}});}
if(personalDataAllowed())initTeamPreviewAccess({getAccount:counterSyncStatus,isStudioPlaying:studioIsPlaying,onChange:()=>{if(['knowledge','more'].includes(currentRoute))render();else if(currentRoute==='radio'&&location.hash!=='#radio?listen=1'&&location.hash!=='#radio?quiz=live'&&app.querySelector(teamPreviewVerified()?'[data-radio-retry]':'.radio-preview:not(.radio-listener)')){if(!teamPreviewVerified())stopRadioPreview();render();}teamPreviewNews.refresh();}});

document.addEventListener('visibilitychange',()=>{if(currentRoute==='home')ownerReleaseCard.refresh({retry:!document.hidden});});
window.addEventListener('online',()=>{if(currentRoute==='home')ownerReleaseCard.refresh({retry:true});});

function updateSettingsSchedule(){
 const times=timingsFor(dateKey(),days);
 app.querySelectorAll('[data-offset-time]').forEach(el=>{el.textContent=formatTime(times?.[el.dataset.offsetTime])});
 const city=document.querySelector('#change-city span');if(city){city.textContent=settings.city?.name||t('travelUi.chooseCity');if(settings.city)city.removeAttribute('data-i18n');else city.setAttribute('data-i18n','travelUi.chooseCity');}
}
function prayerOffsetValues(){return usesAlHakk()?settings.tableOffsets:settings.offsets}
function savePrayerOffset(key,value){
 if(!Number.isInteger(value)||Math.abs(value)>60)return;
 const day=dateKey(),before=timingsFor(day,days)?.[key],field=usesAlHakk()?'tableOffsets':'offsets';
 const saved=updateSettings({[field]:{[key]:value}});if(!saved){toast(t('settingsExtra.offsetSaveFailed'));return}
 reminders.reset();calendarRequestId++;
 const after=timingsFor(day,days)?.[key],name=prayers.some(([k])=>k===key)?t('home.'+key.toLowerCase()):key;
 const time=app.querySelector('[data-offset-time="'+key+'"]');if(time)time.textContent=formatTime(after);
 toast(Number.isFinite(after)?t('settingsExtra.offsetChanged',{name,before:formatTime(before),after:formatTime(after)}):t('settingsExtra.offsetSavedPending'));
 refresh(false,true);
}
function tyumenSourceSettings(){if(!usesAlHakk())return '';const value=settings.tyumenTimeSource;return '<div class="field settings-city-field"><label for="tyumen-time-source">'+settingsSectionLabel('source','<span data-i18n="settingsExtra.source">'+esc(t('settingsExtra.source'))+'</span>')+'</label><select id="tyumen-time-source">'+(value==='auto'?'<option data-i18n="settingsExtra.sourceAuto" value="auto" selected>'+esc(t('settingsExtra.sourceAuto'))+'</option>':'')+[['calendar','settingsExtra.sourceCalendar'],['al-hakk','settingsExtra.sourceAlHakk']].map(([id,key])=>'<option data-i18n="'+key+'" value="'+id+'" '+(value===id?'selected':'')+'>'+esc(t(key))+'</option>').join('')+'</select></div>'}
function updateSettingsTranslations(){if(!app.querySelector('#settings-form'))return;const labelKeys={less:'settingsExtra.offsetLess',more:'settingsExtra.offsetMore',input:'settingsExtra.offsetLabel'};for(const element of app.querySelectorAll('[data-offset-label]'))element.setAttribute('aria-label',t(labelKeys[element.dataset.offsetLabel],{name:t('home.'+element.dataset.offsetPrayer.toLowerCase())}));const date=app.querySelector('.app-release-date time');if(date){const source=new Date(date.getAttribute('datetime'));if(Number.isFinite(+source))date.textContent=new Intl.DateTimeFormat(getLocale(),{dateStyle:'long',timeZone:'UTC'}).format(source);}const city=app.querySelector('#change-city span');if(city){if(settings.city){city.removeAttribute('data-i18n');city.textContent=settings.city.name;}else{city.setAttribute('data-i18n','travelUi.chooseCity');city.textContent=t('travelUi.chooseCity');}}}
subscribeLanguage(updateSettingsTranslations);
function settingsPage(){const canUseAdvancedSky=()=>ADVANCED_SKY_AVAILABLE===true||(typeof ownerVerified==='function'&&ownerVerified());app.innerHTML=''+title(t('common.settings')).replace('<h1>','<h1 data-i18n="common.settings">')+'<form id="settings-form"><div class="settings-grid"><details class="panel settings-group" data-settings-section="city"><summary><span class="settings-label">'+settingsIcon('city')+'<span data-i18n="settings.city">'+esc(t('settings.city'))+'</span></span></summary><div class="settings-group-body"><button type="button" class="button secondary settings-city-select" id="change-city">'+settingsIcon('city')+'<span>'+esc(settings.city?.name||t('travelUi.chooseCity'))+'</span></button><div id="travel-mode-settings"></div>'+tyumenSourceSettings()+'<div class="field settings-city-field" '+(usesAlHakk()?'hidden':'')+'><label for="method">'+settingsSectionLabel('source','<span data-i18n="settingsExtra.method">'+esc(t('settingsExtra.method'))+'</span>')+'</label><select id="method">'+Object.entries(methods).map(([id,n])=>'<option value="'+id+'" '+(Number(settings.method)===Number(id)?'selected':'')+'>'+n+'</option>').join('')+'</select></div><div class="field settings-city-field"><label for="school">'+settingsSectionLabel('asr','<span data-i18n="settingsExtra.school">'+esc(t('settingsExtra.school'))+'</span>')+'</label><select id="school"><option value="0" '+(Number(settings.school)===0?'selected':'')+' data-i18n="settingsExtra.schoolStandard">'+esc(t('settingsExtra.schoolStandard'))+'</option><option value="1" '+(Number(settings.school)===1?'selected':'')+' data-i18n="settingsExtra.schoolHanafi">'+esc(t('settingsExtra.schoolHanafi'))+'</option></select></div><details class="settings-extra settings-subsection"><summary>'+settingsSectionLabel('calculation','<span data-i18n="settingsExtra.calculationExtra">'+esc(t('settingsExtra.calculationExtra'))+'</span>')+'</summary><h3 class="prayer-offset-heading" data-i18n="settingsExtra.offsets">'+esc(t('settingsExtra.offsets'))+'</h3><div class="prayer-offsets">'+prayers.map(([k,n])=>'<div class="prayer-offset-row"><label data-i18n="home.'+k.toLowerCase()+'" for="offset-'+k+'">'+esc(t('home.'+k.toLowerCase()))+'</label><span class="prayer-offset-time" data-offset-time="'+k+'">'+esc(formatTime(timingsFor(dateKey(),days)?.[k]))+'</span><div class="prayer-offset-stepper"><button type="button" data-offset-step="-1" data-offset-prayer="'+k+'" data-offset-label="less" aria-label="'+esc(t('settingsExtra.offsetLess',{name:t('home.'+k.toLowerCase())}))+'">−</button><input id="offset-'+k+'" type="number" min="-60" max="60" step="1" value="'+Number(prayerOffsetValues()[k]||0)+'" data-offset-label="input" data-offset-prayer="'+k+'" aria-label="'+esc(t('settingsExtra.offsetLabel',{name:t('home.'+k.toLowerCase())}))+'"><button type="button" data-offset-step="1" data-offset-prayer="'+k+'" data-offset-label="more" aria-label="'+esc(t('settingsExtra.offsetMore',{name:t('home.'+k.toLowerCase())}))+'">+</button></div></div>').join('')+'</div><p class="muted prayer-offset-note" data-i18n="settingsExtra.offsetNote">'+esc(t('settingsExtra.offsetNote'))+'</p></details><details class="settings-extra settings-subsection"><summary>'+settingsSectionLabel('moon','<span data-i18n="settingsExtra.tahajjud">'+esc(t('settingsExtra.tahajjud'))+'</span>')+'</summary><label class="switch-row" for="show-tahajjud"><span data-i18n="settingsExtra.showInSchedule">'+esc(t('settingsExtra.showInSchedule'))+'</span><input id="show-tahajjud" type="checkbox" '+(settings.showTahajjud?'checked':'')+'></label><div id="tahajjud-reminder-settings"></div><p class="muted" data-i18n="settingsExtra.tahajjudNote">'+esc(t('settingsExtra.tahajjudNote'))+'</p></details></div></details><details class="panel settings-group" data-settings-section="appearance"><summary><span class="settings-label">'+settingsIcon('landscape')+'<span data-i18n="settings.appearance">'+esc(t('settings.appearance'))+'</span></span></summary><div class="settings-group-body"><div id="home-theme-setting"></div><div class="field"><span class="background-mode-label" data-i18n="settingsExtra.wallpapers">'+esc(t('settingsExtra.wallpapers'))+'</span><div class="wallpaper-picker-tile"><button type="button" class="wallpaper-picker-face" id="wallpaper-toggle" aria-expanded="false" aria-controls="wallpaper-picker"><img src="./assets/landmark.svg" alt="" loading="lazy"><span data-i18n="settingsExtra.wallpapers">'+esc(t('settingsExtra.wallpapers'))+'</span></button><details class="landmark-cities" id="wallpaper-picker"><summary><span id="wallpaper-name"></span></summary><label class="sr-only" for="wallpaper-select" data-i18n="settingsExtra.chooseWallpaper">'+esc(t('settingsExtra.chooseWallpaper'))+'</label><select id="wallpaper-select" data-i18n-aria-label="settingsExtra.chooseWallpaper" aria-label="'+esc(t('settingsExtra.chooseWallpaper'))+'"></select><p id="landmark-status" class="landmark-status" role="status" hidden></p></details></div></div><div class="field"><span class="background-mode-label" id="background-mode-label" data-i18n="settingsExtra.homeBackground">'+esc(t('settingsExtra.homeBackground'))+'</span><div class="background-mode-buttons" id="background-mode" role="group" aria-labelledby="background-mode-label">'+[['light','settingsExtra.day','sun'],['dark','settingsExtra.night','moon-stars'],['auto','settingsExtra.transition','clock']].map(([value,label,icon])=>'<button type="button" data-background-mode="'+value+'" aria-pressed="'+(settings.backgroundMode===value)+'"><img src="./assets/'+icon+'.svg" alt="" aria-hidden="true"><span data-i18n="'+label+'">'+esc(t(label))+'</span></button>').join('')+'</div></div>'+'<label class="switch-row" for="live-sky"'+(canUseAdvancedSky()?'':' hidden style="display:none"')+'>'+settingsSectionLabel('sky','<span data-i18n="settingsExtra.liveSky">'+esc(t('settingsExtra.liveSky'))+'</span>')+'<input id="live-sky" type="checkbox" '+(settings.liveSky?'checked':'')+'></label>'+[['transitions','settingsExtra.transitions','transitions'],['weather','settingsExtra.weather','weather'],['weatherAnimation','settingsExtra.weatherAnimation','animation'],['motion','settingsExtra.motion','motion'],['haptic','settingsExtra.haptic','haptic']].map(([k,n,icon])=>'<label class="switch-row" for="'+k+'"'+''+'>'+settingsSectionLabel(icon,'<span data-i18n="'+n+'">'+esc(t(n))+'</span>')+'<input id="'+k+'" type="checkbox" '+(settings[k]?'checked':'')+'></label>').join('')+'<button type="button" class="weather-settings-status" id="weather-status" '+(settings.weather?'':'hidden')+'>'+weatherLabel()+'</button><div id="glass-settings"></div><div id="ambient-sound-settings"></div><button type="button" class="button secondary" id="scene-preview">'+settingsIcon('play')+'<span data-i18n="settingsExtra.scenePreview">'+esc(t('settingsExtra.scenePreview'))+'</span></button><button type="button" class="button secondary" id="weather-preview" style="margin-top:10px">'+settingsIcon('rain')+'<span data-i18n="settingsExtra.weatherPreview">'+esc(t('settingsExtra.weatherPreview'))+'</span></button><p class="muted" id="background-mode-note" style="margin-top:14px" '+(settings.backgroundMode==='auto'?'':'hidden')+' data-i18n="settingsExtra.backgroundNote">'+esc(t('settingsExtra.backgroundNote'))+'</p></div></details><details class="panel settings-group" data-settings-section="language"><summary><span class="settings-label">'+settingsIcon('language')+'<span data-i18n="language.interface">'+esc(t('language.interface'))+'</span></span></summary><div class="settings-group-body">'+languageSettingsMarkup()+'</div></details><details class="panel settings-group" data-settings-section="reminders"><summary><span class="settings-label">'+settingsIcon('bell')+'<span data-i18n="settings.reminders">'+esc(t('settings.reminders'))+'</span></span></summary><div class="settings-group-body"><div id="reminder-settings"></div><details class="settings-extra settings-subsection"><summary>'+settingsSectionLabel('calendar','<span data-i18n="settingsExtra.jumuah">'+esc(t('settingsExtra.jumuah'))+'</span>')+'</summary><div id="jumuah-settings"></div></details></div></details><details class="panel settings-group" data-settings-section="data"><summary><span class="settings-label">'+settingsIcon('backup')+'<span data-i18n="settings.data">'+esc(t('settings.data'))+'</span></span></summary><div class="settings-group-body"><p class="muted" data-i18n="settingsExtra.backupNote">'+esc(t('settingsExtra.backupNote'))+'</p><button type="button" class="button secondary" id="export">'+settingsIcon('download')+'<span data-i18n="settingsExtra.export">'+esc(t('settingsExtra.export'))+'</span></button><button type="button" class="button secondary" id="import" style="margin-top:10px">'+settingsIcon('upload')+'<span data-i18n="settingsExtra.import">'+esc(t('settingsExtra.import'))+'</span></button><input id="backup-file" type="file" accept="application/json,.json" hidden><div id="offline-auto-settings"></div><div id="prayer-offline-settings"></div><div id="cache-storage-settings"></div></div></details><details class="panel settings-group" data-settings-section="application"><summary><span class="settings-label">'+settingsIcon('refresh')+'<span data-i18n="settings.application">'+esc(t('settings.application'))+'</span></span></summary><div class="settings-group-body">'+(nativeUpdateRuntime()?'<p class="muted" data-i18n="settingsExtra.nativeInstallNote">'+esc(t('settingsExtra.nativeInstallNote'))+'</p>':'<p class="muted" data-i18n="settingsExtra.webInstallNote">'+esc(t('settingsExtra.webInstallNote'))+'</p>')+'<p class="muted" data-i18n="settingsExtra.homeLaunch">'+esc(t('settingsExtra.homeLaunch'))+'</p><button type="button" class="button secondary" id="install">'+settingsIcon('phone')+'<span data-i18n="settingsExtra.install">'+esc(t('settingsExtra.install'))+'</span></button><p class="muted" data-i18n="settingsExtra.autoUpdateNote">'+esc(t('settingsExtra.autoUpdateNote'))+'</p><button type="button" class="button secondary" id="check-update" style="margin-top:10px">'+settingsIcon('refresh')+'<span data-i18n="settingsExtra.update">'+esc(t('settingsExtra.update'))+'</span></button><button type="button" class="button secondary" id="release-notes" style="margin-top:10px">'+settingsIcon('notes')+'<span data-i18n="settingsExtra.whatsNew">'+esc(t('settingsExtra.whatsNew'))+'</span></button><button type="button" class="button secondary" id="replay-features" style="margin-top:10px"><span data-i18n="onboardingUi.discover">'+esc(t('onboardingUi.discover'))+'</span> SALAH</button><p class="muted"><a href="./privacy.html" data-i18n="settingsExtra.privacy">'+esc(t('settingsExtra.privacy'))+'</a> · <a href="./delete-account.html" data-i18n="settingsExtra.deleteAccount">'+esc(t('settingsExtra.deleteAccount'))+'</a></p><p class="app-release-date"><span data-i18n="settingsExtra.version">'+esc(t('settingsExtra.version'))+'</span> '+APP_VERSION+' · <span data-i18n="settingsExtra.updatedOn">'+esc(t('settingsExtra.updatedOn'))+'</span> <time datetime="'+esc(APP_UPDATED_AT)+'">'+esc(APP_UPDATE_DATE)+'</time></p></div></details></div><div class="button-row settings-save"><button class="button">'+settingsIcon('check')+'<span data-i18n="common.saveSettings">'+esc(t('common.saveSettings'))+'</span></button></div></form>';reminders.mountSettings(document.getElementById('reminder-settings'));reminders.mountTahajjud(document.getElementById('tahajjud-reminder-settings'));reminders.mountJumuah(document.getElementById('jumuah-settings'));document.getElementById('change-city').onclick=cityDialog;const sourceSelect=document.getElementById('tyumen-time-source');if(sourceSelect)sourceSelect.onchange=e=>{reminders.reset();calendarRequestId++;const saved=updateSettings({tyumenTimeSource:e.target.value});if(!saved){e.target.value=settings.tyumenTimeSource;toast(t('settingsExtra.saveChoiceFailed'));return}sourceSelect.querySelector('[value=auto]')?.remove();toast(t('settingsExtra.sourceSaved'));refresh(false,true)};for(const [id,key]of [['school','school'],['method','method']])document.getElementById(id).onchange=e=>{reminders.reset();calendarRequestId++;const saved=updateSettings({[key]:Number(e.target.value)});toast(saved?t('settingsExtra.choiceSaved'):t('settingsExtra.saveChoiceFailed'));refresh(false,true)};for(const flag of ['transitions','motion','haptic'])document.getElementById(flag).onchange=e=>{const saved=updateSettings({[flag]:e.target.checked});tick();if(!saved)toast(t('settingsExtra.saveSettingFailed'))};for(const[k]of prayers)document.getElementById('offset-'+k).onchange=e=>{if(e.target.validity.valid&&e.target.value!=='')savePrayerOffset(k,Number(e.target.value))};app.querySelectorAll('[data-offset-step]').forEach(button=>button.onclick=()=>{const k=button.dataset.offsetPrayer,input=document.getElementById('offset-'+k),value=Math.max(-60,Math.min(60,Number(input.value)+Number(button.dataset.offsetStep)));input.value=value;savePrayerOffset(k,value)});document.getElementById('show-tahajjud').onchange=async e=>{const saved=updateSettings({showTahajjud:e.target.checked});if(!saved)toast(t('settingsExtra.saveTahajjudFailed'));await ensureTahajjudDays();if(currentRoute==='home')render();else tick()};mountAmbientSettings(app);mountLandmarkSettings(app,tick);app.querySelectorAll('[data-background-mode]').forEach(button=>button.onclick=()=>{const saved=updateSettings({backgroundMode:button.dataset.backgroundMode});app.querySelectorAll('[data-background-mode]').forEach(choice=>choice.setAttribute('aria-pressed',String(choice.dataset.backgroundMode===settings.backgroundMode)));document.getElementById('background-mode-note').hidden=settings.backgroundMode!=='auto';tick();if(!saved)toast(t('settingsExtra.saveBackgroundFailed'))});document.getElementById('scene-preview').onclick=()=>{startScenePreview();location.hash='home'};document.getElementById('weather-preview').onclick=()=>{startWeatherPreview();location.hash='home'};document.getElementById('weather-status').onclick=weatherDialog;document.getElementById('live-sky').onchange=e=>{if(!canUseAdvancedSky()){e.target.checked=settings.liveSky===true;return;}const saved=updateSettings({liveSky:e.target.checked});tick();if(!saved)toast(t('settingsExtra.saveBackgroundFailed'))};for(const flag of ['weather','weatherAnimation'])document.getElementById(flag).onchange=e=>{const saved=updateSettings({[flag]:e.target.checked});if(flag==='weather'){if(settings.weather)refreshWeather();else{weatherRequestId++;weatherBusy=false;weather=null;lastWeatherCheck=0;tick()}}else tick();if(!saved)toast(t('settingsExtra.saveWeatherFailed'))};document.getElementById('install').onclick=installApp;document.getElementById('install').hidden=nativeUpdateRuntime();document.getElementById('check-update').onclick=async()=>{const button=document.getElementById('check-update'),label=button.querySelector('span');button.disabled=true;label.setAttribute('data-i18n','settingsExtra.checking');label.textContent=t('settingsExtra.checking');try{const result=await checkAppUpdate();const message=updateStatusMessage(result);if(message)toast(message,{tone:'update'});}catch{toast(t('settingsExtra.updateFailed'),{tone:'update'});}finally{if(button.isConnected){button.disabled=false;label.setAttribute('data-i18n','settingsExtra.update');label.textContent=t('settingsExtra.update');}}};document.getElementById('release-notes').onclick=()=>showAppRelease();const replayFeatures=app.querySelector('#replay-features');if(replayFeatures)replayFeatures.onclick=()=>showOnboarding(true,true);document.getElementById('export').onclick=exportData;document.getElementById('import').onclick=()=>document.getElementById('backup-file').click();document.getElementById('backup-file').onchange=importData;mountOfflineAutoSetting(document.getElementById('offline-auto-settings'));mountPrayerOffline(document.getElementById('prayer-offline-settings'),{onChange:()=>{days=cachedDays();syncPrayerWidget()}});mountCacheSettings(document.getElementById('cache-storage-settings'));mountTravelSettings(document.getElementById('travel-mode-settings'),travelHooks);document.getElementById('settings-form').onsubmit=e=>{e.preventDefault();let offsets={};for(const[k]of prayers){const input=document.getElementById('offset-'+k);if(input.value===''||!input.validity.valid){toast(t('settingsExtra.offsetInvalid'));input.focus();return}offsets[k]=Number(input.value)}let flags={};for(const k of['transitions','weather','weatherAnimation','motion','haptic'])flags[k]=document.getElementById(k).checked;if(canUseAdvancedSky())flags.liveSky=document.getElementById('live-sky').checked;reminders.reset();calendarRequestId++;const saved=updateSettings({...flags,backgroundMode:settings.backgroundMode,tyumenTimeSource:document.getElementById('tyumen-time-source')?.value||settings.tyumenTimeSource,method:Number(document.getElementById('method').value),school:Number(document.getElementById('school').value),highLatitude:settings.highLatitude,...(usesAlHakk()?{tableOffsets:offsets}:{offsets}),mosque:false,showTahajjud:document.getElementById('show-tahajjud').checked});toast(saved?t('settingsExtra.saved'):t('settingsExtra.saveFailed'));refresh()};const stopDiagnostics=personalDataAllowed()?mountDiagnosticSetting(app,errorReporter):null;mountSoftDepthSetting(app);stopGlassSettings?.();stopGlassSettings=mountGlassSettings(app.querySelector('#glass-settings'));mountHomeTheme(app.querySelector('#home-theme-setting'),toast);const themeHost=app.querySelector('#home-theme-setting');if(themeHost)mountQuickChoice(themeHost,getLanguage());stopSettingsScreens?.();stopSettingsScreens=mountSettingsScreens(app);stopLanguageSettings?.();stopLanguageSettings=mountLanguageSettings(app);translateUi(app);updateSettingsTranslations();let ownerChecked=false,ownerCheckPending=false,ownerCheckedAt=0,ownerWasVerified=false;const form=document.getElementById('settings-form');const paintSkyAccess=({resume=false,ownerChanged=false}={})=>{if(!form.isConnected){if(app.updateSkyAccess===paintSkyAccess)delete app.updateSkyAccess;return;}const verified=typeof ownerVerified==='function'&&ownerVerified();if(verified)ownerWasVerified=true;else if(ownerChanged)ownerWasVerified=false;const allowed=canUseAdvancedSky();for(const node of [document.getElementById('live-sky')?.closest('label')])if(node){node.hidden=!allowed;node.style.display=allowed?'':'none';}document.getElementById('live-sky').disabled=!allowed;const now=Date.now();if(typeof verifyOwner==='function'&&personalDataAllowed()&&!document.hidden&&!ownerCheckPending&&(!ownerChecked||((verified||resume&&ownerWasVerified)&&now-ownerCheckedAt>=45000))){ownerChecked=true;ownerCheckPending=true;ownerCheckedAt=now;void Promise.resolve().then(()=>verifyOwner()).catch(()=>{}).finally(()=>{ownerCheckPending=false;if(form.isConnected)paintSkyAccess();});}};app.updateSkyAccess=paintSkyAccess;const resumeSkyAccess=()=>{if(!document.hidden)paintSkyAccess({resume:true});};document.addEventListener('visibilitychange',resumeSkyAccess);window.addEventListener('pageshow',resumeSkyAccess);const stopScreens=stopSettingsScreens;stopSettingsScreens=()=>{stopDiagnostics?.();document.removeEventListener('visibilitychange',resumeSkyAccess);window.removeEventListener('pageshow',resumeSkyAccess);if(app.updateSkyAccess===paintSkyAccess)delete app.updateSkyAccess;stopScreens?.();};paintSkyAccess();}
function historyPage(){
 const start=historyPeriod==='week'?addDays(currentDay,-6):historyPeriod==='month'?currentDay.slice(0,7)+'-01':null;
 const rows=Object.keys(history).sort().reverse().filter(d=>(!start||d>=start)&&d<=currentDay&&prayers.some(([k])=>history[d][k]));
 app.innerHTML=title(t('journalUi.title')).replace('<h1>','<h1 data-i18n="journalUi.title">')+'<div class="central-day prayer-journal">'+dayPanel()+'<section class="panel section"><div class="button-row" style="margin:0 0 22px">'+[['week','journalUi.week'],['month','journalUi.month'],['all','journalUi.allTime']].map(([value,key])=>'<button type="button" class="button '+(historyPeriod===value?'':'secondary')+'" data-history-period="'+value+'" aria-pressed="'+(historyPeriod===value)+'">'+uiLeaf(key)+'</button>').join('')+'</div><div class="panel-head"><h2>'+uiLeaf('journalUi.history')+'</h2><span class="muted">'+uiLeaf('journalUi.daysMarked',{count:rows.length})+'</span></div>'+(!rows.length?'<p class="muted">'+uiLeaf('journalUi.empty')+'</p>':rows.map(d=>'<div class="history-row">'+publicDateMarkup(d+'T12:00:00Z')+'<div class="history-marks">'+prayers.map(([k])=>'<span '+'data-i18n-title="'+(history[d][k]?'journalUi.historyDone':'journalUi.historyAbsent')+'" title="'+esc(t(history[d][k]?'journalUi.historyDone':'journalUi.historyAbsent',{name:t('home.'+k.toLowerCase())}))+'" data-public-prayer-title="'+(history[d][k]?'journalUi.historyDone':'journalUi.historyAbsent')+'"'+' '+publicPrayerAttribute(history[d][k]?'journalUi.historyMarked':'journalUi.historyAbsent','home.'+k.toLowerCase())+'>'+(history[d][k]?'✓':'○')+'</span>').join('')+'</div></div>').join(''))+'<p class="muted" style="margin:23px 0 0">'+uiLeaf('journalUi.rhythmNote')+'</p></section></div>';
 bindMarks();
 app.querySelectorAll('[data-history-period]').forEach(button=>button.onclick=()=>{historyPeriod=button.dataset.historyPeriod;historyPage()});
}
function calendarOccasions(){
 const events=upcomingIslamicDates(currentDay,settings.hijriOffset);
 if(!events.length)return '';
 const row=event=>{const remaining=remainingDaysMessage(event.daysLeft,event.uncertaintyDays);return '<div class="calendar-occasion"><div><strong>'+uiLeaf(event.nameKey)+'</strong><time datetime="'+event.date+'">'+publicDateMarkup(event.date+'T12:00:00Z')+(event.uncertaintyDays?uiLeaf('calendarUi.uncertaintyDays',{count:event.uncertaintyDays}):'')+'</time></div><span>'+uiLeaf(remaining.key,remaining.params)+'</span></div>'};
 return '<div class="calendar-occasions"><h3>'+uiLeaf('calendarUi.occasions')+'</h3>'+row(events[0])+'<details class="settings-extra"><summary>'+uiLeaf('calendarUi.allDates')+'</summary>'+events.slice(1).map(row).join('')+'</details><p class="muted calendar-occasion-note">'+uiLeaf('calendarUi.approximateNote')+'</p></div>';
}
async function calendarPage(){
 const request=++calendarRequestId;
 if(!settings.city){app.innerHTML=title(t('menu.calendar')).replace('<h1>','<h1 data-i18n="menu.calendar">')+'<section class="panel"><p class="muted">'+uiLeaf('calendarUi.chooseCityNote')+'</p><button id="calendar-city" class="button">'+uiLeaf('travelUi.chooseCity')+'</button></section>';document.getElementById('calendar-city').onclick=cityDialog;return}
 calendarStart=calendarStart||currentDay;
 const valid=/^\d{4}-\d{2}-\d{2}$/.test(calendarStart)&&Number.isFinite(Date.parse(calendarStart+'T12:00:00Z'));
 if(!valid){calendarStart=currentDay}
 const count=calendarMode==='day'?1:calendarMode==='week'?7:new Date(Date.UTC(Number(calendarStart.slice(0,4)),Number(calendarStart.slice(5,7)),0)).getUTCDate();
 const start=calendarMode==='month'?calendarStart.slice(0,7)+'-01':calendarStart,end=addDays(start,count-1),cityKey=JSON.stringify([settings.city,settings.method,settings.school,settings.highLatitude,settings.tyumenTimeSource]);
 const stillCurrent=()=>request===calendarRequestId&&currentRoute==='calendar'&&cityKey===JSON.stringify([settings.city,settings.method,settings.school,settings.highLatitude,settings.tyumenTimeSource]);
 const hijri=hijriForDay(start,days,settings.hijriOffset),friday=Array.from({length:count},(_,i)=>addDays(start,i)).find(d=>new Date(d+'T12:00:00Z').getUTCDay()===5);
 const subtitle=(usesAlHakk()?esc(tyumenSource(start,days).label):uiLeaf('calendarUi.methodSource'))+' · '+esc(settings.city.name);
 app.innerHTML=title(t('menu.calendar')).replace('<h1>','<h1 data-i18n="menu.calendar">').replace('<p class="muted"></p>','<p class="muted">'+subtitle+'</p>')+'<section class="panel calendar-panel"><div class="button-row" style="margin:0 0 22px">'+[['day','journalUi.today'],['week','journalUi.week'],['month','journalUi.month']].map(([v,key])=>'<button class="button '+(calendarMode===v?'':'secondary')+'" data-period="'+v+'" aria-pressed="'+(calendarMode===v)+'">'+uiLeaf(key)+'</button>').join('')+'</div><div class="field"><label for="calendar-date">'+uiLeaf('calendarUi.startDate')+'</label><input id="calendar-date" type="date" min="1900-01-01" max="2200-12-31" value="'+start+'"></div>'+(hijri?'<p class="calendar-hijri"><strong>'+(hijri.displayMonth?publicHijriMarkup(hijri.displayDay,hijri.displayMonth,hijri.displayYear):esc(hijri.text))+'</strong><span class="muted">'+(hijri.displaySourceKey?uiLeaf(hijri.displaySourceKey):esc(hijri.source))+(Number(settings.hijriOffset)&&!hijri.adjustmentUnavailable?uiLeaf('calendarUi.offset',{offset:(settings.hijriOffset>0?'+':'')+settings.hijriOffset}):'')+'</span></p>':'')+'<div class="table-scroll"><table class="calendar-table"><thead><tr><th>'+uiLeaf('calendarUi.date')+'</th>'+['fajr','sunrise','dhuhr','asr','maghrib','isha'].map(key=>'<th>'+uiLeaf('home.'+key)+(key==='sunrise'?'¹':'')+'</th>').join('')+'</tr></thead><tbody>'+Array.from({length:count},(_,i)=>{const d=addDays(start,i),times=timingsFor(d,days);return'<tr'+(d===currentDay?' class="calendar-today" aria-current="date"':'')+' data-calendar-day="'+d+'"><td>'+d.slice(8)+'.'+d.slice(5,7)+'</td>'+['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'].map(k=>'<td>'+(times?formatTime(times[k]):'—')+'</td>').join('')+'</tr>'}).join('')+'</tbody></table></div><p class="muted" style="margin-top:20px">'+uiLeaf('calendarUi.sunriseFootnote')+(settings.mosque?uiLeaf('calendarUi.manualMosque'):'')+'</p>'+(friday?'<div class="calendar-friday"><h3>'+uiLeaf('calendarUi.jumuah')+' · '+friday.slice(8)+'.'+friday.slice(5,7)+'</h3><p class="muted">'+(settings.juma||usesAlHakk()?uiLeaf('calendarUi.begin')+' <strong>'+esc(settings.juma||'13:00')+'</strong>':uiLeaf('calendarUi.mosqueHint'))+'</p></div>':'')+calendarOccasions()+'<h3 class="calendar-export-title">'+uiLeaf('calendarUi.downloadMonth')+'</h3><div class="calendar-downloads"><button class="button secondary" id="calendar-image">'+uiLeaf('calendarUi.image')+'</button><button class="button secondary" id="calendar-download">'+uiLeaf('calendarUi.pdfA4')+'</button></div><div id="calendar-status" class="muted" role="status"></div></section>';
 document.getElementById('calendar-download').onclick=()=>downloadCalendarMonth('pdf');document.getElementById('calendar-image').onclick=()=>downloadCalendarMonth('png');
 app.querySelectorAll('[data-period]').forEach(b=>b.onclick=()=>{calendarMode=b.dataset.period;if(calendarMode==='day')calendarStart=currentDay;calendarPage()});
 document.getElementById('calendar-date').onchange=e=>{if(e.target.validity.valid&&e.target.value){calendarStart=e.target.value;calendarPage()}};
 if(!days[start]||!days[end]){try{setUiMessage(document.getElementById('calendar-status'),uiMessage('calendarUi.loading'));const first=await loadMonth(start);if(!stillCurrent())return;const last=start.slice(0,7)===end.slice(0,7)?first:await loadMonth(end);if(!stillCurrent())return;days={...days,...first,...last};calendarPage()}catch{if(stillCurrent())setUiMessage(document.getElementById('calendar-status'),uiMessage(usesAlHakk()?'calendarUi.tyumenUnavailable':'calendarUi.unavailableSaved'))}}
}

function qibla(){const city=settings.city,key=JSON.stringify([city?.name,city?.latitude,city?.longitude]);if(qiblaHandle?.key===key&&app.querySelector('.qibla-page'))return;stopCompass();qiblaHandle={...mountQibla(app,{city,onChooseCity:cityDialog,haptics:()=>settings.haptic}),key}}
function stopCompass(){qiblaHandle?.destroy();qiblaHandle=null}

function sourcesPage(){about()}
function about(){
 const instagram='<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor" stroke="none"/></svg>';
 const external='<img class="about-social-external" src="./assets/chevron-left.svg" alt="" width="20" height="20">';
 const profiles=[['salahbysaadi','Instagram SALAH']];
 const social=profiles.map(([handle,label],index)=>'<a class="button secondary about-social-link" href="https://www.instagram.com/'+handle+'/" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" '+uiAttribute('aboutUi.externalProfile',{label,handle})+'>'+(index===0?instagram:settingsIcon('account'))+'<span><strong>'+esc(label)+'</strong><small>@'+esc(handle)+'</small></span>'+external+'</a>').join('');
 app.innerHTML='<div class="about-page"><a class="about-back" href="#more"><img src="./assets/chevron-left.svg" alt="" width="18" height="18">'+uiLeaf('nav.menu')+'</a><h1 class="about-title">'+uiLeaf('aboutUi.title')+'</h1><section class="panel section about-app"><header class="about-brand-heading"><h2>SALAH</h2></header><p>'+uiLeaf('aboutUi.description')+'</p><p class="muted about-created">'+uiLeaf('aboutUi.created')+'</p><div class="about-founder"><img src="./assets/brand/saadi-kobilov-mark.png" '+uiAttribute('aboutUi.markAlt',{},'alt')+' width="58" height="58"><div><strong>Saadi Kobilov</strong><span>'+uiLeaf('aboutUi.founder')+'</span></div></div><nav class="about-social-links" '+uiAttribute('aboutUi.instagram',{},'aria-label')+'>'+social+'</nav></section></div>';
}
function exportData(){let backup;try{backup=createBackup({storage:localStorage,settings,history})}catch{toast(t('backupUi.exportReadFailed'));return}const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='salah-backup-'+currentDay+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast(backup.warnings?.length?t('backupUi.exportSkipped'):t('backupUi.exportReady'))}
let installPrompt=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});async function installApp(){if(installPrompt){await installPrompt.prompt();installPrompt=null}else toast(t('settingsExtra.installHint'))}
if(document.modelContext?.registerTool){const lifecycle=new AbortController();window.addEventListener('pagehide',()=>lifecycle.abort(),{once:true});const register=tool=>{try{Promise.resolve(document.modelContext.registerTool(tool,{signal:lifecycle.signal})).catch(()=>{})}catch{}};register({name:'read_prayer_schedule',description:'Прочитать доступное расписание и следующую молитву для выбранного города.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true},execute:()=>({city:settings.city?.name||null,date:currentDay,next:nextPrayer(Date.now(),currentDay,days),times:timingsFor(currentDay,days),method:methods[settings.method]})});register({name:'set_prayer_mark',description:'Сохранить личную отметку сегодняшней молитвы или убрать её.',inputSchema:{type:'object',properties:{prayer:{type:'string',enum:prayers.map(p=>p[0])},status:{type:'string',enum:['ontime','later','clear']}},required:['prayer','status'],additionalProperties:false},annotations:{readOnlyHint:false},execute:input=>{if(!input||!prayers.some(p=>p[0]===input.prayer)||!['ontime','later','clear'].includes(input.status))throw Error('Недопустимая молитва или статус');if(!markPrayer(currentDay,input.prayer,input.status==='clear'?null:input.status))throw Error('Хранилище недоступно');render();return{date:currentDay,prayer:input.prayer,status:history[currentDay][input.prayer]}}})}

function weatherDialog(){if(!settings.weather){location.hash='settings';return}const fresh=weatherFrame(weather,Date.now()).fresh;modal('<div class="modal-head"><h2>'+uiLeaf('weatherUi.title')+'</h2><button class="icon-button" data-close '+uiAttribute('common.close')+'>×</button></div><h3>'+esc(settings.city?.name||'')+'</h3>'+(fresh?'<p class="muted"><span data-public-weather-code="'+weather.weather_code+'">'+esc(weatherName(weather.weather_code))+'</span><br>'+uiLeaf('weatherUi.temperature',{value:Math.round(weather.temperature_2m)})+'<br>'+uiLeaf('weatherUi.feelsLike',{value:Math.round(weather.apparent_temperature)})+(Number.isFinite(weather.wind_speed_10m)?'<br>'+uiLeaf('weatherUi.wind',{value:Math.round(weather.wind_speed_10m)}):'')+'<br>'+uiLeaf('weatherUi.dataOn')+' '+publicDateMarkup(new Date(weather.dataAt).toISOString(),{zone:settings.city?.timezone,style:'short'})+'</p>':'<p class="muted">'+uiLeaf('weatherUi.unavailable')+' '+(weather?uiLeaf('weatherUi.savedStale'):'')+uiLeaf('weatherUi.timeOfDay')+'</p>')+'<a class="text-button source-reference" href="https://open-meteo.com/" target="_blank" rel="noopener">'+uiLeaf('weatherUi.source')+'</a><button type="button" class="button secondary" id="weather-refresh" style="margin-top:16px">'+uiLeaf('weatherUi.refresh')+'</button><p class="muted" role="status" id="weather-refresh-result"></p>');const button=document.getElementById('weather-refresh');button.disabled=weatherBusy;button.onclick=async()=>{button.disabled=true;setUiMessage(button,uiMessage('weatherUi.refreshing'));if(await refreshWeather(true)){if(button.isConnected&&document.getElementById('modal').open&&document.getElementById('weather-refresh')===button)weatherDialog()}else if(button.isConnected&&document.getElementById('modal').open){button.disabled=false;setUiMessage(button,uiMessage('weatherUi.refresh'));setUiMessage(document.getElementById('weather-refresh-result'),uiMessage('weatherUi.refreshFailed'))}}}
async function importData(event){
 const input=event.target,file=input.files?.[0];input.value='';if(!file)return;
 if(file.size>5*1024*1024){toast(t('backupUi.importSize'));return}
 let prepared;try{prepared=validateBackup(await file.text())}catch(error){toast(error.message||t('backupUi.readFailed'));return}
 const p=prepared.preview;
 modal('<div class="modal-head"><h2 data-i18n="backupUi.restoreTitle">'+esc(t('backupUi.restoreTitle'))+'</h2><button class="icon-button" data-close data-i18n="common.close" data-i18n-aria-label="common.close" aria-label="'+esc(t('common.close'))+'">'+esc(t('common.close'))+'</button></div><p class="muted" data-i18n="backupUi.restoreNote">'+esc(t('backupUi.restoreNote'))+'</p><div class="backup-preview"><p><span data-i18n="backupUi.city">'+esc(t('backupUi.city'))+'</span> <span'+(p.city?'':' data-i18n="backupUi.noCity"')+'>'+esc(p.city||t('backupUi.noCity'))+'</span></p><p data-backup-count="days"></p><p data-backup-count="bookmarks"></p><p data-backup-count="repetitions"></p></div>'+(prepared.warnings.length?'<p class="muted">'+prepared.warnings.map(esc).join('<br>')+'</p>':'')+'<div class="button-row"><button type="button" class="button secondary" id="backup-current" data-i18n="backupUi.saveCurrent">'+esc(t('backupUi.saveCurrent'))+'</button><button type="button" class="button" id="restore-backup" data-i18n="backupUi.restore">'+esc(t('backupUi.restore'))+'</button></div>');
 const preview=document.querySelector('.backup-preview'),paintPreview=()=>{const format=n=>Number(n).toLocaleString(getLocale()),rows=[['days','backupUi.daysAndMarks',{days:format(p.days),marks:format(p.prayerMarks)}],['bookmarks','backupUi.bookmarks',{count:format(p.bookmarks)}],['repetitions','backupUi.repetitions',{count:format(p.adhkarRepetitions)}]];for(const[id,key,params]of rows){const node=preview.querySelector('[data-backup-count="'+id+'"]');node.setAttribute('data-i18n',key);node.setAttribute('data-i18n-params',JSON.stringify(params));node.textContent=t(key,params);}};paintPreview();const offPreview=subscribeLanguage(paintPreview);document.getElementById('modal').addEventListener('close',offPreview,{once:true});
 document.getElementById('backup-current').onclick=exportData;
 document.getElementById('restore-backup').onclick=()=>{try{restoreBackup(prepared,{storage:localStorage,confirmed:true});closeModal();reminders.reset();stopCompass();stopLearning();stopAdhkar();stopQuran();quranRenderedHash=null;calendarRequestId++;days={};weatherRequestId++;weatherBusy=false;weather=null;lastWeatherCheck=0;currentDay=dateKey();location.hash='settings';refresh(false,false);toast(t('backupUi.restored'))}catch(error){toast(error.message||t('backupUi.restoreError'))}};
}

let calendarPdfBusy=false;
async function downloadCalendarMonth(format='pdf'){
 if(calendarPdfBusy||!settings.city)return;
 const buttons=[document.getElementById('calendar-download'),document.getElementById('calendar-image')],button=buttons[format==='pdf'?0:1],month=(calendarStart||currentDay).slice(0,7),city={...settings.city};
 const context=()=>JSON.stringify([settings.city,settings.method,settings.school,settings.highLatitude,settings.tyumenTimeSource,settings.offsets,settings.tableOffsets]);
 const snapshot=context(),school=Number(settings.school);calendarPdfBusy=true;buttons.forEach(b=>{if(b)b.disabled=true});if(button)setUiMessage(button,uiMessage('calendarUi.preparing'))
 try{
  const [firstDays,hanafiDays]=await Promise.all([loadMonth(month+'-01',false,0),loadMonth(month+'-01',false,1)]);
  if(context()!==snapshot||currentRoute!=='calendar')return;
  const fullDays={...days,...(school===1?hanafiDays:firstDays)},rows=monthRows(month,day=>{const first=timingsFor(day,firstDays,0),hanafi=timingsFor(day,hanafiDays,1);return first&&hanafi?{...timingsFor(day,fullDays,school),AsrFirst:first.Asr,AsrHanafi:hanafi.Asr}:null},time=>formatTime(time,city.timezone));
  const source=usesAlHakk()?tyumenSource(month+'-01',fullDays).label:methods[settings.method];
  const file=await createMonthFile({month,city:city.name,rows,source,localAsr:usesAlHakk()},format);
  if(context()!==snapshot||currentRoute!=='calendar')return;
  const fileUrl=URL.createObjectURL(file),name='SALAH-'+month+'-A4.'+format;
  modal('<div class="modal-head"><h2>'+uiLeaf('calendarUi.monthTitle')+'</h2><button class="icon-button" data-close '+uiAttribute('common.close')+'>×</button></div>'+(format==='png'?'<img class="calendar-export-preview" src="'+fileUrl+'" '+uiAttribute('calendarUi.previewAlt',{},'alt')+'>':'<p class="muted">'+uiLeaf('calendarUi.a4Note')+'</p>')+'<a class="button" href="'+fileUrl+'" download="'+name+'">'+uiLeaf(format==='pdf'?'calendarUi.downloadPdf':'calendarUi.downloadImage')+'</a>');
  setTimeout(()=>URL.revokeObjectURL(fileUrl),300000);
 }catch(error){toast(error.uiMessage||error.message||uiMessage('calendarUi.prepareFailed'))}
 finally{calendarPdfBusy=false;buttons.forEach((b,i)=>{if(b){b.disabled=false;setUiMessage(b,uiMessage(i===0?'calendarUi.pdfA4':'calendarUi.image'))}})}
}

if(personalDataAllowed())initNativeSupportNotifications();

window.addEventListener('salah:account-avatar',e=>{if(currentRoute==='more'&&counterSyncStatus().userId===e.detail?.userId)render();});

// Start after initial rendering; this task never participates in route readiness.
initAutomaticOffline({canStart:()=>settings.onboarded&&!loading&&!foregroundAudioBusy()&&!staffCabinetBusy()&&!studentLessonBusy()&&!ownerLearningBusy()});
