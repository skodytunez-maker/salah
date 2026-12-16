import{mountOwnerVisitors}from '../dist/js/owner-visitors.js';
import * as ownerUi from '../dist/js/owner-i18n.js';
import{mountOwnerGeography}from '../dist/js/owner-geography.js';
import{ownerActivityView,bindOwnerActivity}from '../dist/js/owner-activity.js';
import{ownerUserRow,ownerUserLastSeen}from '../dist/js/owner-user-list.js';
import{createOwnerUserDetail}from '../dist/js/owner-user-detail.js';
import{actionIcon,actionLabel}from '../dist/js/action-icons.js';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Script,createContext} from 'node:vm';
let session=null,authCallback,allowed=false,requests=0,changed=0,needsMfa=false,notifyRefresh=false;
globalThis.window={supabase:{createClient:(_url,key,options)=>{
 assert.ok(key.startsWith('sb_publishable_'));
 assert.equal(options.auth.detectSessionInUrl,false);
 assert.equal(options.auth.storageKey,'salah-owner-session-v1');
 return {auth:{
  onAuthStateChange:fn=>{authCallback=fn;},
  getSession:async()=>({data:{session}}),
  getUser:async token=>{assert.equal(token,session.access_token);return{data:{user:session.user}};},
  refreshSession:async()=>{if(notifyRefresh){session={...session,access_token:session.access_token+'-renewed'};authCallback('TOKEN_REFRESHED',session);}return{data:{session}};},
  mfa:{listFactors:async()=>({data:{totp:[{id:'fixture-factor',status:'verified'}]}}),enroll:async()=>({data:{id:'fixture-factor',totp:{qr_code:'<svg/>',secret:'TEST-ONLY'}}}),challengeAndVerify:async({factorId,code})=>{assert.equal(factorId,'fixture-factor');if(code!=='123456')return {error:Error('invalid code')};needsMfa=false;return{error:null};}},
  signInWithPassword:async()=>({error:null}),
  signOut:async()=>{session=null;authCallback('SIGNED_OUT',null);return{error:null};}
 }};
}}};
globalThis.fetch=async(url,options)=>{requests++;assert.equal(options.cache,'no-store');assert.equal(options.credentials,'omit');assert.ok(url.startsWith('https://kbltwszfvphgbxdbczsb.supabase.co/functions/v1/owner-access'));if(needsMfa)return Response.json({owner:false,mfaRequired:true});if(allowed&&url.includes('mode=stats'))return Response.json({error:'statistics_not_connected'},{status:503});return allowed?Response.json({owner:true}):Response.json({error:'owner_only'},{status:403});};
const {verifyOwner,ownerVerified,verifiedOwnerId,ownerCanPreviewReciters,onOwnerChange,onReciterPreviewChange,signOutOwner,ownerStatistics,ownerNeedsMfa,ownerMfaFactors,verifyOwnerMfa}=await import('../dist/js/owner-auth.js');
const {RECITER_RELEASE_WEEKS,configureReciterRollout,reciterIsAvailable}=await import('../dist/js/quran-reciters.js');
const firstPublicAt=Date.parse('2026-11-21T16:25:00Z');
configureReciterRollout({firstPublicAt,isOwner:ownerCanPreviewReciters,now:()=>firstPublicAt});
const scheduled=RECITER_RELEASE_WEEKS.flat(),visibleScheduled=()=>scheduled.filter(reciterIsAvailable);
onOwnerChange(()=>changed++);
assert.equal(await verifyOwner(),false);assert.equal(requests,0);assert.equal(ownerVerified(),false);
session={access_token:'forged-token',user:{id:'fixture-user'}};
assert.equal(await verifyOwner(),false,'A non-owner 403 is a normal role denial, not a support-page error');assert.equal(ownerVerified(),false);assert.equal(changed,0);
// Only the successful server response authorizes menu visibility.
session={access_token:'verified-user-session',user:{id:'fixture-user'}};allowed=true;
assert.equal(await verifyOwner(),true);assert.equal(ownerVerified(),true);assert.equal(changed,1);
await assert.rejects(ownerStatistics(7),/ещё не подключена/);assert.equal(ownerVerified(),true);
// A later server denial removes access immediately, even with a saved session.
allowed=false;assert.equal(await verifyOwner(),false);assert.equal(ownerVerified(),false);assert.equal(changed,2);
allowed=true;await verifyOwner();await signOutOwner();assert.equal(ownerVerified(),false);
// Refresh arriving while the gate request is running must recheck the new
// session; it cannot authorize the stale response or strand a valid owner.
const originalFetch=globalThis.fetch;let refreshDuringGate=true;
await verifyOwner(); // Finish the sign-out callback's empty-session check.
session={access_token:'verified-user-session',user:{id:'fixture-user'}};allowed=true;
globalThis.fetch=async(...args)=>{const response=await originalFetch(...args);if(refreshDuringGate){refreshDuringGate=false;authCallback('TOKEN_REFRESHED',session);}return response;};
const beforeRefresh=requests;assert.equal(await verifyOwner(),true);assert.equal(ownerVerified(),true);assert.equal(requests,beforeRefresh+2);
notifyRefresh=true;assert.equal(await verifyOwner({verifySession:true}),true);notifyRefresh=false;
await signOutOwner();assert.equal(ownerVerified(),false);
console.log('PASS: saved session alone does not authorize; server deny removes owner access; sign-out revokes the menu.');

await verifyOwner();
session={access_token:'verified-user-session',user:{id:'fixture-user'}};allowed=true;needsMfa=true;
assert.deepEqual(visibleScheduled(),RECITER_RELEASE_WEEKS[0]);
let previewChanged=0;onReciterPreviewChange(()=>previewChanged++);const ownerChanges=changed;
assert.equal(await verifyOwner(),false);assert.equal(ownerVerified(),false);assert.equal(ownerNeedsMfa(),true);
assert.equal(verifiedOwnerId(),null);assert.equal(changed,ownerChanges);
assert.equal(previewChanged,1);assert.deepEqual(visibleScheduled(),scheduled);
assert.equal(await verifyOwner(),false);assert.equal(previewChanged,1);
assert.equal((await ownerMfaFactors())[0].id,'fixture-factor');
await assert.rejects(verifyOwnerMfa('fixture-factor','123'),/шесть цифр/);
await assert.rejects(verifyOwnerMfa('fixture-factor','000000'),/не подошёл/);assert.equal(ownerVerified(),false);
await verifyOwnerMfa('fixture-factor','123456');assert.equal(ownerVerified(),true);
await signOutOwner();assert.equal(ownerNeedsMfa(),false);assert.equal(ownerCanPreviewReciters(),false);
assert.deepEqual(visibleScheduled(),RECITER_RELEASE_WEEKS[0]);
console.log('PASS: MFA setup/challenge keeps cabinet hidden until a valid second factor and server confirmation.');
console.log('PASS: the authenticated owner account previews all 18 recordings without unlocking private owner tools.');

// Exercise the dashboard itself with fixture responses, including a total that
// exceeds the displayed page. No owner session or live account data is used.
const {notificationLabels}=await import('../dist/js/notification-status.js');
const {bindOwnerCardNavigation,createOwnerCardHistory}=await import('../dist/js/owner-card-navigation.js');
const {ownerUserCard,ownerUserCardPreview,validOwnerUserId,ownerUserDate,bindOwnerNotificationInfo,bindOwnerAwardHistory}=await import('../dist/js/owner-user-card.js');
const adminSource=await readFile(new URL('../dist/js/admin.js',import.meta.url),'utf8');
const adminExecutable=adminSource.replace(/^import[^\n]*\n/gm,'').replace(/\bexport (?=(?:async )?function)/g,'')+'\n;({showAdmin,mountOwnerAccount});';
class Element {
 addEventListener(type,fn){this.listeners??=new Map();if(!this.listeners.has(type))this.listeners.set(type,new Set());this.listeners.get(type).add(fn);}
 removeEventListener(type,fn){this.listeners?.get(type)?.delete(fn);}
 constructor(tag='div',attributes={},parent=null){this.tag=tag;this.attributes=attributes;this.parent=parent;this.children=[];this.dataset={};this.open=false;this.hidden=false;this.isConnected=true;this.text='';for(const [key,value]of Object.entries(attributes))if(key.startsWith('data-'))this.dataset[key.slice(5)]=value;}
 append(...nodes){for(const child of nodes){if(child.parent)child.parent.children=child.parent.children.filter(x=>x!==child);child.parent=this;this.children.push(child);}}
 get classList(){const self=this;return{add(...names){const a=new Set((self.attributes.class||'').split(' ').filter(Boolean));names.forEach(x=>a.add(x));self.attributes.class=[...a].join(' ')},remove(...names){self.attributes.class=(self.attributes.class||'').split(' ').filter(x=>!names.includes(x)).join(' ')},toggle(name,on){if(on)this.add(name);else this.remove(name)}}}
 set innerHTML(html){this.html=String(html);this.children=[];this.text='';const stack=[this];for(const token of this.html.match(/<[^>]*>|[^<]+/g)||[]){if(token.startsWith('</')){if(stack.length>1)stack.pop();continue;}if(token.startsWith('<')){const tag=/^<([\w-]+)/.exec(token)?.[1];if(!tag)continue;const attributes={};for(const match of token.matchAll(/([\w-]+)="([^"]*)"/g))attributes[match[1]]=match[2];const parent=stack.at(-1),child=new Element(tag,attributes,parent);parent.children.push(child);if(!['input','img','br'].includes(tag)&&!token.endsWith('/>'))stack.push(child);}else stack.at(-1).text+=token;}}
 get innerHTML(){return this.html||'';}
 set textContent(value){this.text=String(value);this.children=[];}
 get textContent(){return this.text+this.children.map(child=>child.textContent).join('');}
 insertAdjacentHTML(position,html){assert.equal(position,'beforeend');const fragment=new Element();fragment.innerHTML=html;for(const child of fragment.children){child.parent=this;this.children.push(child);}}
 matches(selector){return selector.startsWith('#')?this.attributes.id===selector.slice(1):selector.startsWith('.')?(this.attributes.class||'').split(' ').includes(selector.slice(1)):selector.startsWith('[')?Object.hasOwn(this.attributes,selector.slice(1,-1)):this.tag===selector;}
 querySelectorAll(selector){const found=[];const visit=node=>{for(const child of node.children){if(child.matches(selector))found.push(child);visit(child);}};visit(this);return found;}
 querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
 setAttribute(key,value){this.attributes[key]=String(value);}
 getAttribute(key){return this.attributes[key]??null;}
 hasAttribute(key){return Object.hasOwn(this.attributes,key);}
 removeAttribute(key){delete this.attributes[key];}
 get id(){return this.attributes.id||'';}
 focus(options={}){this.focused=true;this.focusOptions=options;Element.activeElement=this;if(!options.preventScroll){for(let node=this.parent;node;node=node.parent)if(node.id==='owner-user-card')node.scrollTop=0;}}
}
function dashboard({allowed=true,mfaRequired=false,result={total:125,users:[{nickname:'Fixture',lastSignInAt:null}]},stats={total:0,stats:[]},site='',request,statsRequest=null,browser=null,verifyError=null,openRankMessage,rankRequest=async()=>null}={}){
 const app=new Element(),location={hash:'#admin',pathname:'/owner.html'},calls=[],intervals=new Map(),events=new Map(),document={hidden:false,get activeElement(){return Element.activeElement;}};let timerId=0;
 const context=createContext({...ownerUi,mountOwnerCurrentActivity:()=>({setActive(){},dispose(){}}),ownerAppActivity:async()=>({items:[]}),mountOwnerReturnCampaign:()=>()=>{},ownerGeoMembers:async()=>({}),mountOwnerVisitors,ownerVisitors:async days=>({days,guests:0,accounts:0,startedAt:new Date().toISOString(),updatedAt:new Date().toISOString()}),mountOwnerGeography:(host,options)=>{host.ownerDocument={defaultView:{}};return mountOwnerGeography(host,options);},ownerGeography:async days=>({period:days,total:0,withCity:0,withCountry:0,otherCities:0,otherCountries:0,cities:[],countries:[]}),ownerActivityView,bindOwnerActivity,mountOwnerWorkspace:(app,options)=>{app.querySelector('.admin-intro').insertAdjacentHTML('beforeend','<div id="owner-panel-home"></div><div id="owner-panel-current"></div><div id="owner-panel-teachers"></div><div id="owner-panel-team"></div><div id="owner-panel-tools"></div>');return{navigate:view=>options.onSelect(view),canLeave:()=>true,select(){},dispose(){}};},ownerUserRow,setTimeout,clearTimeout,createOwnerUserDetail:options=>createOwnerUserDetail({...options,load:async id=>({id,connected:false,hasAvatar:false,periods:{},awards:[],reciters:[]})}),actionIcon,actionLabel,mountOwnerErrorSummary:()=>{},bindOwnerNotificationInfo,bindOwnerAwardHistory,bindOwnerCardNavigation,createOwnerCardHistory,ownerUserCard,ownerUserCardPreview,competitionProfilePreview:()=> 'Public Top nick',validOwnerUserId,notificationLabels,location,Date,document,setInterval:fn=>{const id=++timerId;intervals.set(id,fn);return id},clearInterval:id=>intervals.delete(id),window:browser||{addEventListener:(event,fn)=>events.set(event,fn),removeEventListener:event=>events.delete(event)},analyticsSite:()=>site,esc:value=>String(value).replaceAll('<','&lt;').replaceAll('>','&gt;'),title:()=>'',ownerVerified:()=>allowed,verifyOwner:async()=>{if(verifyError)throw verifyError;return allowed;},URLSearchParams,onOwnerChange:fn=>{events.set('owner-change',fn);return()=>events.delete('owner-change')},ownerNeedsMfa:()=>mfaRequired,ownerMfaFactors:async()=>[],openRankMessage,ownerRankUser:rankRequest,ownerUsers:async page=>{calls.push(page);return request?request(page):result;},ownerStatistics:async days=>statsRequest?statsRequest(days):stats,signOutOwner:async()=>{allowed=false;}});
 return{app,location,calls,result,intervals,events,document,setAllowed:value=>{allowed=value;events.get('owner-change')?.()},...new Script(adminExecutable).runInContext(context)};
}
const settle=async()=>{for(let i=0;i<4;i++)await Promise.resolve();};
const outage=dashboard({allowed:false,verifyError:Error('Server unavailable')});await outage.showAdmin(outage.app);await settle();assert.ok(outage.app.querySelector('#owner-access-retry'));assert.equal(outage.app.querySelector('#owner-login'),null,'A server outage must not masquerade as signed-out');assert.equal(outage.app.querySelector('#owner-users-list'),null);assert.equal(outage.calls.length,0);outage.app.ownerDispose();

// Re-entering the cabinet from the main panel is a fresh home entry, not a
// request to resume the last section; explicit section/history URLs still work.
const reentry=dashboard({result:{total:0,users:[]}});
for(const view of ['users','activity','current','teachers','team','tools']){
 reentry.location.hash='#admin?view='+view;await reentry.showAdmin(reentry.app);await settle();
 assert.equal(reentry.app.querySelector('#owner-panel-'+view).hidden,false,'Explicit owner section remains reachable: '+view);
 reentry.location.hash='#more';reentry.events.get('hashchange')();
 reentry.location.hash='#admin';await reentry.showAdmin(reentry.app);await settle();
 assert.equal(reentry.app.querySelector('#owner-panel-home').hidden,false,'Panel re-entry returns to cabinet home after '+view);
 assert.equal(reentry.app.querySelector('#owner-panel-'+view).hidden,true);
}
reentry.location.hash='#admin?view=unknown';await reentry.showAdmin(reentry.app);await settle();assert.equal(reentry.app.querySelector('#owner-panel-home').hidden,false);
reentry.app.ownerDispose();
console.log('PASS: owner re-entry opens the section chooser after every section; explicit section links remain supported.');

const cabinet=dashboard();await cabinet.showAdmin(cabinet.app);await settle();
assert.equal(cabinet.app.querySelector('.owner-users').hidden,true);
assert.equal(cabinet.app.querySelector('#owner-users-count').textContent,'125');
assert.equal(cabinet.app.querySelectorAll('.owner-user-row').length,1);
assert.deepEqual(cabinet.calls,[1],'The protected users endpoint loads without opening the section');
cabinet.app.querySelector('#users-next').onclick();await settle();assert.deepEqual(cabinet.calls,[1,2]);assert.equal(cabinet.app.querySelector('#owner-users-count').textContent,'125');
cabinet.result.total=126;cabinet.app.querySelector('#users-refresh').onclick();await settle();assert.equal(cabinet.app.querySelector('#owner-users-count').textContent,'126');
const empty=dashboard({result:{total:0,users:[]}});await empty.showAdmin(empty.app);await settle();assert.equal(empty.app.querySelector('#owner-users-count').textContent,'0');
const denied=dashboard({allowed:false});await denied.showAdmin(denied.app);await settle();assert.deepEqual(denied.calls,[]);assert.equal(denied.app.querySelector('#owner-users-count'),null);
const unavailable=dashboard({request:async()=>{throw Error('Fixture service failure');}});await unavailable.showAdmin(unavailable.app);await settle();assert.equal(unavailable.app.querySelector('#owner-users-count').textContent,'—');
const invalid=dashboard({result:{total:'125',users:[]}});await invalid.showAdmin(invalid.app);await settle();assert.equal(invalid.app.querySelector('#owner-users-count').textContent,'—');
let finish;const departed=dashboard({request:()=>new Promise(resolve=>finish=resolve)});await departed.showAdmin(departed.app);departed.location.hash='#more';finish({total:125,users:[]});await settle();assert.equal(departed.app.querySelector('#owner-users-count').textContent,'…');
cabinet.app.querySelector('#owner-tab-users').onclick();await settle();const beforePoll=cabinet.calls.length;for(const callback of cabinet.intervals.values())callback();await settle();assert.equal(cabinet.calls.length,beforePoll+1);cabinet.document.hidden=true;for(const callback of cabinet.intervals.values())callback();await settle();assert.equal(cabinet.calls.length,beforePoll+1);cabinet.location.hash='#home';cabinet.events.get('hashchange')();assert.equal(cabinet.intervals.size,0);assert.equal(cabinet.events.size,0);
console.log('PASS: presence refresh runs only for the open foreground list and stops on navigation.');
console.log('PASS: users tab shows protected total across pages, including zero; refresh updates count; denied, unavailable and stale screens never show a guessed count.');

// A stalled Auth request is cancelled, while caller cancellation and private headers remain intact.
const {createAuthTransport}=await import('../dist/js/auth-transport.js');
let timedSignal;const boundedAuth=createAuthTransport({timeout:15,request:(_input,options)=>new Promise((_resolve,reject)=>{timedSignal=options.signal;options.signal.addEventListener('abort',()=>reject(options.signal.reason),{once:true});})});await assert.rejects(boundedAuth('https://fixture.invalid/auth/v1/token'),error=>error.name==='TimeoutError');assert.equal(timedSignal.aborted,true);
const caller=new AbortController();let forwarded;const cancelledAuth=createAuthTransport({timeout:1000,request:(_input,options)=>new Promise((_resolve,reject)=>{forwarded=options;options.signal.addEventListener('abort',()=>reject(options.signal.reason),{once:true});})});const cancelledRequest=cancelledAuth('https://fixture.invalid/auth/v1/token',{signal:caller.signal,headers:{'X-Fixture':'unchanged'},method:'POST',body:'fixture-body'});caller.abort();await assert.rejects(cancelledRequest,error=>error.name==='AbortError');assert.equal(forwarded.headers['X-Fixture'],'unchanged');assert.equal(forwarded.method,'POST');assert.equal(forwarded.body,'fixture-body');
let successSignal;const completedAuth=createAuthTransport({timeout:15,request:async(_input,options)=>{successSignal=options.signal;return Response.json({ok:true});}});assert.equal((await (await completedAuth('https://fixture.invalid')).json()).ok,true);await new Promise(resolve=>setTimeout(resolve,25));assert.equal(successSignal.aborted,false);
console.log('PASS: Auth timeout cancels a stalled request; caller abort is preserved; successful requests clear their deadline and do not alter headers or body.');

// The account has one launcher, never an embedded private cabinet.
const nested=dashboard();nested.location.hash='#account';await nested.mountOwnerAccount(nested.app);await settle();
assert.equal(nested.app.hidden,false);assert.ok(nested.app.querySelector('.owner-cabinet-launch'));assert.equal(nested.app.querySelector('.owner-account'),null);assert.deepEqual(nested.calls,[],'An account entry never reads private users');nested.setAllowed(false);assert.equal(nested.app.hidden,true);assert.equal(nested.app.querySelector('.owner-cabinet-launch'),null);
const otherAccount=dashboard({allowed:false});otherAccount.location.hash='#account';await otherAccount.mountOwnerAccount(otherAccount.app);assert.equal(otherAccount.app.hidden,true);assert.deepEqual(otherAccount.calls,[]);
const secondFactor=dashboard({allowed:false,mfaRequired:true});secondFactor.location.hash='#account?owner=1';await secondFactor.mountOwnerAccount(secondFactor.app);assert.ok(secondFactor.app.querySelector('.owner-cabinet-launch'));assert.deepEqual(secondFactor.calls,[],'MFA entry cannot load private user data');
const leftAccount=dashboard();leftAccount.location.hash='#account';await leftAccount.mountOwnerAccount(leftAccount.app);leftAccount.location.hash='#more';leftAccount.events.get('hashchange')();assert.equal(leftAccount.events.has('owner-change'),false);
console.log('PASS: one owner launcher, no duplicate disclosure, no private reads at entry, server revocation and cleanup.');

const seenAt=dashboard({result:{total:1,online:0,users:[{nickname:'Offline Fixture',online:false,lastSeenAt:'2026-10-02T09:30:00Z'}]}});await seenAt.showAdmin(seenAt.app);await settle();assert.equal(seenAt.app.querySelector('.owner-user-time').textContent,ownerUserLastSeen('2026-10-02T09:30:00Z'));assert.ok(!/Был|Синхронизация/.test(seenAt.app.querySelector('.owner-last-seen').textContent));const liveUser=dashboard({result:{total:1,online:1,users:[{nickname:'Online Fixture',online:true,lastSeenAt:'2026-10-02T09:30:00Z'}]}});await liveUser.showAdmin(liveUser.app);await settle();assert.equal(liveUser.app.querySelector('.owner-last-seen'),null);console.log('PASS: last visit is displayed below offline status, while online users have no misleading previous-visit label.');

const flat=dashboard({stats:{total:9,updatedAt:'2026-10-02T10:00:00Z',stats:[{day:'2026-10-01',visitors:7},{day:'2026-10-02',visitors:14}]},site:'https://fixture.goatcounter.com'});await flat.showAdmin(flat.app);await settle();assert.equal(flat.app.querySelectorAll('[data-view]').length,2);assert.equal(flat.app.querySelector('#owner-panel-overview'),null,'Overview no longer duplicates visits');assert.match(flat.app.querySelector('.owner-activity-summary').textContent,/За 7 дней9/,'Unique visitor total stays distinct from daily sum');assert.match(flat.app.querySelector('.owner-activity-summary').textContent,/Пик за день14/);assert.equal(flat.app.querySelectorAll('.owner-activity-bar').length,2);assert.equal(flat.app.querySelector('.owner-reports-link').attributes.href,'https://fixture.goatcounter.com');flat.app.querySelector('#owner-tab-activity').onclick();assert.equal(flat.app.querySelector('#owner-panel-activity').hidden,false);assert.equal(flat.app.querySelector('#owner-periods').hidden,false);flat.app.querySelector('#owner-tab-users').onclick();assert.equal(flat.app.querySelector('#owner-panel-users').hidden,false);assert.equal(flat.app.querySelector('#owner-periods').hidden,true);flat.app.querySelector('#owner-tab-users').onkeydown({key:'ArrowRight',preventDefault(){}});assert.equal(flat.app.querySelector('#owner-tab-activity').attributes.tabindex,'0');assert.equal(flat.app.querySelector('#owner-tab-activity').focused,true);console.log('PASS: one visits section preserves unique totals, peak, daily chart and reports; keyboard navigation remains accessible.');

const notificationCabinet=dashboard({result:{total:3,users:[{nickname:'Active',notifications:{checkedAt:'2026-10-04T01:00:00Z',enabled:true,background:true}},{nickname:'Off',notifications:{checkedAt:'2026-10-04T01:00:00Z',enabled:false}},{nickname:'Old version'}]}});await notificationCabinet.showAdmin(notificationCabinet.app);await settle();assert.equal(notificationCabinet.app.querySelectorAll('.owner-notifications').length,0,'List keeps only avatar, nickname and presence; settings live inside the profile');assert.equal(notificationCabinet.app.querySelectorAll('.owner-user-avatar').length,3);console.log('PASS: compact messenger-style rows keep notification details inside profiles.');

const firstId='11111111-1111-4111-8111-111111111111',secondId='22222222-2222-4222-8222-222222222222';
assert.equal(validOwnerUserId('bad-id'),false);assert.equal(validOwnerUserId(firstId),true);assert.equal(ownerUserDate('not a date'),'Нет данных');assert.equal(ownerUserDate(null),'Нет данных');
const cards=dashboard({result:{total:2,users:[{id:firstId,nickname:'Same name',joinedAt:'2026-10-01T09:00:00Z',lastSeenAt:null},{id:secondId,nickname:'Same name',joinedAt:'2026-10-02T09:00:00Z',lastSeenAt:'2026-10-05T10:00:00Z',online:true,notifications:{enabled:true,background:true,checkedAt:'2026-10-05T10:00:00Z'}}]}});
await cards.showAdmin(cards.app);await settle();cards.app.querySelectorAll('[data-user]')[1].onclick();
assert.equal(cards.app.querySelector('#owner-user-detail').hidden,false);assert.equal(cards.app.querySelector('#owner-user-detail').parent,cards.app,'Profile is outside all owner menu panels');assert.equal(cards.app.querySelector('#owner-users-list').hidden,true);assert.match(cards.app.querySelector('#owner-user-card').textContent,/Same nameВ сети/);assert.equal(cards.app.querySelector('#owner-user-card').querySelectorAll('.is-connected').length,2);assert.equal(cards.app.querySelector('#owner-user-name').focused,true);
cards.result.users.reverse();cards.result.users[0].online=false;await cards.app.querySelector('#owner-user-refresh').onclick();await settle();assert.match(cards.app.querySelector('#owner-user-card').textContent,/Same nameНе в сети/);assert.equal(cards.app.querySelector('#owner-user-card').querySelectorAll('.is-connected').length,2,'Refresh follows the UID despite duplicate names and reordered rows');
cards.result.users=cards.result.users.filter(row=>row.id!==secondId);await cards.app.querySelector('#owner-user-refresh').onclick();await settle();assert.match(cards.app.querySelector('#owner-user-card-status').textContent,/не обновлены/);assert.equal(cards.app.querySelector('#owner-user-card').querySelectorAll('.is-connected').length,2,'Never replace a missing user with a different row');
cards.app.querySelector('#owner-user-back').onclick();assert.equal(cards.app.querySelector('#owner-user-card').innerHTML,'');assert.equal(cards.app.querySelector('#owner-user-detail').hidden,true);assert.equal(cards.app.querySelector('#owner-users-list').hidden,false);
cards.app.querySelector('[data-user]').onclick();assert.equal(cards.app.querySelector('#owner-user-card').querySelectorAll('.is-connected').length,0);let unknownInfo=cards.app.querySelector('#owner-notification-info');assert.equal(unknownInfo.hidden,true);let statusButton=cards.app.querySelector('[data-notification-info]');statusButton.onclick();assert.match(unknownInfo.textContent,/нет данных/);assert.equal(unknownInfo.hidden,false);statusButton.onclick();assert.equal(unknownInfo.hidden,true);assert.match(cards.app.querySelector('#owner-user-card').textContent,/Последнее посещениеНет данных/);
assert.ok(!ownerUserCard({nickname:'<img src=x onerror=alert(1)>',online:false}).includes('<img'),'User-controlled names are escaped');
const cardFailure=dashboard({request:async()=>{if(cardFailure.calls.length>1)throw Error('Fixture refresh unavailable');return{total:1,users:[{id:firstId,nickname:'Saved card'}]};}});await cardFailure.showAdmin(cardFailure.app);await settle();cardFailure.app.querySelector('[data-user]').onclick();await cardFailure.app.querySelector('#owner-user-refresh').onclick();await settle();assert.match(cardFailure.app.querySelector('#owner-user-card').textContent,/Saved card/);assert.match(cardFailure.app.querySelector('#owner-user-card-status').textContent,/unavailable/);
console.log('PASS: private cards use stable IDs, distinguish unknown settings, survive polling failures and reordering, escape names and disappear on access revocation.');

// Native focus scrolls its ancestor unless preventScroll is requested. Exercise
// the actual polling/render path while the reading position is away from top.
const scrolling=dashboard({result:{total:1,users:[{id:firstId,nickname:'Reading profile',lastSeenAt:'2026-11-02T06:00:00Z'}]}});
await scrolling.showAdmin(scrolling.app);await settle();scrolling.app.querySelector('#owner-tab-users').onclick();await settle();scrolling.app.querySelector('[data-user]').onclick();await settle();
const readingSurface=scrolling.app.querySelector('#owner-user-card');readingSurface.scrollTop=640;
scrolling.result.users[0].lastSeenAt='2026-11-02T06:01:00Z';
for(const pulse of scrolling.intervals.values())pulse();await settle();
assert.equal(readingSurface.scrollTop,640,'A changed presence response must not focus-scroll the private profile back to its heading');
assert.equal(scrolling.app.querySelector('#owner-user-name').focusOptions.preventScroll,true);
scrolling.app.querySelector('#owner-user-back').onclick();scrolling.app.querySelector('[data-user]').onclick();await settle();
assert.equal(readingSurface.scrollTop,0,'A fresh profile opening starts at its own top rather than retaining the previous bottom');
console.log('PASS: presence polling keeps profile reading position and heading focus without scrolling; a new opening resets only the profile scroller.');

// A profile remains open while the user reads, scrolls or selects its content.
cards.app.querySelector('#owner-user-back').onclick();assert.equal(cards.app.querySelector('#owner-user-detail').hidden,true);assert.equal(cards.app.querySelector('[data-user]').focused,true);
let open=true,closed=0,surface={};bindOwnerCardNavigation(surface,{dismiss:()=>{open=false;closed++},isOpen:()=>open});
assert.equal(surface.onclick,null);assert.equal(surface.onpointerdown,null);assert.equal(surface.onpointerup,null);
surface.onkeydown({key:'Escape',preventDefault(){}});assert.equal(open,false);assert.equal(closed,1);
assert.doesNotMatch(ownerUserCard({nickname:'Health',appVersion:180,versionCheckedAt:'2026-10-06T10:00:00Z',lastSavedAt:'2026-10-06T09:00:00Z'}),/Синхронизация данных|Последний вход/);
assert.match(ownerUserCard({nickname:'Legacy',appVersion:180}),/Последнее посещение/);
console.log('PASS: profile content cannot dismiss the screen; explicit Back/Escape preserve focus and diagnostic states.');

for(const notifications of [null,{enabled:true,background:true,checkedAt:'bad'},{enabled:false,background:true,checkedAt:'2026-10-06T12:00:00Z'}]){let cardMarkup=ownerUserCard({nickname:'State',notifications});assert.equal((cardMarkup.match(/is-connected/g)||[]).length,0,'Unknown/disabled states cannot look connected');assert.ok(!/Последнее сохранение|Проверено/.test(cardMarkup));if(notifications===null)assert.equal((cardMarkup.match(/is-unknown/g)||[]).length,2,'Unknown prayer and delivery states use the dark check');}
assert.equal((ownerUserCard({notifications:{enabled:true,background:false,permissionDenied:true,checkedAt:'2026-10-06T12:00:00Z'}}).match(/is-connected/g)||[]).length,1,'Namaz preference and delivery are separate');
assert.match((await readFile(new URL('../dist/style.css',import.meta.url),'utf8')),/\.owner-notification-flag\.is-unknown svg\{stroke:#485572\}/,'Unknown notification checks use dark slate');
console.log('PASS: compact green/dark checks keep enabled, disabled and unknown meanings accessible; technical times removed.');

// Model asynchronous browser Back (including an iOS edge swipe), rather than
// just calling the card's close button. Fixtures contain no live account data.
function browserHistory(){
 const listeners=new Map(),entries=[{url:'https://fixture.invalid/#settings',state:null},{url:'https://fixture.invalid/#admin?view=users',state:{existing:'preserved'}}];
 let index=1,queued=0;
 const win={location:{href:entries[index].url},scrollX:0,scrollY:620,
  addEventListener(type,fn){if(!listeners.has(type))listeners.set(type,new Set());listeners.get(type).add(fn)},
  removeEventListener(type,fn){listeners.get(type)?.delete(fn)},
  scrollTo({left,top}){this.scrollX=left;this.scrollY=top},
  history:{get state(){return entries[index].state},pushState(state,_unused,url=win.location.href){entries.splice(++index);entries.push({url,state});win.location.href=url;},replaceState(state){entries[index].state=state},back(){queued++}}
 };
 const pop=()=>{win.location.href=entries[index].url;for(const fn of [...listeners.get('popstate')||[]])fn({state:entries[index].state})};
 return{win,entries,listeners,get index(){return index},get queued(){return queued},flush(){if(queued){queued--;index=Math.max(0,index-1);pop()}},forward(){index=Math.min(entries.length-1,index+1);pop()}};
}
const rankBrowser=browserHistory(),rankBack='#quran?view=reciters&filter=salah-top&period=week';
rankBrowser.win.history.pushState(null,'','https://fixture.invalid/'+rankBack);
const rankId='33333333-3333-4333-8333-333333333333',rankHash='#admin?view=profile&listener='+rankId;
rankBrowser.win.history.pushState({salahRankProfileBack:rankBack},'','https://fixture.invalid/'+rankHash);
let resolveRank;
const writes=[];
const rankCard=dashboard({browser:rankBrowser.win,openRankMessage:(_app,user)=>{writes.push(user);return true;},rankRequest:id=>{assert.equal(id,rankId);return new Promise(resolve=>{resolveRank=resolve;});}});
rankCard.location.hash=rankHash;
await rankCard.showAdmin(rankCard.app);
const pendingRankCard=rankCard.app.querySelector('#owner-user-card');
assert.match(pendingRankCard.textContent,/Public Top nick/);
assert.doesNotMatch(pendingRankCard.textContent,/From rank|Город для намаза|Пока нет данных|Загружаем/);
resolveRank({id:secondId,nickname:'From rank'});await settle();
assert.equal(rankCard.app.querySelector('#owner-user-detail').hidden,false);
assert.match(rankCard.app.querySelector('#owner-user-card').textContent,/From rank/);
assert.match(rankCard.app.querySelector('#owner-user-back').textContent,/Топ SALAH/);
assert.deepEqual(rankCard.calls,[],'A rank card does not load the whole private list');
const write=rankCard.app.querySelector('.owner-user-write');
let prevented=0;
assert.equal(write.href,'#support?owner=1');
write.onclick({preventDefault:()=>prevented++});
assert.deepEqual(writes,[secondId],'Resolve the recipient from the loaded card, never from a public listener ID');
assert.equal(prevented,1);
rankCard.setAllowed(false);
write.onclick({preventDefault:()=>prevented++});assert.equal(writes.length,1);
assert.equal(rankCard.app.querySelector('#owner-user-card').innerHTML,'','Revocation clears the loaded card');
rankCard.app.querySelector('#owner-user-back').onclick();rankCard.app.querySelector('#owner-user-back').onclick();
assert.equal(rankBrowser.queued,1,'Repeated taps consume only one history entry');
rankBrowser.flush();assert.ok(rankBrowser.win.location.href.endsWith(rankBack),'Back restores the ranking period');
rankCard.app.ownerDispose();
const fastBrowser=browserHistory();
fastBrowser.win.history.pushState(null,'','https://fixture.invalid/'+rankBack);
fastBrowser.win.history.pushState({salahRankProfileBack:rankBack},'','https://fixture.invalid/'+rankHash);
let resolveSlow;
const slowCard=dashboard({browser:fastBrowser.win,rankRequest:()=>new Promise(resolve=>{resolveSlow=resolve;})});
slowCard.location.hash=rankHash;await slowCard.showAdmin(slowCard.app);
slowCard.app.querySelector('#owner-user-back').onclick();fastBrowser.flush();
assert(fastBrowser.win.location.href.endsWith(rankBack));
slowCard.location.hash=rankBack;slowCard.app.ownerDispose();
slowCard.app.innerHTML='<section id="ranking">Ranking</section>';
resolveSlow({id:secondId,nickname:'Late profile'});await settle();
assert.equal(slowCard.app.textContent,'Ranking','A late response cannot paint over the restored ranking');

const browser=browserHistory(),backCards=dashboard({browser:browser.win,result:{total:125,users:[{id:firstId,nickname:'Private test user'}]}});
backCards.location.hash='#admin?view=users';await backCards.showAdmin(backCards.app,{isActive:()=>browser.win.location.href.includes('#admin')});await settle();
backCards.app.querySelector('#owner-tab-users').onclick();await settle();
backCards.app.querySelector('#users-next').onclick();await settle();
const openBackCard=()=>backCards.app.querySelector('[data-user]').onclick();
openBackCard();assert.ok(browser.win.location.href.endsWith('#admin?view=profile'),'Profile has a dedicated route');assert.equal(browser.index,2);assert.equal(browser.entries[2].state.existing,'preserved');assert.ok(!JSON.stringify(browser.entries).includes(firstId));assert.ok(!JSON.stringify(browser.entries).includes('Private test user'));
browser.win.scrollY=100;browser.win.history.back();browser.flush();
assert.equal(browser.win.location.href,'https://fixture.invalid/#admin?view=users','First native Back returns to the users screen');
assert.equal(backCards.app.querySelector('#owner-user-detail').hidden,true);assert.equal(backCards.app.querySelector('#owner-users-list').hidden,false);
assert.equal(browser.win.scrollY,620,'Return restores the list position');assert.match(backCards.app.querySelector('#owner-users-list').textContent,/2 \/ 3/,'Return keeps pagination');
assert.equal(backCards.app.querySelector('[data-user]').focused,true);
browser.win.history.back();browser.flush();assert.equal(browser.win.location.href,'https://fixture.invalid/#settings','Only the next Back leaves the account');
backCards.app.ownerDispose();assert.equal(browser.listeners.get('popstate').size,0,'Leaving removes the card history listener');

const clickHistory=browserHistory();let closedCards=0,activeCard=true;
const navigation=createOwnerCardHistory({win:clickHistory.win,isActive:()=>activeCard,dismiss:()=>closedCards++});
assert.equal(navigation.open(),true);navigation.open();assert.equal(clickHistory.entries.length,3,'Repeated open cannot push duplicate entries');
navigation.back();navigation.back();assert.equal(closedCards,1);assert.equal(clickHistory.queued,1,'Repeated close cannot go back twice');assert.equal(navigation.open(),false,'Wait for the pending browser traversal before reopening');
clickHistory.flush();assert.equal(clickHistory.index,1);assert.equal(navigation.open(),true);assert.equal(clickHistory.entries.length,3,'Reopen replaces the old forward entry');
navigation.back();clickHistory.flush();clickHistory.forward();assert.equal(closedCards,2);assert.ok(!clickHistory.win.history.state.salahOwnerCard,'Forward does not restore a private card from browser state');
navigation.open();activeCard=false;navigation.dispose();assert.equal(clickHistory.listeners.get('popstate').size,0);assert.ok(!clickHistory.win.history.state.salahOwnerCard);assert.equal(navigation.open(),false);
console.log('PASS: native Back returns card → same list/page/scroll → previous route; button/swipe consume one entry, rapid actions cannot skip pages, disposal removes private navigation state.');

const writeId='55555555-5555-4555-8555-555555555555';
const writeMarkup=ownerUserCard({id:writeId,nickname:'Имя с <разметкой>'});
assert.ok(writeMarkup.includes('href="#support?owner=1&amp;user='+writeId+'"'),'Compose targets the selected UUID, not its display name');
assert.match(writeMarkup,/class="button owner-user-write"/);const writeDom=new Element();writeDom.innerHTML=writeMarkup;assert.equal(writeDom.querySelector('.owner-user-write').querySelector('span').textContent,'Написать','The stable-ID compose link keeps its visible accessible label across UI bindings');
assert.ok(!ownerUserCard({id:'not-a-user',nickname:'Подделанный'}).includes('owner-user-write'),'An invalid user card has no send action');
console.log('PASS: the selected owner user card exposes an accessible Write link by stable user ID; invalid identities cannot start compose.');

await signOutOwner();await verifyOwner();globalThis.fetch=originalFetch;session={access_token:'renewal-fixture-token',user:{id:'11111111-1111-4111-8111-111111111111'}};allowed=true;needsMfa=false;await verifyOwner();
const savedClock=Date.now,changesBeforeRenewal=changed;Date.now=()=>savedClock()+61000;
try{assert.equal(ownerVerified(),false);authCallback('TOKEN_REFRESHED',session);assert.equal(changed,changesBeforeRenewal,'Same-account renewal does not collapse the disclosure');assert.equal(ownerVerified(),false,'A renewed token alone cannot extend owner authority');await verifyOwner();assert.equal(ownerVerified(),true);assert.equal(changed,changesBeforeRenewal+1,'Restoring an expired server grant immediately repaints Home controls');allowed=false;await verifyOwner();assert.equal(ownerVerified(),false,'A fresh server denial still revokes access');}finally{Date.now=savedClock;}
console.log('PASS: expired owner grants require server recheck without token-renewal authority.');

// Refresh from overview must recover users too; a failed quiet poll preserves a real snapshot.
let quietFailure=false;const stableCounts=dashboard({request:async()=>{if(quietFailure)throw Error('temporary network failure');return{total:12,online:2,users:[]};}});await stableCounts.showAdmin(stableCounts.app);await settle();stableCounts.app.querySelector('#owner-tab-users').onclick();await settle();quietFailure=true;for(const pulse of stableCounts.intervals.values())pulse();await settle();assert.equal(stableCounts.app.querySelector('#owner-users-count').textContent,'12');assert.match(stableCounts.app.querySelector('#owner-users-list').textContent,/2 в сети/);assert.match(stableCounts.app.querySelector('#users-refresh').textContent,/Повторить/);quietFailure=false;await stableCounts.app.querySelector('#users-refresh').onclick();await settle();assert.equal(stableCounts.calls.length,4);
let transportAttempts=0;const beforeRetryFetch=globalThis.fetch;globalThis.fetch=async(...args)=>{if(!args[0].includes('mode=stats'))return beforeRetryFetch(...args);if(++transportAttempts===1)throw TypeError('network');return Response.json({total:4,stats:[]});};assert.equal((await ownerStatistics()).total,4);assert.equal(transportAttempts,2);transportAttempts=0;globalThis.fetch=async(...args)=>{if(!args[0].includes('mode=stats'))return beforeRetryFetch(...args);transportAttempts++;return new Response('',{status:401});};await assert.rejects(ownerStatistics(),/Вход истёк/);assert.equal(transportAttempts,1,'An auth denial is never retried or bypassed');globalThis.fetch=beforeRetryFetch;
console.log('PASS: user refresh recovers, failed quiet refresh preserves real counts, temporary GET failures retry once and 401 remains final.');

// Statistics refresh preserves the current chart while waiting; stale results
// cannot overwrite a later period or blank a verified snapshot on failure.
let failActivity=false,deniedActivity=false,waitActivity=null;
const activityStats={total:9,stats:[{day:'2026-11-01',visitors:7},{day:'2026-11-02',visitors:14}],updatedAt:'2026-11-02T13:20:00Z'};
const stableActivity=dashboard({statsRequest:async()=>{if(deniedActivity)throw Object.assign(Error('Access denied'),{status:403});if(failActivity)throw Error('offline');if(waitActivity)await waitActivity;return activityStats;}});
await stableActivity.showAdmin(stableActivity.app);await settle();const activityHost=stableActivity.app.querySelector('#owner-activity-content'),firstChart=activityHost.children[0];
let releaseActivity;waitActivity=new Promise(r=>releaseActivity=r);const pendingActivity=stableActivity.app.querySelector('#owner-refresh').onclick();assert.equal(activityHost.children[0],firstChart,'Do not remove the chart during refresh');assert.equal(stableActivity.app.querySelector('#owner-refresh').disabled,true);releaseActivity();waitActivity=null;await pendingActivity;assert.equal(stableActivity.app.querySelector('#owner-refresh').disabled,false);
failActivity=true;const oldActivity=activityHost.textContent;await stableActivity.app.querySelector('#owner-refresh').onclick();assert.equal(activityHost.textContent,oldActivity);assert.match(stableActivity.app.querySelector('#owner-activity-status').textContent,/последние загруженные/);
failActivity=false;deniedActivity=true;await stableActivity.app.querySelector('#owner-refresh').onclick();assert.equal(activityHost.querySelector('.owner-activity-summary'),null,'A server access denial must clear private statistics');
const periodResolvers=new Map(),latestActivity=dashboard({statsRequest:days=>new Promise(resolve=>periodResolvers.set(days,resolve))});await latestActivity.showAdmin(latestActivity.app);await settle();latestActivity.app.querySelectorAll('[data-period]').find(b=>b.dataset.period==='30').onclick();periodResolvers.get(30)({...activityStats,total:30});await settle();periodResolvers.get(7)({...activityStats,total:7});await settle();assert.match(latestActivity.app.querySelector('.owner-activity-summary').textContent,/За 30 дней30/,'Late earlier-period response must not overwrite the current period');
console.log('PASS: refresh keeps the chart stable, failures keep the last snapshot, and rapid period switching rejects stale responses.');

// Entering Visits from another owner section must show statistics, not its previous city.
const visitsReentry=dashboard({result:{total:0,users:[]}});await visitsReentry.showAdmin(visitsReentry.app);await settle();
for(const destination of ['home','users','tools']){
 visitsReentry.location.hash='#admin?view=activity';visitsReentry.app.ownerHandleRoute(visitsReentry.location.hash);
 const geoHost=visitsReentry.app.querySelector('#owner-geography-content');geoHost.innerHTML='<h3 data-selected-city="">Тюмень, Россия</h3>';
 visitsReentry.app.ownerHandleRoute(visitsReentry.location.hash);assert.ok(geoHost.querySelector('[data-selected-city]'),'An unchanged route does not reset an open city');
 visitsReentry.location.hash=destination==='home'?'#admin':'#admin?view='+destination;visitsReentry.app.ownerHandleRoute(visitsReentry.location.hash);
 assert.equal(geoHost.querySelector('[data-selected-city]'),null,'Leaving Visits clears nested geography for '+destination);
 visitsReentry.location.hash='#admin?view=activity';visitsReentry.app.ownerHandleRoute(visitsReentry.location.hash);
 assert.equal(visitsReentry.app.querySelector('#owner-panel-activity').hidden,false);assert.ok(geoHost.querySelector('.owner-geography'));
}
visitsReentry.location.hash='#more';visitsReentry.events.get('hashchange')();visitsReentry.location.hash='#admin?view=activity';await visitsReentry.showAdmin(visitsReentry.app);await settle();assert.equal(visitsReentry.app.querySelector('[data-selected-city]'),null);visitsReentry.app.ownerDispose();
console.log('PASS: city → owner menu/users/system → Visits opens statistics; unchanged section route and profile source context are retained.');

const versionField=user=>{const dom=new Element();dom.innerHTML=ownerUserCard(user);const label=dom.querySelectorAll('dt').find(node=>node.textContent==='Версия SALAH');assert.ok(label,'The app version keeps its labelled profile field');return label.parent.querySelector('dd').textContent;};
assert.equal(versionField({nickname:'Health',appVersion:180,versionCheckedAt:'2026-10-06T10:00:00Z'}),'180');
assert.equal(versionField({nickname:'Unknown',appVersion:180}),'Пока нет данных','A version without its verified report time is not displayed as known');
