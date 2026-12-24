import{guestActivityId}from '../dist/js/activity-presence-core.js';
import assert from 'node:assert/strict';
import{readFile}from 'node:fs/promises';
import{runInNewContext}from 'node:vm';
import{Window}from '../tests/staff/node_modules/happy-dom/lib/index.js';
import{createReadingContext}from '../dist/js/account-reading-context.js';
const win=new Window({url:'https://fixture.invalid/#home'}),doc=win.document;Object.assign(globalThis,{window:win,document:doc,Event:win.Event});
let getterCalls=0;
Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){getterCalls++;throw new DOMException('Fixture storage access denied','SecurityError')}});
let generated=0;assert.equal(guestActivityId({identityKnown:true},()=>globalThis.localStorage,()=>{generated++;}),null);
assert.equal(generated,0);assert.equal(getterCalls,1);getterCalls=0;
const[{createNotificationInvite,INVITE_KEY},{createOwnerReleaseCard},{createTeamPreviewNews,mountTeamPreviewNewsEntry},release,{settings,storageAvailable}]=await Promise.all([
 import('../dist/js/notification-invite.js'),import('../dist/js/owner-release-card.js'),import('../dist/js/team-preview-news.js'),import('../dist/js/app-release.js'),import('../dist/js/storage.js')
]);
assert.equal(storageAvailable,false,'The normal guarded settings reader reports denied storage');
assert.equal(settings.liveSky,false,'Denied storage cannot opt into advanced sky work');
const app=await readFile(new URL('../dist/js/app.js',import.meta.url),'utf8'),initializers=app.split(/\r?\n/).filter(line=>/^const (notificationInvite|ownerReleaseCard|teamPreviewNews)=/.test(line));assert.equal(initializers.length,3);
doc.body.innerHTML='<main id="app"></main><div id="invite"></div><div id="owner"></div><div id="team"></div>';
let authCalls=0,permissionCalls=0,mutations=0;
const bootstrap=runInNewContext(initializers.join('\n')+';({notificationInvite,ownerReleaseCard,teamPreviewNews});',{
 createNotificationInvite,createOwnerReleaseCard,createTeamPreviewNews,settings,document:doc,currentRoute:'home',...release,
 counterSyncStatus:()=>({signedIn:false,userId:null}),verifiedOwnerId:()=>null,
 verifyOwner:async()=>{authCalls++;return false},foregroundAudioBusy:()=>false,personalDataAllowed:()=>true,
 reminders:{invitationState:()=>({hasDevice:false,supported:false}),enableStandard:()=>{permissionCalls++;throw Error('No permission prompt at boot')}},
 showAppRelease:()=>{throw Error('No release modal for an unverified guest')},hasSeenAnnouncement:()=>true,releaseHighlightActive:()=>false
});
bootstrap.notificationInvite.mount(doc.getElementById('invite'));await bootstrap.ownerReleaseCard.mount(doc.getElementById('owner'));bootstrap.teamPreviewNews.refresh();
doc.getElementById('app').textContent='Bootstrap reached normal rendering';assert.equal(doc.getElementById('app').textContent,'Bootstrap reached normal rendering');
assert.equal(authCalls,0);assert.equal(permissionCalls,0);assert.equal(doc.getElementById('invite').textContent,'');assert.equal(doc.getElementById('owner').hidden,true);
// Denied storage keeps the existing notification invitation fail-closed: simply
// rendering never resets refusal, changes preferences or requests permission.
const denied=createNotificationInvite({getState:()=>({signedIn:true,city:{name:'Fixture'},reminders:{enabled:false},push:{supported:true,permission:'default',hasDevice:false}}),enable:()=>{permissionCalls++;},openSettings:()=>mutations++});
denied.mount(doc.getElementById('invite'));assert.equal(doc.getElementById('invite').textContent,'');assert.equal(permissionCalls,0);assert.equal(mutations,0);
const stopEntry=mountTeamPreviewNewsEntry(doc.getElementById('team'),{verified:()=>false,subscribe:()=>()=>{}});assert.equal(doc.getElementById('team').hidden,true);stopEntry();
// Supplying an explicit store never evaluates the denied global getter.
const saved=new Map([[INVITE_KEY,'dismissed']]),storage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>{mutations++;saved.set(key,value)}},before=getterCalls;
const invite=createNotificationInvite({storage,getState:()=>({signedIn:true,city:{name:'Fixture'},push:{hasDevice:false}}),enable:()=>{permissionCalls++}});
const owner=createOwnerReleaseCard({storage,getState:()=>({signedIn:false,active:true}),verify:async()=>{authCalls++},release:{version:502},showRelease:()=>{}});
const team=createTeamPreviewNews({storage,doc,win,verified:()=>false,userId:()=>null,subscribe:()=>()=>{}});
assert.equal(getterCalls,before);invite.mount(doc.getElementById('invite'));await owner.mount(doc.getElementById('owner'));team.refresh();assert.equal(saved.get(INVITE_KEY),'dismissed');assert.equal(doc.getElementById('invite').textContent,'');assert.equal(mutations,0);assert.equal(permissionCalls,0);assert.equal(authCalls,0);
// A storage object whose methods throw is the older failure mode and remains
// safe too; the new guard must not replace an explicitly supplied store.
const methodDenied={getItem(){throw Error('denied method')},setItem(){throw Error('full')}};
assert.doesNotThrow(()=>createNotificationInvite({storage:methodDenied,getState:()=>({})}));
assert.doesNotThrow(()=>createOwnerReleaseCard({storage:methodDenied,getState:()=>({}),release:{version:502}}));
assert.doesNotThrow(()=>createTeamPreviewNews({storage:methodDenied,doc,win}));
// The later, actual app initialization chain must also survive denied storage:
// account presence used to throw before activity/guest/listening hooks mounted.
const presenceSource=(await readFile(new URL('../dist/js/account-presence.js',import.meta.url),'utf8')).replace(/^import[^;]+;\s*/gm,'').replaceAll('export ','');
const lateStart=app.indexOf('if(personalDataAllowed()){startAnalytics()'),lateEnd=app.indexOf('initSeriesCelebration(',lateStart);assert.ok(lateStart>=0&&lateEnd>lateStart);
const lateCalls=[],playback={},auth={onAuthStateChange(){lateCalls.push('observeExistingAuth')},getSession(){lateCalls.push('readExistingSession');return Promise.resolve({data:{session:null},error:null})}};
let presenceRequests=0,authClients=0;
const lateContext={createReadingContext,settings,window:win,document:doc,crypto:{randomUUID:()=> 'fixture-presence-tab'},sessionStorage:{getItem:()=>null,setItem(){}},
 accountAuthClient:()=>{authClients++;return{auth}},createAuthTransport:()=>()=>{presenceRequests++;throw Error('No presence request without a session')},readNotificationSnapshot:()=>{throw Error('No notification query without a session')},APP_VERSION:release.APP_VERSION,
 personalDataAllowed:()=>true,startAnalytics:()=>lateCalls.push('analytics'),initCounterAccounts:()=>lateCalls.push('counterAccounts'),initActivityPresence:()=>lateCalls.push('activity'),initGuestPresence:()=>lateCalls.push('guest'),initLearningProgress:()=>lateCalls.push('learning'),initStaffPush:()=>lateCalls.push('staff'),initTogether:()=>({measured:()=>{}}),updateTogetherTime:()=>{},initReciterPopularity:()=>lateCalls.push('ranking'),initAppState:()=>lateCalls.push('appState'),initGuestRegistrationNudge:()=>lateCalls.push('guestNudge'),initQuranListeningProgress:()=>lateCalls.push('listening'),counterSyncStatus:()=>({signedIn:false,userId:null}),quranPlayback:playback,ruqyahPlayback:{},listeningCreditPaused:()=>false,isAppUpdateRestore:false};
runInNewContext("Object.defineProperty(globalThis,'localStorage',{get(){throw Error('Fixture denied getter')}});\n"+presenceSource+'\n'+app.slice(lateStart,lateEnd),lateContext);
await Promise.resolve();await Promise.resolve();
assert.deepEqual(lateCalls,['analytics','counterAccounts','observeExistingAuth','readExistingSession','activity','guest','learning','staff','ranking','appState','guestNudge','listening']);assert.equal(authClients,1);assert.equal(presenceRequests,0);assert.equal(permissionCalls,0);assert.equal(mutations,0);
await win.happyDOM.close();

 // A transient failure must be recoverable without a reload. Reading a
 // different key or restoring just read access cannot confirm a failed save.
 {
  const values=new Map(),denied=new Set(),full=new Set();
  const memory={getItem(key){if(denied.has(key))throw new Error('denied');return values.get(key)??null;},
   setItem(key,value){if(full.has(key))throw new DOMException('fixture','QuotaExceededError');values.set(key,value);}};
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:memory});
  const store=await import('../dist/js/storage.js?recover-test');
  const ui=new Window(),root=ui.document.createElement('main');
  const paint=runInNewContext(app.slice(app.indexOf('function paintStorageNotice('),app.indexOf('function syncPrayerWidget('))+';paintStorageNotice',{
   app:root,document:ui.document,t:key=>key,get storageNoticeKey(){return store.storageNoticeKey;},
   get storageAvailable(){return store.storageAvailable;},storageWarnings:store.storageWarnings
  });
  const previousWindow=Object.getOwnPropertyDescriptor(globalThis,'window');
  Object.defineProperty(globalThis,'window',{configurable:true,value:ui});
  ui.addEventListener('salah:storage-notice',paint);
  // A denied read must not turn a partial update into a replacement with
  // defaults. Exercise both a cold start and an older resumed tab.
  const day='2026-12-18',previous='2026-12-17';
  const originalSettings=JSON.stringify({school:0,uiLanguage:'ar',weather:true,reminders:{enabled:false}});
  const originalHistory=JSON.stringify({[previous]:{Fajr:'ontime'},[day]:{Dhuhr:'done'}});
  values.set('salah:settings',originalSettings);
  values.set('salah:history',originalHistory);
  denied.add('salah:history');denied.add('salah:settings');
  const cold=await import('../dist/js/storage.js?blocked-start');
  assert.equal(cold.updateSettings({haptic:false}),false,'do not overwrite unread preferences');
  assert.equal(cold.markPrayer(day,'Asr','later'),false,'do not overwrite unread prayer history');
  assert.equal(values.get('salah:settings'),originalSettings);
  assert.equal(values.get('salah:history'),originalHistory);
  denied.clear();
  assert.ok(cold.updateSettings({haptic:false}));assert.equal(cold.settings.uiLanguage,'ar');
  assert.equal(cold.settings.reminders.enabled,false);assert.equal(cold.settings.weather,true);
  const ref=cold.history;assert.ok(cold.markPrayer(day,'Asr','later'));
  assert.equal(cold.history,ref);assert.equal(cold.history[previous].Fajr,'ontime');
  assert.equal(cold.history[day].Dhuhr,'done');assert.equal(cold.storageAvailable,true);
  assert.ok(store.markPrayer(day,'Maghrib','done'));
  assert.ok(cold.markPrayer(day,'Asr',null));
  assert.deepEqual(JSON.parse(values.get('salah:history')),{[previous]:{Fajr:'ontime'},[day]:{Dhuhr:'done',Asr:null,Maghrib:'done'}});
  full.add('salah:history');
  assert.equal(cold.markPrayer(day,'Isha','done'),false);
  assert.equal(cold.history[day].Isha,undefined,'never display an uncommitted mark as saved');
  full.clear();assert.ok(cold.markPrayer(day,'Isha','done'));
  assert.equal(cold.storageAvailable,true);
  const partial={[previous]:{Fajr:'unexpected',Dhuhr:true},[day]:{Asr:'done',Custom:'legacy'}};
  values.set('salah:history',JSON.stringify(partial));
  assert.ok(cold.markPrayer(day,'Isha','ontime'),'preserve other days even when one mark is invalid');
  assert.deepEqual(JSON.parse(values.get('salah:history')),{...partial,[day]:{...partial[day],Isha:'ontime'}});
  assert.deepEqual(cold.history[previous],{Dhuhr:'done'});
  assert.deepEqual(cold.history[day],{Asr:'done',Isha:'ontime'});
  const invalidDay=JSON.stringify({[day]:'unreadable'});
  values.set('salah:history',invalidDay);
  assert.equal(cold.markPrayer(day,'Isha',null),false);
  assert.equal(values.get('salah:history'),invalidDay);
  assert.equal(cold.history[day].Isha,'ontime');
  for(const broken of ['{','null','[]']){
   values.set('salah:history',broken);values.set('salah:settings',broken);
   assert.equal(cold.markPrayer(day,'Isha',null),false);
   assert.equal(cold.updateSettings({weather:false}),false);
   assert.equal(values.get('salah:history'),broken);assert.equal(values.get('salah:settings'),broken);
  }
  values.clear();
  console.log('PASS preserve unread settings, history, stale tabs, failed marks and malformed snapshots');
  const key='quran-last-position';
  full.add('salah:'+key);
  assert.equal(store.write(key,12),false);
  assert.equal(store.storageAvailable,false);
  assert.equal(root.querySelector('.storage-warning')?.textContent,'homeExtra.storageQuota');
  assert.equal(store.write('settings',{}),true);
  assert.equal(store.read(key,null),null);
  assert.equal(store.storageAvailable,false,'a different write cannot repair lost progress');
  full.clear();assert.equal(store.write(key,14),true);
  assert.equal(store.storageAvailable,true,'a successful retry must clear the stale warning');
  assert.equal(root.querySelector('.storage-warning'),null,'no reload needed after a successful retry');
  assert.equal(store.storageWarnings.length,0);
  full.add('salah:weather:fixture');
  assert.equal(store.write('weather:fixture',{}),false);
  assert.equal(store.storageNoticeKey,'homeExtra.storageCache');
  full.add('salah:'+key);
  store.write(key,15);
  assert.equal(store.storageNoticeKey,'homeExtra.storageQuota');
  denied.add('salah:test');store.read('test',null);full.clear();store.write(key,16);
  assert.equal(store.storageNoticeKey,'homeExtra.storageUnavailable');
  denied.clear();store.read('test',null);assert.equal(store.storageNoticeKey,'homeExtra.storageCache');
  store.write('weather:fixture',{});
  assert.equal(store.storageAvailable,true);
  values.set('salah:test','{');store.read('test',null);assert.equal(store.storageWarnings.length,1);
  assert.equal(store.write('bad',1n),false);
  assert.equal(store.storageNoticeKey,'homeExtra.storageUnavailable');
  store.write('bad',1);assert.equal(store.storageAvailable,true);
  assert.equal(store.storageWarnings.length,1,'never mask malformed records');
  // A real quota error must be retried on the original key, never silenced.
  const protectedKeys=['salah:settings','salah:history','salah:prayer-cache:a','salah:quran-bookmarks','salah:adhkar-progress-v2','salah:weather:recent','other:weather:old'];
  const original=JSON.stringify({fetchedAt:Date.now()});
  const data=new Map(protectedKeys.map(k=>[k,original]));
  const stale='salah:weather:old',timing='salah:quran-duration-v1:voice:1';
  data.set(stale,JSON.stringify({fetchedAt:1,fixture:'x'.repeat(1200)}));
  data.set(timing,'[1,2]');
  let attempts=0,mode='quota';
  const quotaStore={
   get length(){return data.size},key:i=>[...data.keys()][i],getItem:k=>data.get(k)??null,
   removeItem:k=>data.delete(k),setItem(k,v){
    attempts++;
    if(mode==='denied')throw new DOMException('fixture','SecurityError');
    if(mode==='full'||data.has(stale)||mode==='timing'&&data.has(timing))throw new DOMException('fixture','QuotaExceededError');
    data.set(k,v);
   }
  };
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:quotaStore});
  assert.equal(store.write('quran-last-position',{surah:1,ayah:2}),true);
  assert.equal(attempts,2);assert.equal(store.storageNoticeKey,'');
  assert.equal(data.has(stale),false);assert.equal(data.has(timing),true);
  assert.equal(store.read('quran-last-position',null).ayah,2);
  mode='denied';assert.equal(store.write('fixture',1),false);
  assert.equal(data.has(timing),true);assert.equal(store.storageNoticeKey,'homeExtra.storageUnavailable');
  mode='timing';assert.equal(store.write('fixture',1),true);assert.equal(data.has(timing),false);
  assert.equal(store.storageNoticeKey,'');
  mode='full';data.set(timing,'[4]');
  assert.equal(store.write('fixture',2),false);assert.equal(data.get('salah:fixture'),'1');
  assert.equal(store.storageNoticeKey,'homeExtra.storageQuota');
  for(const key of protectedKeys)assert.equal(data.get(key),original);
  mode='ok';store.write('fixture',2);assert.equal(store.storageAvailable,true);
  const {createAdhkarProgressStore}=await import('../dist/js/adhkar-progress.js');
  const progress=createAdhkarProgressStore({storage:()=>quotaStore,day:()=> '2026-12-19'});
  data.delete('salah:adhkar-progress-v2');
  progress.configure([{id:'fixture',target:3}]);
  data.set(timing,'[4]');mode='timing';
  assert.ok((await progress.increment('morning','fixture')).ok);
  assert.equal(progress.total('fixture'),1);
  mode='full';assert.equal((await progress.increment('morning','fixture')).ok,false);
  assert.equal(progress.total('fixture'),1);

  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:memory});
  store.storageProblem('restore failed');store.write('settings',{});assert.equal(store.storageAvailable,false);
  if(previousWindow)Object.defineProperty(globalThis,'window',previousWindow);else delete globalThis.window;
  await ui.happyDOM.close();
  console.log('PASS isolated cache, quota, denied storage, serialization, retry and restore errors');
  {
   const {storeWithQuotaRetry}=await import('../dist/js/storage-quota.js');
   const key='salah:quran-bookmarks',raw=JSON.stringify(Array.from({length:53},(_,i)=>({surah:2,ayah:i+1})));
   const stale='salah:weather:expired',timing='salah:quran-duration-v1:fixture:2';
   const items=new Map([[stale,JSON.stringify({fetchedAt:1,filler:'x'.repeat(1120)})],[timing,'[2,5,7,9]'],['salah:history','{}']]);
   const size=()=>[...items].reduce((n,[k,v])=>n+k.length+v.length,0),limit=size();
   const limited={get length(){return items.size},key:i=>[...items.keys()][i],getItem:k=>items.get(k)??null,
    removeItem:k=>items.delete(k),setItem(k,v){
     if(size()+k.length+v.length>limit)throw new DOMException('fixture','QuotaExceededError');
     items.set(k,v);
    }};
   storeWithQuotaRetry(limited,key,raw);
   assert.equal(items.get(key),raw);assert.equal(items.get('salah:history'),'{}');
   console.log('PASS first bookmark save includes key length when reclaiming disposable cache');
  }
 }

console.log('PASS: actual early and late app bootstrap initializers survive denied localStorage getter; activity/guest/listening setup continues, existing Auth observation, injected stores, refusal receipts and verified team visibility are preserved without permission/RPC/state mutations.');
