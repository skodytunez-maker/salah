import {getLocale,t} from './i18n.js';
import {PUBLIC_APP_URL,createAppSharing} from './app-sharing.js';
import {accountAuthClient,OWNER_PROJECT_URL,OWNER_PUBLIC_KEY} from './owner-auth.js';
import {esc,uiLeaf,uiMessage,setUiMessage,toast} from './ui.js';
import {reciterInfo} from './quran-reciters.js';

const codeFormat=/^SALAH-[0-9A-F]{8}$/;
function invitationUrl(code){
 if(!codeFormat.test(code))throw Error('invalid_invitation');
 return PUBLIC_APP_URL+'#account?ref='+code;
}
const menuReferrals=new WeakMap();
export function normalizeReferralCode(value){
 const code=value.trim().toUpperCase();
 return !code||codeFormat.test(code)?code:null;
}

function duration(seconds){
 const units=[['hour',Math.floor(seconds/3600)],['minute',Math.floor(seconds%3600/60)],['second',seconds%60]];
 const parts=units.filter(([,value])=>value>0);
 return (parts.length?parts:[units[1]]).map(([unit,value])=>
  new Intl.NumberFormat(getLocale(),{style:'unit',unit,unitDisplay:'short'}).format(value)
 ).join(' ');
}

export function referralInviteesMarkup(referrals){
 if(!Number.isSafeInteger(referrals?.count)||referrals.count<0||!Array.isArray(referrals.invitees)||
    referrals.invitees.length!==Math.min(referrals.count,100))return '';
 return '<p class="muted">'+uiLeaf('referralUi.directCount',{count:referrals.count})+'</p>'+
  (referrals.count?'<details class="settings-extra"><summary>'+uiLeaf('referralUi.whoInvited')+'</summary>'+
   '<ul>'+referrals.invitees.map(label=>'<li>'+(typeof label==='string'&&label.trim()?
    '<span lang="" dir="auto">'+esc(label.slice(0,40))+'</span>':uiLeaf('referralUi.hiddenInvitee'))+'</li>').join('')+'</ul>'+
   (referrals.count>100?'<p class="muted">'+uiLeaf('referralUi.invitedPreview')+'</p>':'')+'</details>':'');
}

export function referralRecommendationsMarkup(recommendations,formatTime=value=>esc(duration(value))){
 if(!Array.isArray(recommendations))return '';
 const rows=recommendations.flatMap(row=>{
  if(typeof row?.reciter!=='string'||!/^ar\.[a-z0-9_-]{1,80}$/.test(row.reciter)||
     !Number.isSafeInteger(row.seconds)||row.seconds<0)return [];
  try{return ['<div><dt lang="" dir="auto" translate="no">'+esc(reciterInfo(row.reciter).name)+'</dt><dd>'+
    formatTime(row.seconds)+'</dd></div>'];}
  catch{return [];}
 });
 return rows.length?'<div class="account-referral-recommendations"><h3>'+uiLeaf('referralUi.recommendations')+
  '</h3><dl>'+rows.join('')+'</dl></div>':'';
}

async function accountReferralRequest(action,userId){
 // An unresolved session lock must not disable Retry indefinitely.
 let deadline;
 const {data,error}=await Promise.race([
  accountAuthClient().auth.getSession(),
  new Promise((_,reject)=>{deadline=setTimeout(()=>reject(Error('referrals_unavailable')),15000);})
 ]).finally(()=>clearTimeout(deadline));
 const session=data?.session;
 if(error||session?.user?.id!==userId)throw Error('invalid_session');
 const response=await fetch(OWNER_PROJECT_URL+'/functions/v1/account-referrals',{
  method:'POST',
  headers:{apikey:OWNER_PUBLIC_KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},
  body:JSON.stringify({action}),
  cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)
 });
 if(!response.ok)throw Error('referrals_unavailable');
 const summary=await response.json();
 if(!summary||!Number.isSafeInteger(summary.seconds)||summary.seconds<0||
     (summary.code===null?(summary.seconds!==0&&summary.scope!=='community')||action==='create':
      typeof summary.code!=='string'||!codeFormat.test(summary.code)))throw Error('invalid_summary');
 return summary;
}

// A prepared invitation lives only for the lifetime of this dialog. A valid
// code lets the native share sheet open directly from the user's tap.
export function friendInviteActions({readAccount,visible,request=accountReferralRequest,device=globalThis.navigator,notify=toast}){
 const {signedIn,userId}=readAccount();
 const active=()=>{
  const current=readAccount();
  return visible()&&!!current.signedIn===!!signedIn&&(!signedIn||current.userId===userId);
 };
 const make=url=>createAppSharing({navigator:device,active,notify,url,text:()=>t('shareExtra.invite')});
 if(!signedIn)return make();
 let actions=null,pending=false;
 const prepare=async action=>{
  if(!userId||!active())return;
  const {code}=await request(action,userId);
  if(active()&&code)actions=make(invitationUrl(code));
 };
 const warm=prepare('summary').catch(()=>{});
 async function run(method){
  if(pending||!active())return;
  pending=true;
  try{
   if(!actions)await warm;
   if(!active())return;
   if(!actions)await prepare('create');
   if(!active())return;
   if(!actions)throw Error('missing_invitation');
   await actions[method]();
  }catch{if(active())notify(t('referralUi.unavailable'));}
  finally{pending=false;}
 }
 return {share:()=>run('share'),copy:()=>run('copy')};
}

export function mountAccountReferrals(area,{userId,isActive,request=accountReferralRequest,before=area.querySelector('#counter-account-out'),title='referralUi.title',previous,device=globalThis.navigator}){
 const inMenu=title==='referralUi.ajr';
 if(inMenu&&previous&&menuReferrals.get(previous)===userId){
  area.insertBefore(previous,before);
  return previous;
 }
 const panel=document.createElement(inMenu?'section':'details');
 panel.className=inMenu?'ajr-menu-entry':'settings-extra account-devices';
 if(inMenu)menuReferrals.set(panel,userId);
 const triggerMarkup=inMenu?
  '<button type="button" class="ajr-menu-button" data-ajr-toggle aria-expanded="false" aria-controls="ajr-menu-content">'+
  '<span class="ajr-menu-icon" aria-hidden="true"></span><span class="ajr-menu-label"><strong>'+uiLeaf(title)+'</strong><small>'+uiLeaf('shareExtra.inviteFriends')+'</small></span><span class="ajr-menu-arrow" aria-hidden="true"></span></button>':
  '<summary>'+uiLeaf(title)+'</summary>';
 panel.innerHTML=triggerMarkup+'<div class="account-device-body"'+(inMenu?' id="ajr-menu-content" hidden':'')+'>'+
  '<div role="status"></div><div class="ajr-invitation-code" data-referral-code hidden><label for="account-referral-code">'+
  uiLeaf('referralUi.code')+'</label><input id="account-referral-code" type="text" dir="ltr" readonly>'+
  '<div class="ajr-code-actions"><button class="button" type="button" data-referral-share hidden>'+
  uiLeaf(inMenu?'shareExtra.inviteFriends':'referralUi.share')+'</button><button class="button secondary" type="button" data-referral-copy hidden>'+
  uiLeaf('referralUi.copy')+'</button>'+
  (inMenu?'<button class="button secondary" type="button" data-referral-link>'+uiLeaf('shareExtra.copy')+'</button>':'')+
  '</div><p data-referral-copy-status role="status"></p>'+
  '<details class="ajr-personal-qr"><summary>'+uiLeaf('shareExtra.qrTitle')+(inMenu?'':' · '+uiLeaf('referralUi.code'))+'</summary>'+
  '<div data-referral-qr></div><p class="muted">'+uiLeaf('shareExtra.scanHint')+'</p></details></div>'+
  '<button class="button secondary" type="button" data-referral-create hidden>'+uiLeaf('referralUi.create')+'</button>'+
  '<section class="account-referral-total" data-referral-total hidden aria-labelledby="account-referral-ajr">'+
  '<h3 id="account-referral-ajr"'+(title==='referralUi.ajr'?' hidden':'')+'>'+uiLeaf('referralUi.ajr')+'</h3><p data-referral-duration aria-live="polite"></p><div data-referral-invitees></div>'+
  '<div data-referral-recommendations></div><p class="account-referral-intention">'+uiLeaf('referralUi.intention')+'</p></section>'+
  '<div class="account-device-actions"><button class="button secondary" type="button" data-referral-refresh hidden>'+
  uiLeaf('settingsExtra.update')+'</button></div></div>';
 area.insertBefore(panel,before);
 const status=panel.querySelector('[role="status"]'),copyStatus=panel.querySelector('[data-referral-copy-status]');
 const codeField=panel.querySelector('#account-referral-code'),codeGroup=panel.querySelector('[data-referral-code]');
 const total=panel.querySelector('[data-referral-total]'),totalDuration=panel.querySelector('[data-referral-duration]');
 const create=panel.querySelector('[data-referral-create]'),copy=panel.querySelector('[data-referral-copy]'),share=panel.querySelector('[data-referral-share]');
 const refresh=panel.querySelector('[data-referral-refresh]');
 const actions=refresh.parentElement;
 if(inMenu){
  for(const [button,shape] of [
   [panel.querySelector('[data-referral-link]'),'<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2"/>'],
   [copy,'<rect x="8" y="8" width="12" height="13" rx="2.5"/><path d="M15 5V4a1 1 0 0 0-1-1H6a3 3 0 0 0-3 3v8a1 1 0 0 0 1 1h1"/>'],
   [share,'<path d="M12 15V3m-5 5 5-5 5 5M6 11H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1"/>'],
   [refresh,'<path d="M20 11a8 8 0 1 0-2 6M20 5v6h-6"/>']
  ])button.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+shape+'</svg>');
 }
 const live=()=>panel.isConnected&&isActive();
 const qrToggle=panel.querySelector('.ajr-personal-qr'),qrBox=panel.querySelector('[data-referral-qr]');
 qrToggle.ontoggle=async()=>{
  const code=codeField.value;
  if(!live()||!qrToggle.open||!codeFormat.test(code)||qrBox.querySelector('svg'))return;
  const current=()=>live()&&qrToggle.open&&codeField.value===code;
  setUiMessage(qrBox,uiMessage('referralUi.loading'));
  try{
   const {default:qrcode}=await import('./vendor/qrcode-generator.js');
   if(!current())return;
   const qr=qrcode(0,'M');
   qr.addData(invitationUrl(code));
   qr.make();
   setUiMessage(qrBox,'');
   qrBox.innerHTML=qr.createSvgTag({cellSize:6,margin:24,scalable:true});
  }catch{if(current())setUiMessage(qrBox,uiMessage('referralUi.unavailable'));}
 };
 let busy=false,feedbackTimer,shownDuration='';
 function feedback(message){
  clearTimeout(feedbackTimer);
  setUiMessage(copyStatus,message?uiMessage(message):'');
  if(inMenu&&message)feedbackTimer=setTimeout(()=>setUiMessage(copyStatus,''),2400);
 }
 async function load(action){
  if(!live()||busy)return;
  busy=true;
  create.disabled=refresh.disabled=true;
  feedback();
  if(!inMenu||total.hidden)setUiMessage(status,uiMessage('referralUi.loading'));
  try{
   const {code,seconds,referrals,scope,recommendations}=await request(action,userId);
   if(!live())return;
   const community=scope==='community';
   const reciterRows=community?'':referralRecommendationsMarkup(recommendations);
   if(codeField.value!==code){qrToggle.open=false;qrBox.replaceChildren();panel.querySelector('[data-manual-link]')?.remove();}
   codeField.value=code||'';
   codeGroup.hidden=copy.hidden=share.hidden=!code;
   refresh.hidden=!code&&!community&&!reciterRows;
   create.hidden=Boolean(code);
   total.hidden=!code&&!community&&!reciterRows;
   totalDuration.hidden=!code&&!community;
   const totalKey=community?'referralUi.communityTotal':'referralUi.total';
   if(inMenu){
    if(total.hidden)actions.append(refresh);
    else if(refresh.parentElement!==total)total.insertBefore(refresh,totalDuration);
    actions.hidden=!total.hidden;
    const display=code||community?
     uiLeaf(community?'referralUi.communityListening':'referralUi.invitedListening')+
     '<strong>'+esc(duration(seconds).replace(/(\p{N})\s+(?=\p{L})/gu,'$1\u00a0'))+'</strong>':'';
   if(display!==shownDuration){totalDuration.innerHTML=display;shownDuration=display;}
   }else setUiMessage(totalDuration,code||community?uiMessage(totalKey,{duration:duration(seconds)}):'');
   const invited=panel.querySelector('[data-referral-invitees]');
   const opened=invited.querySelector('details')?.open;
   invited.innerHTML=referralInviteesMarkup(referrals);
   if(opened&&invited.querySelector('details'))invited.querySelector('details').open=true;
   panel.querySelector('[data-referral-recommendations]').innerHTML=reciterRows;
   setUiMessage(status,code?'':uiMessage('referralUi.intro'));
  }catch{
   if(!live())return;
   refresh.hidden=false;
   setUiMessage(status,uiMessage('referralUi.unavailable'));
  }finally{
   busy=false;
   create.disabled=refresh.disabled=false;
  }
 }
 if(inMenu){
  const trigger=panel.querySelector('[data-ajr-toggle]'),body=panel.querySelector('#ajr-menu-content');
  trigger.onclick=()=>{
   if(!live())return;
   const open=body.hidden;
   body.hidden=!open;
   trigger.setAttribute('aria-expanded',String(open));
   if(open)return load('summary');
  };
 }else panel.ontoggle=event=>{if((!event||event.target===panel)&&panel.open)void load('summary');};
 create.onclick=()=>load('create');
 refresh.onclick=()=>load('summary');
 async function copyText(text,message){
  try{
   await device.clipboard.writeText(text);
   if(live())feedback(message);
  }catch{
   if(live()){codeField.focus();codeField.select();}
  }
 }
 copy.onclick=()=>{if(live()&&codeField.value)return copyText(codeField.value,'referralUi.copied');};
 if(inMenu){
  const button=panel.querySelector('[data-referral-link]');
  let sharing=false;
  async function send(method){
   const code=codeField.value;
   if(!live()||sharing||!codeFormat.test(code))return;
   const active=()=>live()&&codeField.value===code;
   sharing=button.disabled=share.disabled=true;
   feedback();
   try{
    await createAppSharing({navigator:device,active,text:()=>t('shareExtra.invite'),url:invitationUrl(code),
     notify:()=>feedback('shareExtra.copied'),fallback:url=>{
      let input=panel.querySelector('[data-manual-link]');
      if(!input){
       input=document.createElement('input');input.type='url';input.dir='ltr';input.readOnly=true;
       input.dataset.manualLink='';input.setAttribute('aria-label',t('shareExtra.linkTitle'));codeGroup.append(input);
      }
      input.value=url;input.focus();input.select();
     }})[method]();
   }finally{sharing=button.disabled=share.disabled=false;}
  }
  share.onclick=()=>send('share');
  button.onclick=()=>send('copy');
 }else share.onclick=async()=>{
  const code=codeField.value;
  if(!live()||share.disabled||!codeFormat.test(code))return;
  share.disabled=true;
  feedback();
  const text=t('referralUi.shareMessage',{code}),url=invitationUrl(code);
  try{
   if(typeof device?.share==='function'){
    try{await device.share({title:'SALAH',text,url});return;}
    catch(error){if(error?.name==='AbortError')return;}
   }
   if(live()&&codeField.value===code)await copyText(text+'\n'+url,'referralUi.inviteCopied');
  }finally{share.disabled=false;}
 };
 return panel;
}
