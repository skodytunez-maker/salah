import{t}from './i18n.js';
import{staffRequest}from './staff-transport.js';
import{enableNativeSupportNotifications}from './native-support-push.js';
import{prepareSupportPhoto}from './support-photo.js';
import{createSupportRpc}from './support-transport.js';
import{mountSupportPanel}from './support-client.js';
import{createSupportDiagnostics}from './support-diagnostics.js';
import{accountAuthClient,ownerVerified,verifyOwner,ownerNeedsMfa,ownerUserAvatar,ownerUsers,verifiedOwnerId}from './owner-auth.js';
import{APP_VERSION}from './app-release.js';
import{title,uiLeaf,uiMessage}from './ui.js';
import{validOwnerUserId}from './owner-user-card.js';
async function enableSupportNotifications(){
 if(globalThis.Capacitor?.isNativePlatform?.()===true)return enableNativeSupportNotifications();
 return new Promise(resolve=>{let completed=false;const timer=setTimeout(()=>{if(!completed){completed=true;resolve({ready:false,message:t('supportUi.notificationTimeout'),uiMessage:uiMessage('supportUi.notificationTimeout')});}},60000);window.dispatchEvent(new CustomEvent('salah:enable-support-notifications',{detail:{reply:result=>{if(completed)return;completed=true;clearTimeout(timer);resolve(result)}}}));});
}
let cleanup=null,screen=0,mountedAccess=null,pendingThread=null;
// The rank profile already owns the previous history entry. Never persist its private recipient.
const messageHash='#support?owner=1';
let rankMessage=null,sequence=0;
export function openRankMessage(app,recipient){
 const win=app.ownerDocument.defaultView,actor=verifiedOwnerId();
 if(!actor||!validOwnerUserId(recipient)||!/^#admin\?/.test(win.location.hash))return false;
 const token=Date.now()+'-'+(++sequence);
 try{win.history.pushState({salahRankMessage:token},'',messageHash);}catch{return false;}
 rankMessage={app,actor,token,recipient};
 win.dispatchEvent(new win.Event('hashchange'));
 return true;
}
export function refreshSupportAccess(app){
 if(mountedAccess?.app===app&&mountedAccess.hash===location.hash&&mountedAccess.owner===ownerVerified()&&(!mountedAccess.owner||mountedAccess.actor===verifiedOwnerId()))return;
 const resumeThread=cleanup?.checkpoint?.()||(pendingThread?.app===app&&pendingThread.hash===location.hash?pendingThread.value:null);void showSupport(app,{resumeThread});
}
export function stopSupport(){rankMessage=null;unmountPanel()}
function unmountPanel(){screen++;cleanup?.();cleanup=null;mountedAccess=null;pendingThread=null}
export async function showSupport(app,{resumeThread=null}={}){
 unmountPanel();const id=screen,hash=location.hash,win=app.ownerDocument?.defaultView;
 if(rankMessage&&(rankMessage.app!==app||hash!==messageHash||win?.history.state?.salahRankMessage!==rankMessage.token))rankMessage=null;
 pendingThread=resumeThread?{app,hash,value:resumeThread}:null;const requested=new URLSearchParams(hash.split('?')[1]||'').get('owner')==='1';
 app.dataset.supportHash=hash;app.innerHTML='<section class="panel section" id="support-root"><p class="muted">'+uiLeaf('supportUi.opening')+'</p></section>';
 let owner;
 try{owner=ownerVerified()||await verifyOwner()}catch{
  if(id===screen&&app.isConnected&&location.hash===hash){app.innerHTML='<section class="panel section"><p>'+uiLeaf('supportUi.openFailed')+'</p><button type="button" class="button" id="support-retry">'+uiLeaf('common.retry')+'</button></section>';app.querySelector('#support-retry').onclick=()=>refreshSupportAccess(app)}return;
 }
 if(id!==screen||!app.isConnected||location.hash!==hash)return;
 if(rankMessage&&(!owner||verifiedOwnerId()!==rankMessage.actor))rankMessage=null;
 if(!owner&&(requested||ownerNeedsMfa())){app.innerHTML='<section class="panel section"><a class="button" href="#account?owner=1">'+uiLeaf('supportUi.ownerSignIn')+'</a></section>';return}
 const entry=rankMessage;
 let returning=false;
 const onRecipientBack=entry?()=>{
  if(returning||id!==screen||location.hash!==hash||win.history.state?.salahRankMessage!==entry.token)return;
  returning=true;win.history.back();
 }:undefined;
 const back=entry?'<button type="button" class="settings-back"><span aria-hidden="true">‹</span>'+uiLeaf('common.back')+'</button>':'<a class="settings-back" href="'+(owner?'#account':'#more')+'"><span aria-hidden="true">‹</span>'+uiLeaf(owner?'accountUi.myAccount':'nav.menu')+'</a>';
 app.innerHTML=back+title(t(owner?'supportUi.requests':'supportUi.support')).replace('<h1>','<h1 data-i18n="'+(owner?'supportUi.requests':'supportUi.support')+'">')+'<section class="panel section" id="support-root"></section>';
 if(entry)app.querySelector('.settings-back').onclick=onRecipientBack;
 app.querySelector('h1')?.setAttribute('data-support-page-title','');app.querySelector('.settings-back')?.setAttribute('data-support-page-back','');
 const client=accountAuthClient();let profile=null;const openProfile=owner?async(user,opener,sharedTheme)=>{const actor=mountedAccess?.actor;if(!actor||!ownerVerified()||verifiedOwnerId()!==actor)return;try{const {createSupportUserProfile}=await import('./support-user-profile.js');if(id!==screen||!app.isConnected||location.hash!==hash||verifiedOwnerId()!==actor)return;profile??=createSupportUserProfile({host:app,actorId:actor,isActive:()=>id===screen&&app.isConnected&&location.hash===hash});profile.open(user,opener,sharedTheme);}catch{}}:undefined;
 pendingThread=null;mountedAccess={app,hash,owner,actor:owner?verifiedOwnerId():null};const panelCleanup=mountSupportPanel(app.querySelector('#support-root'),{auth:{auth:client.auth,rpc:createSupportRpc(client)},app:'salah',version:APP_VERSION,owner,onOpenProfile:openProfile,resumeThread,groupConversations:true,loadOwnerUsers:owner?((page,options)=>ownerUsers(page,options)):undefined,loadSupportAvatar:owner?ownerUserAvatar:undefined,enableNotifications:enableSupportNotifications,signInHref:'#account',preparePhoto:prepareSupportPhoto,createDiagnostics:owner?undefined:()=>createSupportDiagnostics({version:APP_VERSION}),setTeamVisibility:owner?((id,visible)=>staffRequest('support.share',{id,visible})):undefined,initialThreadId:new URLSearchParams(hash.split('?')[1]||'').get('thread'),recipientActor:entry?.actor,onRecipientBack,recipientId:entry?entry.recipient:owner&&validOwnerUserId(new URLSearchParams(hash.split('?')[1]||'').get('user'))?new URLSearchParams(hash.split('?')[1]||'').get('user'):null});cleanup=()=>{profile?.dispose();panelCleanup();};cleanup.checkpoint=panelCleanup.checkpoint;
}
