import{createAdhkarActivityQueue}from '../dist/js/adhkar-activity-core.js';
import{lessonAccountReturn}from '../dist/js/lesson-invitation.js';
import{hasFounderWelcomeSeen}from '../dist/js/founder-welcome-core.js';
import{accountProfileMarkup}from '../dist/js/account-summary-core.js';
import{normalizeReferralCode}from '../dist/js/account-referrals.js';
import{invitationFromHash}from '../dist/js/app-start.js';

import{bindAppSharing,appSharingMarkup}from '../dist/js/app-sharing.js';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Script,createContext} from 'node:vm';
import {createCounterSync} from '../dist/js/counter-sync-core.js';
import {createSessionGuard} from '../dist/js/auth-session.js';
import{t,setInterfaceLanguage}from '../dist/js/i18n.js';
import{uiLeaf,uiAttribute,uiMessage,setUiMessage,setUiAttribute}from '../dist/js/ui.js';
setInterfaceLanguage('ru');

const source=await readFile(new URL('../dist/js/counter-account.js',import.meta.url),'utf8');
const executable=source.replace(/^import[^\n]*\n/gm,'').replace(/\bexport /g,'')+'\n;({initCounterAccounts,showCounterAccount,counterSyncStatus,synchronizeCounters,listen:fn=>{slowMailNotice=fn;}});';
const appSource=await readFile(new URL('../dist/js/app.js',import.meta.url),'utf8');
const menuExecutable=appSource.slice(appSource.indexOf('function more(){'),appSource.indexOf('\nfunction render('))+'\n;({more});';
const decode=value=>String(value).replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
class Element {
 get parentElement(){return this.parent;}
 get nextSibling(){return this.parent?.children[this.parent.children.indexOf(this)+1]??null;}
 getAttribute(key){return this.attributes[key]??null;}
 constructor(tag='div',attributes={},parent=null){this.tag=tag;this.attributes=attributes;this.parent=parent;this.children=[];this.value=attributes.value||'';this.text='';this.disabled='disabled' in attributes;this.hidden='hidden' in attributes;}
 prepend(...nodes){for(const n of nodes.reverse()){this.children.unshift(n);n.parent=this;}}
 set href(value){this.attributes.href=String(value);}get href(){return this.attributes.href||'';}
 set className(value){this.attributes.class=String(value);}get className(){return this.attributes.class||'';}
 append(...nodes){for(const n of nodes){this.children.push(n);n.parent=this;}}
 set innerHTML(html){this.html=String(html);this.children=[];this.text='';const stack=[this];for(const token of this.html.match(/<[^>]*>|[^<]+/g)||[]){if(token.startsWith('</')){if(stack.length>1)stack.pop();continue;}if(token.startsWith('<')){const tag=/^<([\w-]+)/.exec(token)?.[1];if(!tag)continue;const attributes={};for(const match of token.slice(tag.length+1,-1).matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))attributes[match[1]]=decode(match[2]??match[3]??match[4]??'');const parent=stack.at(-1),child=new Element(tag,attributes,parent);parent.children.push(child);if(!['input','img','br'].includes(tag))stack.push(child);}else stack.at(-1).text+=decode(token);}}
 get innerHTML(){return this.html||'';}
 set textContent(value){this.text=String(value);this.children=[];}
 get textContent(){return this.text+this.children.map(child=>child.textContent).join('');}
 matches(selector){const attr=/^(\w+)?\[([^=\]]+)(?:=([^\]]+))?\]$/.exec(selector);if(attr)return(!attr[1]||attr[1]===this.tag)&&Object.hasOwn(this.attributes,attr[2])&&(attr[3]===undefined||this.attributes[attr[2]]===attr[3].replaceAll('"',''));return selector.startsWith('#')?this.attributes.id===selector.slice(1):selector.startsWith('.')?(this.attributes.class||'').split(' ').includes(selector.slice(1)):this.tag===selector;}
 querySelectorAll(selector){const found=[];const visit=node=>{for(const child of node.children){if(child.matches(selector))found.push(child);visit(child);}};visit(this);return found;}
 querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
 checkValidity(){return this.attributes.type!=='email'||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.value.trim());}
 setAttribute(name,value){this.attributes[name]=String(value);}
 removeAttribute(name){delete this.attributes[name];}
 focus(){this.focused=true;}
 async submit(){return this.onsubmit({currentTarget:this,preventDefault(){}});}
}
class Storage {data=new Map();getItem(key){return this.data.get(key)??null;}setItem(key,value){this.data.set(key,String(value));}removeItem(key){this.data.delete(key);}}
function deferred(){let resolve;const promise=new Promise(done=>resolve=done);return{promise,resolve};}
function browser(){
 const app=new Element(),location={hash:'#account',pathname:'/salah/',search:''},storage=new Storage();
 const listeners=new Map(),window={addEventListener(type,callback){if(!listeners.has(type))listeners.set(type,[]);listeners.get(type).push(callback);},dispatchEvent(event){for(const callback of listeners.get(event.type)||[])callback(event);}};
 const fixture={now:0,session:null,otpError:null,verifyError:null,passwordError:null,verifySession:true,otpGate:null,verifyGate:null,passwordGate:null,sessionGate:null,mail:[],codes:[],passwords:[],updates:[],updateError:null,updateGate:null,factors:[],factorError:null,levelError:null,level:{currentLevel:"aal1",nextLevel:"aal1"},syncGate:null,syncRequests:0,userChecks:0,refreshes:0,refreshError:null,refreshGate:null,signOuts:[]};
 const confirmed=(email,nickname='Fixture')=>({access_token:'fixture-token',user:{id:'11111111-1111-4111-8111-111111111111',email,email_confirmed_at:'2026-10-02T01:00:00Z',user_metadata:{nickname}}});
 const auth={onAuthStateChange(fn){fixture.authEvent=fn;},
  getSession:async()=>{if(fixture.sessionGate)await fixture.sessionGate.promise;return{data:{session:fixture.session},error:null};},
  getUser:async token=>{fixture.userChecks++;assert.equal(token,fixture.session?.access_token);const user=fixture.session?.user;if(fixture.refreshGate)await fixture.refreshGate.promise;return{data:{user},error:fixture.refreshError};},
  refreshSession:async()=>{fixture.refreshes++;if(fixture.refreshGate)await fixture.refreshGate.promise;return{data:{session:fixture.session},error:fixture.refreshError};},
  signInWithOtp:async options=>{fixture.mail.push(options);if(fixture.otpGate)await fixture.otpGate.promise;return{data:{user:null,session:null},error:fixture.otpError};},
  verifyOtp:async options=>{fixture.codes.push(options);if(fixture.verifyGate)await fixture.verifyGate.promise;if(fixture.verifyError)return{error:fixture.verifyError};if(!fixture.verifySession)return{data:{session:null},error:null};fixture.session=confirmed(options.email);return{data:{session:fixture.session},error:null};},
  signInWithPassword:async options=>{fixture.passwords.push(options);if(fixture.passwordGate)await fixture.passwordGate.promise;if(fixture.passwordError)return{error:fixture.passwordError};fixture.session=confirmed(options.email);return{data:{session:fixture.session},error:null};},
  mfa:{listFactors:async()=>({data:{totp:fixture.factors},error:fixture.factorError}),getAuthenticatorAssuranceLevel:async()=>({data:fixture.level,error:fixture.levelError})},
  updateUser:async options=>{fixture.updates.push(options);if(fixture.updateGate)await fixture.updateGate.promise;if(fixture.updateError)return{error:fixture.updateError};fixture.session.user.user_metadata={...fixture.session.user.user_metadata,...options.data};return{error:null};},
  signOut:async options=>{fixture.signOuts.push(options);fixture.session=null;return{error:null};}
 };
 const navigator={onLine:true};class FixtureDate extends Date{static now(){return fixture.now;}}
 const context=createContext({t,uiLeaf,uiAttribute,uiMessage,setUiMessage,setUiAttribute,teamPreviewVerified:()=>false,teamPreviewNews:{refresh(){},open(){}},createAdhkarActivityQueue,mountAccountLessonLink:()=>{},lessonAccountReturn,hasFounderWelcomeSeen,accountProfileMarkup,mountQrScanner:(area,options)=>{fixture.scannerOptions=options;},setQrApproval:request=>{fixture.qrApproval=request;},history:{state:{},replaceState(state,title,url){if(fixture.restrictedHistory)throw Error('History unavailable');fixture.qrUrl=url;location.hash=url.slice(url.indexOf('#'));}},mountAccountAwards:()=>{},mountAccountAvatar:()=>{},mountAccountDevices:(area,options)=>{fixture.deviceMount=options.mountIn;const panel=new Element('details');panel.innerHTML='<div class="account-device-body"></div>';options.mountIn.append(panel);return panel;},captureQrApproval:()=>false,hasQrApproval:()=>!!fixture.qrApproval,mountQrApproval:async(area,session)=>{fixture.qrMounted=!!session;fixture.qrGate?.resolve();return true;},mountQrLogin:()=>{},stopQrLogin:()=>{},Date:FixtureDate,location,document:{addEventListener(){},get hidden(){return !!fixture.hidden;},createElement:tag=>new Element(tag),getElementById:id=>app.querySelector('#'+id)},window,navigator,crypto:{randomUUID:()=> '22222222-2222-4222-8222-222222222222'},localStorage:storage,URLSearchParams,mountStaffEntry:async container=>{assert.ok(container);container.hidden=true;},mountOwnerAccount:async container=>{assert.ok(container);container.hidden=true;},createCounterSync,accountAuthClient:()=>({auth}),checkAccountSession:createSessionGuard({getAuth:()=>auth,now:()=>fixture.now}),OWNER_PROJECT_URL:'https://fixture.invalid',OWNER_PUBLIC_KEY:'fixture-public-key',Event,AbortSignal,Response,
  fetch:async(url,options)=>{assert.equal(url,'https://fixture.invalid/functions/v1/adhkar-sync');assert.equal(options.cache,'no-store');assert.equal(options.credentials,'omit');fixture.syncRequests++;if(fixture.syncGate)await fixture.syncGate.promise;return Response.json({totals:{}});},
  esc:value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])),setTimeout:(fn,delay)=>fixture.arm?.(fn,delay)??0,clearTimeout(id){fixture.cancel?.(id);},setInterval:(fn,delay)=>{if(delay===30000)fixture.periodic=fn;return 0;}});
 Object.assign(context,{normalizeReferralCode,invitationFromHash});
 return{app,location,window,navigator,fixture,select:selector=>app.querySelector(selector),...new Script(executable).runInContext(context)};
}
function menu(b){const app=new Element(),context=createContext({t,teamPreviewVerified:()=>false,teamPreviewNews:{refresh(){},open(){}},releaseHighlightMarkup:()=>'',bindReleaseHighlight(){},mountMenuAvatar(){},syncAvatarSession(){},app,window:b.window,currentRoute:'more',counterSyncStatus:b.counterSyncStatus,esc:value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])),ownerVerified:()=>false,settingsIcon:()=>'<svg aria-hidden="true"></svg>',ownerReleaseCard:{refresh(){}},title:()=>'',bindAppSharing,appSharingMarkup,mountAccountReferrals(_area,{userId,title}){b.fixture.referralUserId=userId;b.fixture.referralTitle=title;}});const screen=new Script(menuExecutable).runInContext(context);context.render=()=>screen.more();screen.more();return{app,...screen};}
async function open(b){await b.showCounterAccount(b.app);assert.equal(b.select('#counter-account-heading').textContent,'Вход и регистрация');assert.ok(b.select('#counter-account-nickname'));assert.ok(b.select('#counter-account-email'));assert.match(b.app.textContent,/Подтвердите почту кодом из письма/);assert.doesNotMatch(b.app.textContent,/сч[её]т|азкар|подписк|Какие данные сохраняются/i);}
async function requestCode(b){const form=b.select('#counter-account-email-form');form.querySelector('#counter-account-nickname').value='  Fixture Nick  ';form.querySelector('input[type=email]').value=' fixture@example.test ';await form.submit();return form;}
async function confirm(b,token='123456'){const form=b.select('#counter-account-email-form');form.querySelector('input').value=token;await form.submit();}
const successful=browser();await open(successful);const accountMenu=menu(successful),firstEntry=accountMenu.app.querySelector('.list-button');assert.equal(firstEntry.attributes.href,'#account');assert.ok(firstEntry.matches('.account-entry'));assert.match(firstEntry.textContent,/Вход и регистрацияЛичный аккаунт SALAH/);const savedMailForm=await requestCode(successful);
assert.equal(successful.fixture.mail.length,1);assert.equal(successful.fixture.mail[0].email,'fixture@example.test');assert.equal(successful.fixture.mail[0].options.shouldCreateUser,true);assert.equal(successful.fixture.mail[0].options.data.nickname,'Fixture Nick');
assert.ok(successful.select('#counter-email-code').focused);assert.match(successful.select('#account-sync-status').textContent,/Письмо с кодом отправлено/);
assert.doesNotMatch(successful.app.textContent,/сч[её]т|азкар|подписк/i);assert.equal(successful.select('#counter-account-email-form').querySelector('button').textContent,'Подтвердить и войти');
await successful.synchronizeCounters();assert.doesNotMatch(successful.app.textContent,/сч[её]т|азкар|подписк/i);assert.match(successful.select('#account-sync-status').textContent,/Письмо с кодом отправлено/);
assert.equal(successful.counterSyncStatus().signedIn,false);assert.equal(successful.fixture.syncRequests,0);assert.equal(successful.select('#counter-profile'),null,'Sending the code cannot display a signed-in account');
assert.equal(successful.select('#counter-account-authorized'),null);assert.doesNotMatch(accountMenu.app.textContent,/Авторизован/);
const savedCode=successful.select('#counter-email-code');savedCode.value='123456';await successful.showCounterAccount(successful.app);assert.equal(successful.select('#counter-account-email-form'),savedMailForm);assert.equal(successful.select('#counter-email-code'),savedCode);assert.equal(savedCode.value,'123456');assert.match(savedMailForm.textContent,/fixture@example.test/);assert.equal(successful.fixture.mail.length,1,'Returning from mail must not send another code');
await confirm(successful);assert.equal(successful.fixture.codes[0].type,'email');assert.equal(successful.fixture.codes[0].email,'fixture@example.test');assert.equal(successful.fixture.codes[0].token,'123456');assert.equal(successful.counterSyncStatus().signedIn,true);assert.equal(successful.select('#counter-account-heading').textContent,'Мой аккаунт');assert.equal(successful.select('#counter-profile-nick').value,'Fixture Nick');assert.equal(successful.select('#account-profile-name').textContent,'Fixture Nick');assert.ok(successful.fixture.deviceMount);assert.ok(successful.fixture.scannerOptions.entryButton,'Device connect uses nested QR entry');assert.match(successful.select('#counter-account-out').attributes.class,/account-delete-button/);successful.select('#account-profile-edit').onclick();assert.equal(successful.select('.account-details').open,true);assert.equal(successful.select('#counter-profile-nick').focused,true);await successful.synchronizeCounters();assert.ok(successful.fixture.syncRequests>0);assert.equal(successful.select('#counter-email-code'),null);
assert.equal(successful.select('#account-form-area').children[0].attributes.id,'account-owner-panel','The verified owner launch slot is first, before avatar, statistics and awards');assert.equal(successful.select('#counter-account-authorized'),null,'Signed-in text label is removed');assert.equal(successful.select('#counter-account-verified').hidden,false,'Verified badge appears beside the account title');assert.equal(successful.select('#counter-account-verified').attributes['aria-label'],'Вход выполнен');assert.equal(successful.select('#account-form-area').querySelector('summary').textContent,'Данные аккаунта');const accountMenuEntry=accountMenu.app.querySelector('.list-button');assert.equal(accountMenuEntry.textContent,'Fixture Nick');assert.doesNotMatch(accountMenu.app.textContent,/Отправить ссылку/);assert.ok(accountMenuEntry.matches('.account-entry-compact'));assert.doesNotMatch(accountMenuEntry.textContent,/Авторизован|изменить ник/);const profile=successful.select('#counter-profile'),saveNick=profile.querySelector('button'),nickInput=profile.querySelector('input');assert.equal(saveNick.textContent,'');assert.equal(saveNick.attributes['aria-label'],'Ник сохранён');assert.equal(saveNick.attributes['data-dirty'],'false');assert.equal(saveNick.disabled,true,'Unchanged nickname needs no save');nickInput.value='Edited Fixture Nick';nickInput.oninput();assert.equal(saveNick.disabled,false,'Changed nickname can be confirmed by tapping the check');assert.equal(saveNick.attributes['aria-label'],'Сохранить ник');assert.equal(saveNick.attributes['data-dirty'],'true');await profile.submit();assert.equal(successful.fixture.session.user.user_metadata.nickname,'Edited Fixture Nick');assert.equal(saveNick.textContent,'');assert.equal(saveNick.attributes['aria-label'],'Ник сохранён');assert.equal(saveNick.attributes['data-dirty'],'false');assert.equal(saveNick.disabled,true);nickInput.value='Changed again';nickInput.oninput();assert.equal(saveNick.attributes['aria-label'],'Сохранить ник');assert.equal(saveNick.attributes['data-dirty'],'true');assert.equal(saveNick.disabled,false);
await successful.select('#counter-account-out').onclick();assert.equal(successful.select('#counter-account-heading').textContent,'Вход и регистрация');assert.ok(successful.select('#counter-account-email'));assert.equal(successful.counterSyncStatus().signedIn,false);
assert.match(accountMenu.app.querySelector('.list-button').textContent,/Вход и регистрация/);assert.doesNotMatch(accountMenu.app.textContent,/Авторизован/);
const editing=browser();await open(editing);editing.select('#counter-account-email').value='draft@example.test';editing.select('#counter-account-nickname').value='Draft';const draftForm=editing.select('#counter-account-email-form');await editing.showCounterAccount(editing.app);assert.equal(editing.select('#counter-account-email-form'),draftForm);assert.equal(editing.select('#counter-account-email').value,'draft@example.test');assert.equal(editing.select('#counter-account-nickname').value,'Draft');await requestCode(editing);await editing.select('#counter-email-change').onclick();assert.ok(editing.select('#counter-account-email'));assert.equal(editing.select('#counter-email-code'),null);

assert.equal(editing.select('#counter-account-nickname').value,'Fixture Nick');
assert.equal(editing.select('#counter-account-email').focused,true);
assert.equal(editing.fixture.mail.length,1,'Changing address must not send an email automatically');
const nextAddress='available@example.test';
editing.select('#counter-account-email').value=nextAddress;
await editing.select('#counter-account-email-form').submit();
assert.equal(editing.fixture.mail.length,2);
assert.equal(editing.fixture.mail[1].email,nextAddress);
assert.equal(editing.fixture.mail[1].options.data.nickname,'Fixture Nick');
await confirm(editing);
assert.equal(editing.fixture.codes.at(-1).email,nextAddress,'The confirmation is bound to the new address');
assert.equal(editing.counterSyncStatus().nickname,'Fixture Nick');
const scan=browser();
scan.location.hash='#account?ref=SALAH-12AB34CD';
await open(scan);
assert.equal(scan.location.hash,'#account');
assert.equal(scan.select('#counter-account-invite').value,'SALAH-12AB34CD');
assert.equal(scan.fixture.mail.length,0);
scan.select('#counter-account-invite').value='SALAH-DDEEFF00';
scan.location.hash='#account?ref=SALAH-12AB34CD';
await scan.showCounterAccount(scan.app);
assert.equal(scan.location.hash,'#account');
await requestCode(scan);
assert.equal(scan.fixture.mail[0].options.data.salah_invite_code,'SALAH-DDEEFF00');
await confirm(scan);
scan.location.hash='#account?ref=SALAH-ABCDABCD';
await scan.showCounterAccount(scan.app);
assert.equal(scan.location.hash,'#account');
assert.equal(scan.select('#counter-account-invite'),null);
assert.equal(scan.fixture.mail.length,1);
const noCode=browser();
noCode.location.hash='#account?ref=SALAH-1234ABCD';
await open(noCode);
noCode.select('#counter-account-invite').value='';
await requestCode(noCode);
assert.equal(noCode.fixture.mail[0].options.data.salah_invite_code,undefined,'An invitee can decline');
// A second invite received during verification must not become a hidden
// default when the user corrects the email and declines the first invitation.
const waitingInvite=browser();
waitingInvite.location.hash='#account?ref=SALAH-1234ABCD';
await open(waitingInvite);
await requestCode(waitingInvite);
const pendingCode=waitingInvite.select('#counter-email-code');
assert.ok(pendingCode);
waitingInvite.location.hash='#account?ref=SALAH-9988AABB';
await waitingInvite.showCounterAccount(waitingInvite.app);
assert.equal(waitingInvite.location.hash,'#account','Consume the stale invite while waiting for mail');
assert.equal(waitingInvite.select('#counter-email-code'),pendingCode);
waitingInvite.fixture.now+=60001;
await waitingInvite.select('#counter-email-resend').onclick();
assert.equal(waitingInvite.fixture.mail[1].options.data.salah_invite_code,'SALAH-1234ABCD');
await waitingInvite.select('#counter-email-change').onclick();
assert.equal(waitingInvite.select('#counter-account-invite').value,'SALAH-1234ABCD');
waitingInvite.select('#counter-account-invite').value='';
await waitingInvite.showCounterAccount(waitingInvite.app);
assert.equal(waitingInvite.select('#counter-account-invite').value,'');
await requestCode(waitingInvite);
assert.equal(waitingInvite.fixture.mail[2].options.data.salah_invite_code,undefined);
console.log('PASS referral declined after OTP return and email change stays empty');
const restrictedInvite=browser();
restrictedInvite.fixture.restrictedHistory=true;
restrictedInvite.location.hash='#account?ref=SALAH-1234ABCD';
await open(restrictedInvite);
assert.equal(restrictedInvite.select('#counter-account-invite').value,'SALAH-1234ABCD');
restrictedInvite.select('#counter-account-invite').value='';
await restrictedInvite.showCounterAccount(restrictedInvite.app);
assert.equal(restrictedInvite.select('#counter-account-invite').value,'','Restricted history must not restore a declined code on resume');
await requestCode(restrictedInvite);
restrictedInvite.location.hash='#account?ref=SALAH-9988AABB';
await restrictedInvite.showCounterAccount(restrictedInvite.app);
await restrictedInvite.select('#counter-email-change').onclick();
await restrictedInvite.showCounterAccount(restrictedInvite.app);
await requestCode(restrictedInvite);
assert(restrictedInvite.fixture.mail.every(m=>!m.options.data.salah_invite_code));
const otherPhone=browser();
await open(otherPhone);
assert.ok(!otherPhone.select('#counter-account-invite').value);
otherPhone.location.hash='#account?ref=SALAH-1234ABCD';
await otherPhone.showCounterAccount(otherPhone.app);
await requestCode(otherPhone);
assert.equal(otherPhone.fixture.mail[0].options.data.salah_invite_code,'SALAH-1234ABCD');
for(const query of ['ref=SALAH-AB','ref=SALAH-12AB34CD&ref=SALAH-22334455','ref=SALAH-12AB34CD&owner=1','ref=SALAH-12AB34CD&qr=x']){
 const invalid=browser();invalid.location.hash='#account?'+query;await open(invalid);
 assert.ok(!invalid.select('#counter-account-invite').value);
}
const referral=browser();referral.location.hash='#account?ref=SALAH-12AB34CD';await open(referral);
referral.select('#counter-account-invite').value='wrong';
await requestCode(referral);
assert.equal(referral.fixture.mail.length,0);
assert.equal(referral.select('#counter-account-invite').focused,true);
referral.select('#counter-account-invite').value='salah-12ab34cd';
await requestCode(referral);
assert.equal(referral.fixture.mail[0].options.data.salah_invite_code,'SALAH-12AB34CD');
referral.fixture.now=60001;
await referral.select('#counter-email-resend').onclick();
assert.equal(referral.fixture.mail[1].options.data.salah_invite_code,'SALAH-12AB34CD');
await referral.select('#counter-email-change').onclick();
assert.equal(referral.select('#counter-account-invite').value,'SALAH-12AB34CD');
await requestCode(referral);
await confirm(referral);
assert.equal(referral.fixture.referralUserId,undefined,'Account details no longer mount the Adjr panel');
menu(referral);
assert.equal(referral.fixture.referralUserId,referral.counterSyncStatus().userId);
assert.equal(referral.fixture.referralTitle,'referralUi.ajr');
assert.equal(referral.select('#counter-account-invite'),null);
assert.equal(successful.fixture.mail[0].options.data.salah_invite_code,undefined);
console.log('PASS: optional referral code survives a registration resend and email edit, and remains separate from signed-in account details.');
const blockedChange=browser();await open(blockedChange);await requestCode(blockedChange);
blockedChange.fixture.verifyGate=deferred();blockedChange.fixture.verifyError={code:'otp_expired',status:400};
const verifyingChange=confirm(blockedChange),changeControl=blockedChange.select('#counter-email-change');
assert.equal(changeControl.disabled,true);
changeControl.onclick();assert.ok(blockedChange.select('#counter-email-code'));
blockedChange.fixture.verifyGate.resolve();await verifyingChange;
assert.equal(changeControl.disabled,false);
changeControl.onclick();assert.equal(blockedChange.select('#counter-account-nickname').value,'Fixture Nick');
console.log('PASS: changing the email preserves the nickname and keeps code verification bound to the new address.');

const passwordSuccess=browser();await open(passwordSuccess);const goodPasswordForm=passwordSuccess.select('#counter-account-login');goodPasswordForm.querySelector('input[type=email]').value='fixture@example.test';goodPasswordForm.querySelector('input[type=password]').value='fixture-password';await goodPasswordForm.submit();assert.equal(passwordSuccess.select('#counter-account-heading').textContent,'Мой аккаунт');assert.equal(passwordSuccess.select('#counter-account-login'),null);

for(const mode of ['invalid','expired','unconfirmed']){
 const b=browser();await open(b);await requestCode(b);if(mode==='expired')b.fixture.verifyError={code:'otp_expired',status:403,message:'Private provider failure'};if(mode==='unconfirmed')b.fixture.verifySession=false;await confirm(b,mode==='invalid'?'abc':'123456');
 assert.match(b.select('#account-sync-status').textContent,mode==='invalid'?/от 6 до 8 цифр/:/Код неверен или истёк/);assert.equal(b.select('#counter-email-code').value,mode==='invalid'?'abc':'123456');assert.equal(b.select('#counter-account-email-form').querySelector('button').disabled,false);assert.equal(b.counterSyncStatus().signedIn,false);assert.equal(b.fixture.syncRequests,0);assert.equal(b.fixture.updates.length,0);assert.doesNotMatch(b.app.textContent,/Private provider failure/);if(mode==='invalid')assert.equal(b.fixture.codes.length,0);
}
for(const error of [{status:402,message:'Private restriction'},{status:429,code:'over_request_rate_limit',message:'Private limit'},{status:503,message:'Private service error'},{name:'AuthRetryableFetchError',message:'Private network error'},{code:'request_timeout',message:'Private timeout'},Error('Private unknown failure')]){
 const b=browser();await open(b);await requestCode(b);b.fixture.verifyError=error;await confirm(b);if(error.status===402)assert.match(b.select('#account-sync-status').textContent,/Сервис входа временно недоступен/);
 assert.equal(b.select('#counter-email-code').value,'123456');assert.doesNotMatch(b.select('#account-sync-status').textContent,/Код неверен|истёк|Private/);assert.equal(b.select('#counter-account-email-form').querySelector('button').disabled,false);assert.equal(b.select('#counter-email-resend').disabled,true,'Verification failures do not bypass the resend cooldown');assert.match(b.select('#counter-email-resend').textContent,/60 с/);assert.equal(b.fixture.mail.length,1);assert.equal(b.fixture.syncRequests,0);
 b.fixture.verifyError=null;await confirm(b);assert.equal(b.counterSyncStatus().signedIn,true);assert.equal(b.fixture.mail.length,1,'A transient failure must not force another email');
}
const offlineCode=browser();await open(offlineCode);await requestCode(offlineCode);offlineCode.navigator.onLine=false;await confirm(offlineCode);assert.equal(offlineCode.fixture.codes.length,0);assert.equal(offlineCode.select('#counter-email-code').value,'123456');assert.match(offlineCode.select('#account-sync-status').textContent,/Нет соединения/);
const serialCode=browser();await open(serialCode);await requestCode(serialCode);serialCode.fixture.now=60001;serialCode.fixture.verifyGate=deferred();const firstVerify=confirm(serialCode);await confirm(serialCode);await serialCode.select('#counter-email-resend').onclick();assert.equal(serialCode.fixture.codes.length,1);assert.equal(serialCode.fixture.mail.length,1);assert.equal(serialCode.select('#counter-email-resend').disabled,true);assert.match(serialCode.select('#counter-account-email-form').querySelector('button').textContent,/Проверяем код/);serialCode.fixture.verifyGate.resolve();await firstVerify;assert.equal(serialCode.counterSyncStatus().signedIn,true);
console.log('PASS: malformed codes do not call Auth; offline/429/server/timeout/network failures retain the code for retry without a new email; verification and resend cannot race; success requires a confirmed session.');
const failedMail=browser();failedMail.fixture.otpError=Error('Private SMTP failure');await open(failedMail);await requestCode(failedMail);assert.match(failedMail.select('#account-sync-status').textContent,/Не удалось отправить письмо/);assert.equal(failedMail.select('#counter-email-code'),null);assert.equal(failedMail.select('#counter-account-email-form').querySelector('button').disabled,false);assert.doesNotMatch(failedMail.app.textContent,/Private SMTP failure/);
const failedPassword=browser();failedPassword.fixture.passwordError={code:'invalid_credentials',status:400,message:'Private auth failure'};await open(failedPassword);const passwordForm=failedPassword.select('#counter-account-login');passwordForm.querySelector('input[type=email]').value='fixture@example.test';passwordForm.querySelector('input[type=password]').value='fixture-password';await passwordForm.submit();assert.match(failedPassword.select('#account-sync-status').textContent,/Проверьте почту и пароль/);assert.equal(passwordForm.querySelector('input[type=password]').value,'');assert.equal(passwordForm.querySelector('button').disabled,false);assert.equal(failedPassword.fixture.syncRequests,0);assert.doesNotMatch(failedPassword.app.textContent,/Private auth failure/);

// The app reuses one container. An old response must not replace a different
// route or a newly opened account screen in that same container.
const sending=browser();await open(sending);sending.fixture.otpGate=deferred();const pendingMail=requestCode(sending);sending.location.hash='#more';sending.app.innerHTML='<p id="new-screen">Ещё</p>';sending.fixture.otpGate.resolve();await pendingMail;assert.equal(sending.select('#new-screen').textContent,'Ещё');assert.equal(sending.select('#counter-email-code'),null);
const returned=browser();await open(returned);returned.fixture.otpGate=deferred();const oldMail=requestCode(returned);returned.location.hash='#more';returned.app.innerHTML='<p>Ещё</p>';returned.location.hash='#account';await returned.showCounterAccount(returned.app);returned.fixture.otpGate.resolve();await oldMail;assert.ok(returned.select('#counter-account-email'));assert.equal(returned.select('#counter-email-code'),null);assert.doesNotMatch(returned.select('#account-sync-status').textContent,/Письмо с кодом отправлено/);
const verifying=browser();await open(verifying);await requestCode(verifying);verifying.fixture.verifyGate=deferred();const oldVerification=confirm(verifying);verifying.location.hash='#more';verifying.app.innerHTML='<p id="new-screen">Ещё</p>';verifying.fixture.verifyGate.resolve();await oldVerification;assert.equal(verifying.select('#new-screen').textContent,'Ещё');assert.equal(verifying.select('#counter-profile'),null);
const opening=browser();opening.fixture.sessionGate=deferred();const oldOpening=opening.showCounterAccount(opening.app);opening.location.hash='#more';opening.app.innerHTML='<p>Ещё</p>';opening.location.hash='#account';const newOpening=opening.showCounterAccount(opening.app);opening.fixture.sessionGate.resolve();await Promise.all([oldOpening,newOpening]);assert.ok(opening.select('#counter-account-email'));assert.equal(opening.select('#counter-account-heading').textContent,'Вход и регистрация');
const pendingRepaint=browser();pendingRepaint.fixture.sessionGate=deferred();const firstPaint=pendingRepaint.showCounterAccount(pendingRepaint.app),pendingArea=pendingRepaint.select('#account-form-area');await pendingRepaint.showCounterAccount(pendingRepaint.app);assert.equal(pendingRepaint.select('#account-form-area'),pendingArea);pendingRepaint.fixture.sessionGate.resolve();await firstPaint;assert.equal(pendingRepaint.select('#account-form-area'),pendingArea);assert.ok(pendingRepaint.select('#counter-account-email'));
const unconfirmedSession=browser();unconfirmedSession.fixture.session={access_token:'fixture-token',user:{id:'11111111-1111-4111-8111-111111111111',email:'fixture@example.test',email_confirmed_at:null,user_metadata:{}}};await open(unconfirmedSession);assert.equal(unconfirmedSession.counterSyncStatus().signedIn,false);assert.equal(unconfirmedSession.select('#counter-account-authorized'),null);assert.equal(unconfirmedSession.select('#counter-account-verified').hidden,true,'Unconfirmed sessions do not show the verified badge');assert.doesNotMatch(menu(unconfirmedSession).app.textContent,/Авторизован/);
const accountLayout=await readFile(new URL('../dist/style.css',import.meta.url),'utf8');
assert.match(accountLayout,/\.owner-login #account-form-area\{display:grid;gap:8px/,'Account actions share a compact grid');
assert.match(accountLayout,/\.owner-login #account-owner-panel>\.owner-account>summary,\.owner-login \.account-details>summary,\.owner-login #counter-account-out\{box-sizing:border-box;display:flex;align-items:center;width:100%;min-height:60px;padding:12px 16px;text-align:left/,'Owner dashboard, account details and logout align to the same row');
assert.match(accountLayout,/\.owner-login #account-owner-panel>\.owner-account>summary\{[^}]*linear-gradient\(125deg/,'Owner dashboard is visually elevated as a button');
console.log('PASS: first prominent entry updates after confirmed login/logout; authorized account shows editable nickname and profile; email code then confirmed account, no cloud before confirmation; safe code/send/password failures; mail-app return preserves forms; route changes reject stale responses. No email or network requests sent.');

// A slow request is distinct from inbox delivery. Timers must not outlive the form.
const waiting=browser();await open(waiting);
const tasks=new Map();let sequence=0;
waiting.fixture.arm=(fn,delay)=>{tasks.set(++sequence,{fn,delay});return sequence;};
waiting.fixture.cancel=id=>tasks.delete(id);
const runDelay=delay=>{
 const entry=[...tasks].find(([,task])=>task.delay===delay);
 assert.ok(entry,'Expected timer at '+delay);
 tasks.delete(entry[0]);entry[1].fn();
};
const observed=[];
waiting.fixture.otpGate=deferred();
const pending=requestCode(waiting);
assert.ok([...tasks.values()].some(t=>t.delay===8000),'Long server wait must be observable');
waiting.listen((...args)=>{observed.push(args);throw Error('Observer failed');});
waiting.fixture.now=8000;runDelay(8000);
assert.deepEqual(observed,[[]]);
assert.match(waiting.select('#account-sync-status').textContent,/ответа сервера/);
assert.equal(waiting.fixture.mail.length,1);
waiting.fixture.otpGate.resolve();await pending;
const retryButton=waiting.select('#counter-email-resend');
assert.match(retryButton.textContent,/60 с/);assert.equal(retryButton.disabled,true);
waiting.fixture.now+=59000;runDelay(1000);assert.match(retryButton.textContent,/ 1 с/);
waiting.fixture.now+=1500;runDelay(1000);assert.equal(retryButton.disabled,false);
assert.equal(retryButton.textContent,'Отправить новый код');
waiting.fixture.otpGate=deferred();
const resendSlow=retryButton.onclick();runDelay(8000);assert.deepEqual(observed,[[],[]]);
waiting.fixture.otpGate.resolve();await resendSlow;
waiting.select('#counter-email-change').onclick();
assert.equal(waiting.select('#counter-email-resend'),null);
assert.ok(![...tasks.values()].some(x=>x.delay===1000),'No stale countdown');
waiting.fixture.otpGate=deferred();const leaving=requestCode(waiting);
waiting.location.hash='#more';runDelay(8000);assert.equal(observed.length,2);
waiting.fixture.otpGate.resolve();await leaving;
console.log('PASS: delayed initial and repeat requests, isolated observer, returning after sleep and cancellation.');

const restricted=browser();await open(restricted);
restricted.fixture.otpError={status:402,message:'Private restriction'};
const restrictedForm=await requestCode(restricted);
assert.match(restricted.select('#account-sync-status').textContent,/Сервис входа временно недоступен/);
assert.doesNotMatch(restricted.app.textContent,/через минуту|Private restriction/);
assert.equal(restricted.fixture.mail.length,1);
assert.equal(restrictedForm.querySelector('button').disabled,false);
const blockedResend=browser();await open(blockedResend);await requestCode(blockedResend);
blockedResend.fixture.now=61000;blockedResend.fixture.otpError={status:402,message:'Private restriction'};
await blockedResend.select('#counter-email-resend').onclick();
assert.match(blockedResend.select('#account-sync-status').textContent,/Сервис входа временно недоступен/);
assert.ok(blockedResend.select('#counter-email-code'));
const limited=browser();await open(limited);
limited.fixture.otpError={status:429,code:'over_email_send_rate_limit'};
const limitedForm=await requestCode(limited);
assert.match(limited.select('#account-sync-status').textContent,/Слишком много запросов/);
await limitedForm.submit();assert.equal(limited.fixture.mail.length,1,'A rate-limited initial request must not be sent again immediately');
const limitedButton=limitedForm.querySelector('button');
assert.equal(limitedButton.disabled,true);
assert.match(limitedButton.textContent,/60 с/);
const alternate=limited.select('#counter-account-email');
alternate.value='another@example.test';alternate.oninput();
assert.equal(limitedButton.disabled,false,'Correcting the address remains possible');
alternate.value='fixture@example.test';alternate.oninput();
assert.equal(limitedButton.disabled,true,'Editing and restoring the same address does not reset the clock');
limited.fixture.now=60001;alternate.oninput();limited.fixture.otpError=null;
await limitedForm.submit();assert.equal(limited.fixture.mail.length,2);
assert.ok(limited.select('#counter-email-code'));

const priorCode=browser();await open(priorCode);await requestCode(priorCode);
priorCode.select('#counter-email-code').value='12345678';
priorCode.fixture.now=61000;priorCode.fixture.otpError={status:429};
await priorCode.select('#counter-email-resend').onclick();
assert.equal(priorCode.select('#counter-email-code').value,'12345678');
assert.equal(priorCode.select('#counter-email-resend').disabled,true);
await priorCode.select('#counter-account-email-form').submit();
assert.equal(priorCode.counterSyncStatus().signedIn,true,'An unsuccessful resend cannot block verification of a valid code');
assert.equal(priorCode.fixture.mail.length,2);
console.log('PASS: request limit, corrected address, old code verification after refused resend.');

// Resending remains on the same code screen, respects the minute interval,
// handles offline/provider failures, and ignores replies for a replaced form.
const resend=browser();await open(resend);const resendForm=await requestCode(resend);
await resend.select('#counter-email-resend').onclick();assert.equal(resend.fixture.mail.length,1);assert.match(resend.select('#account-sync-status').textContent,/через 60 с/);
resend.fixture.now=60001;resend.fixture.otpGate=deferred();const sendAgain=resend.select('#counter-email-resend').onclick();await resend.select('#counter-email-resend').onclick();assert.equal(resend.fixture.mail.length,2);assert.equal(resend.select('#counter-email-resend').disabled,true);const beforeResendVerify=resend.fixture.codes.length;await confirm(resend);assert.equal(resend.fixture.codes.length,beforeResendVerify,'Cannot verify while a new email is pending');
resend.select('#counter-email-code').value='654321';resend.fixture.otpGate.resolve();await sendAgain;resend.fixture.otpGate=null;
assert.equal(resend.select('#counter-account-email-form'),resendForm);assert.equal(resend.select('#counter-email-code').value,'');assert.equal(resend.fixture.mail[1].email,'fixture@example.test');assert.equal(resend.fixture.mail[1].options.data.nickname,'Fixture Nick');assert.match(resend.select('#account-sync-status').textContent,/последнего письма/);assert.equal(resend.select('#counter-email-resend').disabled,true);
resend.fixture.now=120002;resend.fixture.otpError={status:429,code:'over_email_send_rate_limit',message:'Private limit'};await resend.select('#counter-email-resend').onclick();assert.match(resend.select('#account-sync-status').textContent,/Слишком много запросов/);assert.ok(resend.select('#counter-email-code'));assert.doesNotMatch(resend.app.textContent,/Private limit/);
assert.equal(resend.select('#counter-email-resend').disabled,true);
const afterLimit=resend.fixture.mail.length;await resend.select('#counter-email-resend').onclick();
assert.equal(resend.fixture.mail.length,afterLimit,'A rate-limited resend cannot be repeated immediately');
resend.fixture.now+=60001;resend.fixture.otpError={status:500,code:'unexpected_failure',message:'Private SMTP password'};await resend.select('#counter-email-resend').onclick();assert.match(resend.select('#account-sync-status').textContent,/временно недоступна/);assert.doesNotMatch(resend.app.textContent,/Private SMTP password/);
resend.navigator.onLine=false;const requestsBeforeOffline=resend.fixture.mail.length;await resend.select('#counter-email-resend').onclick();assert.equal(resend.fixture.mail.length,requestsBeforeOffline);assert.match(resend.select('#account-sync-status').textContent,/Нет соединения/);assert.equal(resend.select('#counter-email-resend').disabled,false);
const initialOffline=browser();await open(initialOffline);initialOffline.navigator.onLine=false;await requestCode(initialOffline);assert.equal(initialOffline.fixture.mail.length,0);assert.ok(initialOffline.select('#counter-account-email'));assert.match(initialOffline.select('#account-sync-status').textContent,/Нет соединения/);assert.equal(initialOffline.select('#counter-account-email-form').querySelector('button').disabled,false);
const staleResend=browser();await open(staleResend);await requestCode(staleResend);staleResend.fixture.now=60001;staleResend.fixture.otpGate=deferred();const oldResend=staleResend.select('#counter-email-resend').onclick();staleResend.location.hash='#more';staleResend.app.innerHTML='<p id="new-screen">Меню</p>';staleResend.fixture.otpGate.resolve();await oldResend;assert.equal(staleResend.select('#new-screen').textContent,'Меню');assert.equal(staleResend.select('#counter-email-code'),null);
console.log('PASS: resend respects cooldown, prevents duplicate sends, keeps the code form and nickname, handles offline/429/SMTP failures without leaking details, and ignores stale replies.');

async function recover(b){
 await open(b);await b.select('#counter-password-forgot').onclick();
 assert.equal(b.select('#counter-account-heading').textContent,'Восстановить пароль');
 assert.equal(b.select('#counter-account-nickname'),null);
 b.select('#counter-account-email').value='fixture@example.test';
 await b.select('#counter-account-email-form').submit();
 assert.equal(b.fixture.mail[0].options.shouldCreateUser,false);
 assert.equal(b.fixture.mail[0].options.data,undefined);
}
function newPassword(b,password='a-secure-test-password',repeat=password){
 const form=b.select('#counter-password-update');form.querySelector('#counter-new-password').value=password;form.querySelector('#counter-repeat-password').value=repeat;return form;
}
const reset=browser();await recover(reset);
const resetForm=reset.select('#counter-account-email-form');await reset.showCounterAccount(reset.app);assert.equal(reset.select('#counter-account-email-form'),resetForm);
reset.fixture.now=60001;await reset.select('#counter-email-resend').onclick();assert.equal(reset.fixture.mail[1].options.shouldCreateUser,false);
await confirm(reset);assert.equal(reset.fixture.updates.length,0,'Recovery must not overwrite the existing nickname');
assert.equal(reset.select('#counter-password-settings').attributes.open,'');assert.match(reset.select('#account-sync-status').textContent,/Почта подтверждена/);
await newPassword(reset,'short').submit();assert.equal(reset.fixture.updates.length,0);
await newPassword(reset,'a-secure-test-password','another-test-password').submit();assert.equal(reset.fixture.updates.length,0);
const edit=newPassword(reset);reset.fixture.updateGate=deferred();const setting=edit.submit();await edit.submit();
await new Promise(done=>setImmediate(done));assert.equal(reset.fixture.updates.length,1);assert.equal(reset.fixture.updates[0].password,'a-secure-test-password');reset.fixture.updateGate.resolve();await setting;
assert.match(reset.select('#account-sync-status').textContent,/Пароль изменён/);assert.equal(edit.querySelector('#counter-new-password').value,'');assert.equal(edit.querySelector('#counter-repeat-password').value,'');
const mfaReset=browser();await recover(mfaReset);await confirm(mfaReset);mfaReset.fixture.factors=[{status:'verified'}];mfaReset.fixture.level={currentLevel:'aal1',nextLevel:'aal2'};await newPassword(mfaReset).submit();
assert.equal(mfaReset.fixture.updates.length,0,'Email recovery cannot bypass an enrolled second factor');assert.equal(mfaReset.select('#counter-password-mfa').hidden,false);assert.match(mfaReset.select('#account-sync-status').textContent,/Google Authenticator/);
mfaReset.fixture.level={currentLevel:'aal2',nextLevel:'aal2'};await newPassword(mfaReset).submit();assert.equal(mfaReset.fixture.updates.length,1);
const uncertainReset=browser();await recover(uncertainReset);await confirm(uncertainReset);uncertainReset.fixture.factorError=Error('Private factor failure');await newPassword(uncertainReset).submit();assert.equal(uncertainReset.fixture.updates.length,0);assert.doesNotMatch(uncertainReset.app.textContent,/Private factor failure/);
const offlineReset=browser();await recover(offlineReset);await confirm(offlineReset);offlineReset.navigator.onLine=false;await newPassword(offlineReset).submit();assert.equal(offlineReset.fixture.updates.length,0);assert.match(offlineReset.select('#account-sync-status').textContent,/Нет соединения/);
const failedReset=browser();await recover(failedReset);await confirm(failedReset);failedReset.fixture.updateError=Error('Private provider error');await newPassword(failedReset).submit();assert.match(failedReset.select('#account-sync-status').textContent,/Не удалось изменить пароль/);assert.doesNotMatch(failedReset.app.textContent,/Private provider error/);assert.equal(failedReset.select('#counter-new-password').value,'');
const invalidReset=browser();await recover(invalidReset);invalidReset.fixture.verifyError=Error('invalid');await confirm(invalidReset);assert.equal(invalidReset.select('#counter-password-update'),null);assert.equal(invalidReset.fixture.updates.length,0);
console.log('PASS: forgotten password uses existing-account OTP only; verification required before password form; profile preserved; length, confirmation, duplicates, offline/provider errors and enrolled MFA fail closed.');

// A revoked session must leave the account screen, while its local counters remain available for a later login.
const revoked=browser();await open(revoked);await confirm(await (async()=>{await requestCode(revoked);return revoked;})());
const savedAccount=revoked.select('#counter-profile');revoked.fixture.now=30001;revoked.fixture.refreshError={code:'refresh_token_not_found',status:400,message:'Private token detail'};
await revoked.synchronizeCounters({verifySession:true});assert.equal(revoked.counterSyncStatus().signedIn,false);assert.equal(revoked.select('#counter-account-heading').textContent,'Вход и регистрация');assert.match(revoked.select('#account-sync-status').textContent,/Вход завершён/);assert.equal(revoked.fixture.signOuts.at(-1).scope,'local');assert.doesNotMatch(revoked.app.textContent,/Private token/);assert.notEqual(revoked.select('#counter-profile'),savedAccount);
for(const error of [{status:500},{status:429},{message:'Network unavailable'}]){const transient=browser();await open(transient);await requestCode(transient);await confirm(transient);await transient.synchronizeCounters();const before=transient.fixture.syncRequests;transient.fixture.refreshError=error;await transient.synchronizeCounters({verifySession:true});assert.equal(transient.counterSyncStatus().signedIn,true);assert.equal(transient.fixture.signOuts.length,0);assert.equal(transient.fixture.syncRequests,before);assert.ok(transient.select('#counter-profile'));}
const guardUser={access_token:'test-old-token',user:{id:'fixture-user'}},replacement={access_token:'test-new-token',user:{id:'fixture-user'}};let guardSession=guardUser,guardRefreshes=0,guardNow=0,guardFailure=null,guardGate=null,guardOut=0;
const guardAuth={getSession:async()=>({data:{session:guardSession}}),getUser:async()=>{guardRefreshes++;if(guardGate)await guardGate.promise;return{data:{user:guardSession?.user},error:guardFailure};},signOut:async()=>{guardOut++;guardSession=null;return{};}};
const guard=createSessionGuard({getAuth:()=>guardAuth,now:()=>guardNow});await guard();await guard();assert.equal(guardRefreshes,1);await guard({force:true});assert.equal(guardRefreshes,2);guardGate=deferred();guardFailure={code:'refresh_token_not_found'};const staleGuard=guard({force:true});await new Promise(done=>setImmediate(done));guardSession=replacement;guardGate.resolve();assert.equal((await staleGuard).state,'changed');assert.equal(guardOut,0,'A stale failure cannot sign out a new session');guardGate=null;guardFailure=null;assert.equal((await guard({force:true})).state,'valid');
console.log('PASS: revoked sessions require login on recheck; counters and temporary offline/429/5xx sessions preserved; refresh coalesced and stale failures cannot log out a new account.');

// Invalid fields must explain why a button did not send anything, including on mobile browsers.
const silentMail=browser();await open(silentMail);silentMail.select('#counter-account-nickname').value='Fixture';
for(const value of ['', 'Fixture']){silentMail.select('#counter-account-email').value=value;await silentMail.select('#counter-account-email-form').submit();assert.match(silentMail.select('#account-sync-status').textContent,/Введите электронную почту/);assert.equal(silentMail.fixture.mail.length,0);assert.equal(silentMail.select('#counter-account-email-form').querySelector('button').disabled,false);assert.equal(silentMail.select('#counter-account-email').focused,true);}
silentMail.select('#counter-account-email').value='fixture@example.test';silentMail.select('#counter-account-nickname').value=' ';await silentMail.select('#counter-account-email-form').submit();assert.match(silentMail.select('#account-sync-status').textContent,/Укажите ник/);assert.equal(silentMail.fixture.mail.length,0);
silentMail.select('#counter-account-nickname').value='Fixture';silentMail.fixture.otpGate=deferred();const visibleSending=silentMail.select('#counter-account-email-form').submit();assert.match(silentMail.select('#account-sync-status').textContent,/Отправляем письмо/);assert.equal(silentMail.select('#counter-account-email-form').querySelector('button').textContent,'Отправляем код…');silentMail.fixture.otpGate.resolve();await visibleSending;assert.ok(silentMail.select('#counter-email-code'));
const blankPassword=browser();await open(blankPassword);const blankLogin=blankPassword.select('#counter-account-login');await blankLogin.submit();assert.match(blankPassword.select('#account-sync-status').textContent,/Введите электронную почту/);blankLogin.querySelector('input[type=email]').value='fixture@example.test';await blankLogin.submit();assert.match(blankPassword.select('#account-sync-status').textContent,/Введите пароль/);assert.equal(blankPassword.fixture.passwords.length,0);
console.log('PASS: invalid or missing email/nickname/password has explicit visible feedback and sends no request; pending email has progress feedback.');

const choosePassword=browser();await open(choosePassword);choosePassword.select('#counter-account-email').value='fixture@example.test';await choosePassword.select('#counter-login-method').onclick();assert.equal(choosePassword.select('#counter-account-email-form').hidden,true);assert.equal(choosePassword.select('#counter-account-login').hidden,false);assert.equal(choosePassword.select('#counter-password-email').value,'fixture@example.test');await choosePassword.select('#counter-account-login').querySelector('button[type=submit]').onclick({preventDefault(){}});assert.match(choosePassword.select('#counter-password-status').textContent,/Введите пароль/);choosePassword.select('#counter-account-password').value='fixture-password';await choosePassword.select('#counter-account-login').querySelector('button[type=submit]').onclick({preventDefault(){}});assert.equal(choosePassword.select('#counter-account-heading').textContent,'Мой аккаунт');
const chooseCode=browser();await open(chooseCode);await requestCode(chooseCode);const existingCode=chooseCode.select('#counter-email-code');await chooseCode.select('#counter-login-method').onclick();await chooseCode.select('#counter-login-method').onclick();assert.equal(chooseCode.select('#counter-email-code'),existingCode);
console.log('PASS: switching methods transfers email, shows only the chosen form, reports password errors beside its button and retains a requested code; explicit button login works.');

for(const error of [{status:402,message:'Private restriction'},{status:429,message:'Private rate limit'},{status:503,message:'Private unavailable'},{name:'AuthRetryableFetchError',message:'Private network'}]){
 const b=browser();await open(b);b.fixture.passwordError=error;const form=b.select('#counter-account-login');form.querySelector('input[type=email]').value='fixture@example.test';form.querySelector('input[type=password]').value='fixture-password';await form.submit();if(error.status===402)assert.match(b.select('#account-sync-status').textContent,/Сервис входа временно недоступен/);assert.doesNotMatch(b.select('#account-sync-status').textContent,/Проверьте почту и пароль|Private/);assert.equal(form.querySelector('button').disabled,false);assert.equal(form.querySelector('input[type=password]').value,'');assert.equal(b.fixture.syncRequests,0);
}

const protectedRetry=browser();await open(protectedRetry);await requestCode(protectedRetry);await confirm(protectedRetry);
protectedRetry.location.hash='#account?owner=1';const previousArea=protectedRetry.select('#account-form-area');let prevented=false;
protectedRetry.select('#account-mfa').onclick({preventDefault(){prevented=true;}});
assert.equal(prevented,true);assert.notEqual(protectedRetry.select('#account-form-area'),previousArea,'secure entry must refresh even when the owner hash is already selected');assert.equal(protectedRetry.location.hash,'#account?owner=1');await protectedRetry.synchronizeCounters();
console.log('PASS: repeated protected-entry tap opens a fresh account screen instead of a same-hash no-op.');

const qrAfterProtected=browser();await open(qrAfterProtected);await requestCode(qrAfterProtected);await confirm(qrAfterProtected);
qrAfterProtected.location.hash='#account?owner=1';qrAfterProtected.fixture.qrGate=deferred();
const scannedRequest={id:'33333333-3333-4333-8333-333333333333',secret:'a'.repeat(64)};
qrAfterProtected.fixture.scannerOptions.onScan(scannedRequest);
assert.equal(qrAfterProtected.location.hash,'#account');assert.equal(qrAfterProtected.fixture.qrUrl,'/salah/#account');assert.ok(!qrAfterProtected.fixture.qrUrl.includes(scannedRequest.secret));
await qrAfterProtected.fixture.qrGate.promise;assert.equal(qrAfterProtected.fixture.qrMounted,true);
console.log('PASS: scanning after protected entry clears owner-only route and mounts explicit QR confirmation in the signed-in account.');

const promptFirst=browser();await open(promptFirst);await requestCode(promptFirst);await confirm(promptFirst);
const requestsBeforePrompt=promptFirst.fixture.syncRequests;promptFirst.fixture.qrApproval={id:'33333333-3333-4333-8333-333333333333',secret:'a'.repeat(64)};
await promptFirst.showCounterAccount(promptFirst.app,'',true);assert.equal(promptFirst.fixture.qrMounted,true);assert.equal(promptFirst.fixture.syncRequests,requestsBeforePrompt,'QR approval must not wait for or mutate cloud counters');
console.log('PASS: confirmed QR phone session opens the server-checked approval prompt without a counter-cloud round trip.');

// A cold start must not mistake a temporary Auth outage for a missing login.
const cold=browser();cold.fixture.session={access_token:'cold-fixture-token',user:{id:'11111111-1111-4111-8111-111111111111',email:'fixture@example.test',email_confirmed_at:'2026-10-02',user_metadata:{nickname:'Cold fixture'}}};cold.fixture.refreshError={status:503};
await cold.showCounterAccount(cold.app);assert.equal(cold.fixture.signOuts.length,0);assert.equal(cold.select('#counter-account-email'),null,'Temporary check failure must not ask a saved user to log in');assert.ok(cold.select('#account-session-retry'));assert.match(cold.app.textContent,/Не удалось проверить вход/);assert.equal(cold.fixture.session.user.id,'11111111-1111-4111-8111-111111111111');
cold.fixture.refreshError=null;await cold.select('#account-session-retry').onclick();assert.equal(cold.select('#counter-account-heading').textContent,'Мой аккаунт');assert.equal(cold.counterSyncStatus().signedIn,true);assert.equal(cold.fixture.refreshes,0,'Account checks cannot rotate refresh tokens');
console.log('PASS: a saved cold-start session survives a temporary outage; retry restores the account without login or token rotation.');

// A cloud upload left pending before login must never delay or hide the profile.
const cloudBlocked=browser();await open(cloudBlocked);
cloudBlocked.fixture.syncGate=deferred();await requestCode(cloudBlocked);await confirm(cloudBlocked);
assert.ok(cloudBlocked.select('#counter-profile'),'Confirmed login opens profile without waiting for a counter upload');
await new Promise(done=>setImmediate(done));
const cloudPending=cloudBlocked.synchronizeCounters();
await cloudBlocked.showCounterAccount(cloudBlocked.app,'',true);
assert.ok(cloudBlocked.select('#counter-profile'),'Reopening profile does not join a pending cloud request');
cloudBlocked.fixture.syncGate.resolve();await cloudPending;

// A bare gateway refusal is not a confirmed revoked Auth session.
const gateway=browser();await open(gateway);await requestCode(gateway);await confirm(gateway);
gateway.fixture.refreshError={status:403};await gateway.synchronizeCounters({verifySession:true});
assert.equal(gateway.fixture.signOuts.length,0);assert.equal(gateway.counterSyncStatus().signedIn,true);
gateway.fixture.refreshError=null;await gateway.showCounterAccount(gateway.app,'',true);
assert.ok(gateway.select('#counter-profile'));
console.log('PASS: profile opens independently of blocked cloud upload; an unclassified network refusal never clears the login.');

const lessonReturn=browser();lessonReturn.location.hash='#account?lesson='+'b'.repeat(32);lessonReturn.fixture.session={access_token:'lesson-return-token',user:{id:'11111111-1111-4111-8111-111111111111',email:'fixture@example.test',email_confirmed_at:'2026-10-02',user_metadata:{nickname:'Ученик'}}};await lessonReturn.showCounterAccount(lessonReturn.app);assert.equal(lessonReturn.select('.account-lesson-return').href,'#lesson?invite='+'b'.repeat(32));assert.equal(lessonReturn.select('.account-lesson-return').textContent,'Вернуться к занятию');console.log('PASS: Account returns directly to its own lesson invitation after login.');

// Guest analytics must consume a resolved identity from the actual account module.
const guestRestoration=browser();assert.equal(guestRestoration.counterSyncStatus().identityKnown,false);
guestRestoration.fixture.sessionGate=deferred();const awaitingIdentity=guestRestoration.synchronizeCounters({verifySession:true});
assert.equal(guestRestoration.counterSyncStatus().identityKnown,false,'Pending restoration is never a guest');
guestRestoration.fixture.sessionGate.resolve();await awaitingIdentity;
assert.equal(guestRestoration.counterSyncStatus().identityKnown,true);assert.equal(guestRestoration.counterSyncStatus().userId,null);
const unavailableIdentity=browser();unavailableIdentity.fixture.session={access_token:'saved-token',user:{id:'11111111-1111-4111-8111-111111111111',email:'fixture@example.test',email_confirmed_at:'2026-10-02',user_metadata:{}}};unavailableIdentity.fixture.refreshError={status:503};
await unavailableIdentity.synchronizeCounters({verifySession:true});assert.equal(unavailableIdentity.counterSyncStatus().identityKnown,false,'Saved session during an Auth outage is not resolved as guest');
assert.equal(unavailableIdentity.fixture.signOuts.length,0);
unavailableIdentity.fixture.refreshError=null;await unavailableIdentity.synchronizeCounters({verifySession:true});assert.equal(unavailableIdentity.counterSyncStatus().identityKnown,true);assert.equal(unavailableIdentity.counterSyncStatus().signedIn,true);
console.log('PASS: actual account restoration publishes unresolved/resolved identity for guest analytics without token rotation or sign-out on outages.');

{
 const b=browser();b.initCounterAccounts();
 b.fixture.session=structuredClone(cold.fixture.session);b.fixture.refreshError={status:503};
 await b.showCounterAccount(b.app);assert.ok(b.select('#account-session-retry'));
 b.fixture.refreshError=null;
 const checks=b.fixture.userChecks;
 b.fixture.hidden=true;await b.fixture.periodic();assert.equal(b.fixture.userChecks,checks);
 b.fixture.hidden=false;b.navigator.onLine=false;await b.fixture.periodic();assert.equal(b.fixture.userChecks,checks);
 b.navigator.onLine=true;await b.fixture.periodic();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(b.counterSyncStatus().signedIn,true,'Retry the failed initial verification even before session is populated');
 assert.equal(b.select('#account-session-retry'),null);assert.equal(b.fixture.signOuts.length,0);
 console.log('PASS: automatic cold-start recovery after a temporary outage, without a new code.');
}

for(const trigger of ['renewed','storage']){
 const b=browser(),timers=new Map();let seq=0;
 b.fixture.arm=(fn,delay)=>{timers.set(++seq,{fn,delay});return seq;};
 b.fixture.cancel=id=>timers.delete(id);
 b.initCounterAccounts();await b.showCounterAccount(b.app);assert.ok(b.select('#counter-account-email-form'));
 timers.clear();b.fixture.session=structuredClone(cold.fixture.session);
 b.fixture.syncGate=deferred();
 if(trigger==='renewed')b.fixture.authEvent('TOKEN_REFRESHED');
 else b.window.dispatchEvent({type:'storage',key:'salah-owner-session-v1',newValue:'fixture'});
 const job=[...timers.values()].find(x=>x.delay===700);assert.ok(job);job.fn();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(b.select('#counter-account-heading').textContent,'Мой аккаунт');
 assert.equal(b.fixture.passwords.length+b.fixture.mail.length,0);
 assert.ok(b.fixture.userChecks>0);
 b.fixture.syncGate.resolve();await new Promise(resolve=>setImmediate(resolve));
}
console.log('PASS: late SDK renewal and cross-tab recovery verify the current user before counter upload completes.');
