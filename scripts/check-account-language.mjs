import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import{Window}from '../tests/staff/node_modules/happy-dom/lib/index.js';

const win=new Window({url:'https://fixture.invalid/#account?ref=SALAH-12AB34CD'}),doc=win.document;
Object.assign(globalThis,{window:win,document:doc,location:win.location,history:win.history,localStorage:win.localStorage,sessionStorage:win.sessionStorage,Event:win.Event,CustomEvent:win.CustomEvent});
globalThis.fetch=async()=>{throw Error('Network is forbidden in account language checks');};
doc.body.innerHTML='<main id="app"></main><dialog id="modal"><div id="modal-content"></div></dialog><div id="toast" hidden></div>';
const[{t,setInterfaceLanguage},{initializeInterfaceLanguage},{settings,updateSettings},ui,{accountProfileMarkup},{mountSupportPanel},{mountAccountDevices}]=await Promise.all([
 import('../dist/js/i18n.js'),import('../dist/js/language-settings.js'),import('../dist/js/storage.js'),import('../dist/js/ui.js'),import('../dist/js/account-summary-core.js'),import('../dist/js/support-client.js'),import('../dist/js/account-devices.js')
]);
updateSettings({uiLanguage:'ru'});const stopLanguage=initializeInterfaceLanguage({doc,win}),app=doc.getElementById('app'),flush=()=>new Promise(resolve=>setTimeout(resolve,0));
const uid='11111111-1111-4111-8111-111111111111';let current=null,sendCalls=0,verifyCalls=0,passwordCalls=0,finishMail;
const auth={getSession:async()=>({data:{session:current}}),signInWithOtp:()=>{sendCalls++;return new Promise(resolve=>finishMail=resolve);},verifyOtp:async()=>{verifyCalls++;return{data:{session:current}};},signInWithPassword:async()=>{passwordCalls++;return{error:{code:'invalid_credentials'}};},updateUser:async()=>({error:null})};
const source=await fs.readFile(new URL('../dist/js/counter-account.js',import.meta.url),'utf8');
const {normalizeReferralCode}=await import('../dist/js/account-referrals.js');
const {invitationFromHash}=await import('../dist/js/app-start.js');
const account=vm.runInNewContext(source.replace(/^import.*\r?\n/gm,'').replace(/export /g,'')+';({showCounterAccount});',{
 invitationFromHash,
 ...ui,t,document:doc,window:win,location:win.location,history:win.history,navigator:{onLine:true},localStorage:win.localStorage,URLSearchParams,Event:win.Event,crypto:globalThis.crypto,
 createCounterSync:()=>({activate:async()=>{},sync:async()=>({ok:true})}),createAdhkarActivityQueue:()=>({pending:()=>[]}),checkAccountSession:async()=>({state:'valid',session:current}),accountAuthClient:()=>({auth}),
 normalizeReferralCode,mountAccountReferrals(){},
 hasFounderWelcomeSeen:()=>false,lessonAccountReturn:()=>null,accountProfileMarkup,mountStaffEntry(){},mountAccountAwards(){},mountAccountAvatar(){},mountAccountDevices(area,{mountIn}){const panel=doc.createElement('details');panel.innerHTML='<div class="account-device-body"></div>';mountIn.append(panel);return panel;},mountQrScanner(){},captureQrApproval:()=>false,hasQrApproval:()=>false,mountQrApproval(){},mountQrLogin(){},stopQrLogin(){},mountOwnerAccount(){},setQrApproval(){},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0
});
await account.showCounterAccount(app);
const mail=app.querySelector('#counter-account-email-form'),email=app.querySelector('#counter-account-email'),nick=app.querySelector('#counter-account-nickname');email.value='draft@example.test';nick.value='Мой аккаунт';
const invite=app.querySelector('#counter-account-invite');
assert.equal(invite.value,'SALAH-12AB34CD');
assert.equal(win.location.hash,'#account');
setInterfaceLanguage('en');assert.equal(app.querySelector('#counter-account-email-form'),mail);assert.equal(email.value,'draft@example.test');assert.equal(nick.value,'Мой аккаунт');assert.equal(app.querySelector('h1').textContent,t('accountUi.signInRegistration'));assert.equal(sendCalls,0);
assert.equal(invite.value,'SALAH-12AB34CD');
assert.equal(app.querySelector('label[for="counter-account-invite"]').textContent,t('referralUi.optional'));
const pendingMail=mail.onsubmit({preventDefault(){},currentTarget:mail}),send=mail.querySelector('button');assert.equal(send.disabled,true);assert.equal(send.textContent,t('accountUi.sendingCode'));
setInterfaceLanguage('de');assert.equal(mail.querySelector('button'),send);assert.equal(send.textContent,t('accountUi.sendingCode'));assert.equal(email.value,'draft@example.test');assert.equal(send.disabled,true);assert.equal(sendCalls,1);
setInterfaceLanguage('ru');assert.equal(mail.querySelector('button'),send);assert.equal(send.textContent,t('accountUi.sendingCode'));assert.equal(send.disabled,true);assert.equal(sendCalls,1);
finishMail({error:null});await pendingMail;const code=mail.querySelector('#counter-email-code');code.value='123456';setInterfaceLanguage('en');assert.equal(mail.querySelector('#counter-email-code'),code);assert.equal(code.value,'123456');assert.match(mail.querySelector('p').textContent,/draft@example.test/);assert.equal(sendCalls,1);await account.showCounterAccount(app);assert.equal(app.querySelector('#counter-email-code'),code);
code.value='bad';await mail.onsubmit({preventDefault(){}});assert.equal(verifyCalls,0);setInterfaceLanguage('ru');assert.equal(app.querySelector('#account-sync-status').textContent,t('accountUi.codeLength'));assert.equal(code.value,'bad');
app.querySelector('#counter-login-method').click();const password=app.querySelector('#counter-account-password'),passwordMail=app.querySelector('#counter-password-email');password.value='DraftPassword123';passwordMail.value='private@example.test';setInterfaceLanguage('en');assert.equal(password.value,'DraftPassword123');assert.equal(passwordMail.value,'private@example.test');assert.equal(passwordCalls,0);assert.equal(app.querySelector('#counter-account-heading').textContent,t('accountUi.passwordSignInTitle'));

current={access_token:'fixture-only',user:{id:uid,email:'private@example.test',email_confirmed_at:'2026-11-15',user_metadata:{nickname:'Мой аккаунт'}}};await account.showCounterAccount(app,'',true);await flush();
const profile=app.querySelector('#counter-profile-nick'),newPassword=app.querySelector('#counter-new-password');profile.value='Unsaved nickname';newPassword.value='UnsavedPassword123';setInterfaceLanguage('ru');assert.equal(profile.value,'Unsaved nickname');assert.equal(newPassword.value,'UnsavedPassword123');assert.equal(app.querySelector('#account-profile-name').textContent,'Мой аккаунт');assert.equal(app.querySelector('#account-profile-name').hasAttribute('data-i18n'),false);
app.querySelector('#counter-account-delete').click();const deletion=doc.getElementById('counter-delete-confirmation'),deleteButton=doc.getElementById('counter-delete-submit');setInterfaceLanguage('en');deletion.value='DELETE';deletion.dispatchEvent(new win.Event('input'));assert.equal(deleteButton.disabled,true);deletion.value='УДАЛИТЬ';deletion.dispatchEvent(new win.Event('input'));assert.equal(deleteButton.disabled,false);setInterfaceLanguage('ru');assert.equal(deletion.value,'УДАЛИТЬ');assert.equal(deleteButton.disabled,false);ui.closeModal();

// Session labels and dates update without rebuilding an open confirmation or
// treating a device-provided label as an interface message.
app.innerHTML='<section id="devices"></section>';let deviceRequests=0;
const other='22222222-2222-4222-8222-222222222222',panel=mountAccountDevices(app.firstElementChild,{request:async action=>{assert.equal(action,'list');deviceRequests++;return{devices:[{id:uid,label:'Мой аккаунт',current:true,signedInAt:'2026-11-15T08:00:00Z'},{id:other,label:'Настройки',current:false,signedInAt:'2026-11-14T08:00:00Z'}],nextCursor:null};}});
await panel.querySelector('[data-devices-refresh]').onclick();panel.querySelector('[data-device-revoke]').click();const confirmation=panel.querySelector('[data-device-confirm]');assert.equal(confirmation.hidden,false);setInterfaceLanguage('en');assert.equal(panel.querySelector('[data-device-confirm]'),confirmation);assert.equal(confirmation.hidden,false);assert.equal(deviceRequests,1);assert.equal(panel.querySelector('strong').textContent,'Мой аккаунт');assert.equal(panel.querySelector('[data-device-yes]').textContent,t('deviceUi.confirm'));

// Support subjects, messages and compose drafts are data. Translation updates
// only explicit controls/status leaves, including while a request is pending.
app.innerHTML='<section id="support"></section>';const root=app.firstElementChild,thread={id:'33333333-3333-4333-8333-333333333333',app:'salah',subject:'Поддержка',version:'501',status:'open',updated_at:'2026-11-15T08:00:00Z'};let rpcCalls=0,finishSend,sessionCallback;
const client={auth:{getSession:async()=>({data:{session:{user:{id:uid}}}}),onAuthStateChange(fn){sessionCallback=fn;return{data:{subscription:{unsubscribe(){sessionCallback=null;}}}};}},rpc(name){rpcCalls++;return{abortSignal:async()=>name==='support_list'?{data:[thread]}:name==='support_read'?{data:{thread,messages:[{id:'fixture',body:'Мой аккаунт',owner_reply:false,created_at:thread.updated_at}]}}:new Promise(resolve=>finishSend=resolve)};}};
const stopSupport=mountSupportPanel(root,{auth:client,app:'salah',version:501});await flush();await flush();root.querySelector('[data-support-new]').click();const compose=root.querySelector('form'),subject=compose.elements.subject,body=compose.elements.body;subject.value='Обращения';body.value='Мой аккаунт';const beforeCompose=rpcCalls;setInterfaceLanguage('ru');assert.equal(root.querySelector('form'),compose);assert.equal(subject.value,'Обращения');assert.equal(body.value,'Мой аккаунт');assert.equal(rpcCalls,beforeCompose);
root.onsubmit({preventDefault(){},target:compose});assert.equal(body.disabled,true);setInterfaceLanguage('en');assert.equal(root.querySelector('form'),compose);assert.equal(body.value,'Мой аккаунт');assert.equal(root.querySelector('[data-support-status]').textContent,t('supportUi.sending'));assert.equal(rpcCalls,beforeCompose+1);
finishSend({error:{message:'private backend data'}});await flush();assert.equal(body.disabled,false);setInterfaceLanguage('ru');assert.equal(root.querySelector('[data-support-status]').textContent,t('supportUi.failed'));assert.doesNotMatch(root.textContent,/private backend data/);assert.equal(subject.value,'Обращения');
root.querySelector('[data-support-back]').click();await flush();root.querySelector('[data-support-thread]').click();await flush();setInterfaceLanguage('en');assert.equal(root.querySelector('h3').textContent,'Поддержка');assert.equal(root.querySelector('.support-message p').textContent,'Мой аккаунт');assert.equal(root.querySelector('.support-message p').hasAttribute('data-i18n'),false);const beforeDispose=rpcCalls;stopSupport();setInterfaceLanguage('ru');assert.equal(rpcCalls,beforeDispose);assert.equal(sessionCallback,null);

// QR language changes never approve a request or change its pairing proof.
const qrSource=await fs.readFile(new URL('../dist/js/qr-login.js',import.meta.url),'utf8'),qrActions=[];
const qr=vm.runInNewContext(qrSource.replace(/^import.*\r?\n/gm,'').replace(/export /g,'')+';({setQrApproval,mountQrApproval,stopQrLogin});',{...ui,document:doc,window:win,location:win.location,history:win.history,navigator:win.navigator,URLSearchParams,AbortSignal,stopQrScanner(){},accountAuthClient:()=>({auth}),OWNER_PROJECT_URL:'https://fixture.invalid',OWNER_PUBLIC_KEY:'fixture-only',fetch:async(_url,options)=>{const input=JSON.parse(options.body);qrActions.push(input.action);return Response.json(input.action==='preview'?{state:'pending',device:'computer',code:'123456'}:{ok:true});}});
qr.setQrApproval({id:other,secret:'a'.repeat(64)});app.innerHTML='<section id="qr"></section>';await qr.mountQrApproval(app.firstElementChild,current,()=>{});const pairing=app.querySelector('.qr-pairing-code'),deny=app.querySelector('#qr-deny');setInterfaceLanguage('en');assert.equal(app.querySelector('.qr-pairing-code'),pairing);assert.equal(pairing.textContent,'123456');assert.equal(app.querySelector('#qr-deny'),deny);assert.equal(deny.textContent,t('qrUi.deny'));assert.deepEqual(qrActions,['preview']);await deny.onclick();assert.deepEqual(qrActions,['preview','deny']);assert.equal(app.querySelector('#qr-status').textContent,t('qrUi.denied'));setInterfaceLanguage('ru');assert.equal(app.querySelector('#qr-status').textContent,t('qrUi.denied'));qr.stopQrLogin();
stopLanguage();win.happyDOM.abort();
console.log('PASS: RU/EN account, pending OTP, password/profile/deletion drafts, device confirmation and support compose/busy/error UI translate in place; no extra Auth/RPC requests, approvals or mutations; user/device/message text and the deletion confirmation token stay unchanged. No browser or network.');
