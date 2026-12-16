import{ownerErrorLeaf,uiNumberSet,ownerMessage,ownerLeaf,ownerText,ownerMarkup,ownerError,ownerHeading,ownerDate,ownerDateLeaf,ownerPaint,watchOwnerUi,stopOwnerUi,uiMessage,uiLeaf,uiSet,uiRaw,uiAttrs,uiAttribute,uiAttributeAttrs,t,getLocale}from './owner-i18n.js';
import{openRankMessage}from './support.js';
import{mountOwnerReturnCampaign}from './owner-return.js';
import{mountOwnerVisitors}from './owner-visitors.js';
import{mountOwnerCurrentActivity}from './owner-current-activity.js';
import{mountOwnerGeography}from './owner-geography.js';
import{ownerActivityView,bindOwnerActivity}from './owner-activity.js';
import{ownerUserRow}from './owner-user-list.js';
import{mountOwnerWorkspace}from './owner-workspace.js';
import{actionIcon,actionLabel}from './action-icons.js';
import{mountOwnerErrorSummary}from './owner-error-summary.js';
import{bindOwnerCardNavigation,createOwnerCardHistory}from './owner-card-navigation.js';
import{analyticsSite}from './analytics.js';
import{esc,title}from './ui.js';
import{notificationLabels}from './notification-status.js';
import{competitionProfilePreview}from './competition-view.js';
import{ownerUserCard,ownerUserCardPreview,validOwnerUserId,bindOwnerNotificationInfo,bindOwnerAwardHistory}from './owner-user-card.js';
import{createOwnerUserDetail}from './owner-user-detail.js';
import{ownerVerified,verifyOwner,signInOwner,signOutOwner,ownerStatistics,ownerGeography,ownerGeoMembers,ownerVisitors,ownerAppActivity,ownerUsers,ownerRankUser,ownerReleases,ownerNeedsMfa,ownerMfaFactors,enrollOwnerMfa,verifyOwnerMfa,onOwnerChange}from './owner-auth.js';
let screen=0,period=7;

async function showMfa(app,active,options){
 ownerPaint(app,(options.embedded?"<h2 data-i18n=\"ownerUi.secureSignIn\">Защищённый вход</h2>":ownerHeading('Защищённый вход'))+"<section class=\"panel section owner-login\"><h2>Google Authenticator</h2><div id=\"owner-mfa-step\"><p class=\"muted\" role=\"status\" data-i18n=\"ownerUi.checkingSecondFactor\">Проверяем второй этап входа…</p></div><button class=\"text-button\" id=\"owner-mfa-logout\" data-i18n=\"ownerUi.signOutAccount\">Выйти из аккаунта</button></section>");
 app.querySelector('#owner-mfa-logout').onclick=async()=>{await signOutOwner();if(active())showAdmin(app,options);};
 const area=app.querySelector('#owner-mfa-step');
 let factors;
 try{factors=await ownerMfaFactors();}catch(error){if(active())ownerError(area,error);return;}
 if(!active())return;
 const codeForm=factorId=>{
  const form=app.querySelector('#owner-mfa-code');
  form.onsubmit=async event=>{
   event.preventDefault();const button=form.querySelector('button'),input=form.querySelector('input'),status=form.querySelector('[role="status"]');button.disabled=true;ownerText(status,'Проверяем код…');
   try{await verifyOwnerMfa(factorId,input.value.trim());if(active())showAdmin(app,options);}
   catch(error){if(active())ownerError(status,error);}
   finally{input.value='';button.disabled=false;}
  };
 };
 const formHtml="<form id=\"owner-mfa-code\"><div class=\"field\"><label for=\"owner-totp\" data-i18n=\"ownerUi.authenticatorCode\">Код из Google Authenticator</label><input id=\"owner-totp\" type=\"text\" inputmode=\"numeric\" autocomplete=\"one-time-code\" pattern=\"[0-9]{6}\" minlength=\"6\" maxlength=\"6\" required placeholder=\"000000\"></div><button class=\"button\" type=\"submit\" data-i18n=\"ownerUi.confirmSignIn\">Подтвердить вход</button><p class=\"muted\" role=\"status\" aria-live=\"polite\"></p></form>";
 if(factors.length){
  ownerPaint(area,"<p class=\"muted\" data-i18n=\"ownerUi.enterOneTimeCode\">Введите одноразовый код для SALAH.</p>"+ (factors.length>1?"<div class=\"field\"><label for=\"owner-factor\" data-i18n=\"ownerUi.authenticator\">Аутентификатор</label><select id=\"owner-factor\">"+factors.map(f=>'<option value="'+esc(f.id)+'">'+esc(f.friendly_name||'SALAH')+'</option>').join('')+'</select></div>':'')+formHtml);
  codeForm(factors[0].id);
  if(factors.length>1)app.querySelector('#owner-factor').onchange=event=>codeForm(event.target.value);
  return;
 }
 ownerPaint(area,"<p class=\"muted\" data-i18n=\"ownerUi.enrollExplanation\">Привяжите Google Authenticator к кабинету SALAH. Статистика откроется после подтверждения шестизначным кодом.</p><button class=\"button\" id=\"owner-mfa-enroll\" data-i18n=\"ownerUi.setupAuthenticator\">Настроить Google Authenticator</button><p class=\"muted\" role=\"status\" aria-live=\"polite\"></p>");
 app.querySelector('#owner-mfa-enroll').onclick=async event=>{
  event.target.disabled=true;
  try{
   const enrollment=await enrollOwnerMfa();if(!active())return;
   ownerPaint(area,"<p class=\"muted\" data-i18n=\"ownerUi.scanAuthenticatorQr\">В Google Authenticator нажмите «+» и отсканируйте QR-код. Сохраните ключ в надёжном месте: он позволит восстановить коды при потере телефона.</p><img class=\"owner-mfa-qr\" alt=\"QR-код для привязки Google Authenticator\"><details class=\"owner-mfa-key\"><summary data-i18n=\"ownerUi.manualBackupKey\">Ключ для ручного ввода и резервной копии</summary><p class=\"muted\" data-i18n=\"ownerUi.secretKeyHint\">Название: SALAH. Тип ключа: по времени. Не отправляйте этот ключ другим людям.</p><code></code></details>"+formHtml);
   const qr=enrollment.totp.qr_code;
   app.querySelector('.owner-mfa-qr').src=qr.startsWith('data:image/')?qr:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(qr);
   app.querySelector('.owner-mfa-key code').textContent=enrollment.totp.secret;
   codeForm(enrollment.id);
  }catch(error){if(active()){ownerError(area.querySelector('[role="status"]'),error);event.target.disabled=false;}}
 };
}

export async function showAdmin(app,options={}){
 app.ownerDispose?.();
 const id=++screen;app.dataset.ownerScreen=String(id);
 const active=()=>app.dataset.ownerScreen===String(id)&&(options.isActive?options.isActive():location.hash.split('?')[0]==='#admin');
 ownerPaint(app,(options.embedded?'':ownerHeading('Кабинет владельца'))+"<section class=\"panel section\"><p role=\"status\" data-i18n=\"ownerUi.checkingAccess\">Проверяем доступ…</p></section>");
 let allowed=ownerVerified(),accessError=null;
 if(!allowed)try{allowed=await verifyOwner();}catch(error){accessError=error;}
 if(!active())return;
 if(!allowed&&accessError&&![401,403].includes(accessError.status)){
  ownerPaint(app,(options.embedded?'':ownerHeading('Кабинет владельца'))+"<section class=\"panel section owner-login\"><p role=\"status\" data-i18n=\"ownerUi.signInServiceUnavailable\">Сервис входа временно не отвечает. Не удалось проверить доступ к кабинету.</p><p class=\"muted\" data-i18n=\"ownerUi.noNewRegistration\">Повторная регистрация не нужна. Сохранённый вход не очищается.</p><button type=\"button\" class=\"button\" id=\"owner-access-retry\" data-i18n=\"ownerUi.retryAccessCheck\">Повторить проверку</button><a class=\"text-button\" href=\"#more\" data-i18n=\"ownerUi.backMenu\">Вернуться в меню</a></section>");
  const retry=()=>{if(active()&&!document.hidden)void showAdmin(app,options);};
  const timer=setTimeout(retry,30000);window.addEventListener('online',retry);
  app.ownerDispose=()=>{clearTimeout(timer);window.removeEventListener('online',retry);};
  app.querySelector('#owner-access-retry').onclick=retry;return;
 }
 if(!allowed&&ownerNeedsMfa()){await showMfa(app,active,options);return;}
 if(!allowed){
  if(options.embedded){ownerPaint(app,'');return;}
  ownerPaint(app,ownerHeading('Вход владельца')+"<section class=\"panel section owner-login\"><p class=\"muted\" data-i18n=\"ownerUi.ownerSignInNote\">Войдите в личный аккаунт SALAH. Доступ к кабинету проверяется на сервере.</p><form id=\"owner-login\"><div class=\"field\"><label for=\"owner-email\" data-i18n=\"ownerUi.email\">Электронная почта</label><input id=\"owner-email\" type=\"email\" autocomplete=\"username\" required maxlength=\"254\"></div><div class=\"field\"><label for=\"owner-password\" data-i18n=\"ownerUi.password\">Пароль</label><input id=\"owner-password\" type=\"password\" autocomplete=\"current-password\" required maxlength=\"256\"></div><button class=\"button\" type=\"submit\" data-i18n=\"ownerUi.signIn\">Войти</button><p class=\"owner-status muted\" role=\"status\" aria-live=\"polite\"></p></form><a class=\"text-button\" href=\"#more\" data-i18n=\"ownerUi.backMenu\">Вернуться в меню</a></section>");
  const form=app.querySelector('#owner-login');
  form.onsubmit=async event=>{
   event.preventDefault();const button=form.querySelector('button');const password=form.querySelector('#owner-password');const status=form.querySelector('.owner-status');button.disabled=true;ownerText(status,'Проверяем вход…');
   try{await signInOwner(form.querySelector('#owner-email').value,password.value);if(active())showAdmin(app,options);}
   catch(error){if(active())ownerError(status,error);}
   finally{password.value='';button.disabled=false;}
  };
  return;
 }
 let stopActivity=()=>{},selectedActivityDay=null,lastStats=null,lastStatsPeriod=null;
 const site=analyticsSite();
 const detailedReports=site?'<a class="text-button owner-reports-link" href="'+esc(site)+'" target="_blank" rel="noopener noreferrer">'+ownerLeaf('Подробные отчёты в GoatCounter')+' '+actionIcon('external')+'</a>':'';
 ownerPaint(app,(options.embedded?'':ownerHeading('Кабинет владельца'))+"<a class=\"list-button owner-support-link\" href=\"#support?owner=1\"><span><span data-i18n=\"ownerUi.userRequests\">Обращения пользователей</span><span class=\"support-state-dot\" data-owner-support-status hidden></span></span></a><section class=\"panel section admin-intro\"><div class=\"owner-topline\"><span class=\"owner-private\"><span aria-hidden=\"true\">●</span> <span data-i18n=\"ownerUi.personalWorkspace\">Личный кабинет</span></span>"+(options.embedded?'':"<button class=\"text-button\" id=\"owner-sign-out\" data-i18n=\"ownerUi.signOut\">Выйти</button>")+"</div><div class=\"owner-sections\" role=\"tablist\" aria-label=\"Разделы кабинета\" data-i18n-aria-label=\"ownerUi.workspaceSections\">"+[['users','Пользователи'],['activity','Посещения']].map(([view,label])=>'<button type="button" id="owner-tab-'+view+'" data-view="'+view+'" role="tab" aria-controls="owner-panel-'+view+'">'+ownerLeaf(label)+(view==='users'?'<span id="owner-users-count" aria-live="polite">…</span>':'')+'</button>').join('')+"</div><div id=\"owner-periods\" class=\"owner-periods\" role=\"group\" aria-label=\"Период статистики\" data-i18n-aria-label=\"ownerUi.statisticsPeriod\">"+[[1,'Сутки'],[7,'Неделя'],[30,'Месяц']].map(([days,label])=>'<button type="button" data-period="'+days+'" aria-pressed="'+(period===days)+'">'+ownerLeaf(label)+'</button>').join('')+"</div><div id=\"owner-panel-users\" class=\"owner-view owner-users\" role=\"tabpanel\" aria-labelledby=\"owner-tab-users\" hidden><div id=\"owner-users-list\"></div></div><div id=\"owner-panel-activity\" class=\"owner-view\" role=\"tabpanel\" aria-labelledby=\"owner-tab-activity\" hidden><div id=\"owner-visitors-content\"></div><div class=\"owner-chart-heading\"><span class=\"owner-activity-label\" data-i18n=\"ownerUi.siteVisitors\">Посетители сайта</span><button type=\"button\" class=\"text-button\" id=\"owner-refresh\" data-i18n=\"ownerUi.refresh\">Обновить</button></div><p id=\"owner-activity-status\" role=\"status\" aria-live=\"polite\"></p><div id=\"owner-activity-content\"></div><div id=\"owner-geography-content\"></div></div><section class=\"owner-release-history\"><button type=\"button\" class=\"text-button\" id=\"owner-release-toggle\" aria-expanded=\"false\" aria-controls=\"owner-release-content\" data-i18n=\"ownerUi.workspaceChanges\">Изменения кабинета</button><div id=\"owner-release-content\" class=\"owner-release-content\" hidden></div></section></section>");
 const stopOwnerReturn=mountOwnerReturnCampaign(app.querySelector('#owner-panel-users'),{isActive:active,reporter:options.errorReporter});
 const visitors=mountOwnerVisitors(app.querySelector('#owner-visitors-content'),{load:ownerVisitors,isActive:()=>active()&&ownerVerified()});
 const geography=mountOwnerGeography(app.querySelector('#owner-geography-content'),{load:ownerGeography,loadMembers:ownerGeoMembers,onUser:(user,button)=>openUser(user,button),isActive:()=>active()&&ownerVerified()});
 mountOwnerErrorSummary(app.querySelector('.admin-intro'),{isActive:active});
 if(!active())return;const workspace=mountOwnerWorkspace(app,{isActive:active,onSelect:view=>selectView(view)});
 const currentActivity=mountOwnerCurrentActivity(app.querySelector('#owner-panel-current'),{load:ownerAppActivity,isActive:()=>active()&&ownerVerified(),subscribe:onOwnerChange});
 globalThis.window?.dispatchEvent?.(new Event('salah:support-status-refresh'));
 const history=app.querySelector('#owner-release-toggle'),historyContent=app.querySelector('#owner-release-content');let historyOpen=false;
 history.onclick=async()=>{historyOpen=!historyOpen;history.setAttribute('aria-expanded',String(historyOpen));historyContent.hidden=!historyOpen;
  if(!historyOpen||historyContent.dataset.loaded)return;ownerText(historyContent,'Загружаем изменения…');
  try{const data=await ownerReleases();if(!active()||!historyOpen)return;if(!Array.isArray(data.releases))throw Error('Не удалось загрузить изменения.');
   ownerPaint(historyContent,data.releases.slice(0,12).map(row=>'<div><strong lang="ru" translate="no">'+esc(row.date)+(row.version?' · '+esc(row.version):'')+'</strong><ul>'+(Array.isArray(row.changes)?row.changes:[]).filter(x=>typeof x==='string').slice(0,8).map(x=>'<li lang="ru" translate="no">'+esc(x)+'</li>').join('')+'</ul></div>').join(''));historyContent.dataset.loaded='1';
  }catch(error){if(active()&&historyOpen)ownerError(historyContent,error);}
 };
 const panels=Object.fromEntries(['home','users','activity','current','teachers','team','tools'].map(view=>[view,app.querySelector('#owner-panel-'+view)])),tabs=Array.from(app.querySelectorAll('[data-view]'));
 const entryHash=location.hash,entryParams=new URLSearchParams(entryHash.split('?')[1]||'');
 const requestedView=entryParams.get('view'),listenerId=requestedView==='profile'&&validOwnerUserId(entryParams.get('listener'))?entryParams.get('listener'):null;const initialView=requestedView==='overview'?'activity':requestedView;let selectedView=initialView==='profile'?'users':Object.hasOwn(panels,initialView)?initialView:'home',usersPage=1,usersLoad=0,usersBusy=false,usersLoaded=false,usersSnapshot=[],selectedUser=null,profileOpener=null;
 const cardArea=app.querySelector('#owner-panel-users');cardArea.insertAdjacentHTML('beforeend',ownerMarkup('<section class="owner-profile-screen" id="owner-user-detail" hidden><header class="owner-profile-navigation"><button type="button" class="text-button" id="owner-user-back">'+actionIcon('back')+ownerLeaf('Пользователи')+"</button><button type=\"button\" class=\"text-button\" id=\"owner-user-refresh\" data-i18n=\"ownerUi.refresh\">Обновить</button></header><div id=\"owner-user-card\"></div><p class=\"muted owner-card-status\" id=\"owner-user-card-status\" role=\"status\" aria-live=\"polite\"></p></section>"));
 const detail=app.querySelector('#owner-user-detail'),card=app.querySelector('#owner-user-card'),cardStatus=app.querySelector('#owner-user-card-status');
 app.append?.(detail);
 const rankPreview=listenerId?ownerUserCardPreview(competitionProfilePreview(listenerId)):'';
 let privateProfile={};
 const profileDetail=createOwnerUserDetail({isActive:active,onChange:state=>{privateProfile=state;renderCard();}});
 const bindRankMessage=()=>{
  if(!listenerId)return;
  const write=card.querySelector('.owner-user-write'),recipient=selectedUser.id;
  if(!write)return;
  write.href='#support?owner=1';
  write.onclick=event=>{
   event.preventDefault();
   if(!active()||returningToRank||location.hash!==entryHash||selectedUser?.id!==recipient||!ownerVerified())return;
   if(!openRankMessage(app,recipient))uiSet(cardStatus,'supportUi.openFailed','Не удалось открыть обращения.');
  };
 };
 const renderCard=()=>{if(!selectedUser)return;const focused=document.activeElement?.id==='owner-user-name',markup=listenerId&&!privateProfile.details&&!privateProfile.error?rankPreview:ownerUserCard(selectedUser,listenerId?{...privateProfile,loading:false}:privateProfile);if(card.innerHTML!==markup){const top=card.scrollTop;ownerPaint(card,markup);bindOwnerNotificationInfo(card);bindOwnerAwardHistory(card,privateProfile.details?.awards);bindRankMessage();if(focused)card.querySelector('#owner-user-name').focus({preventScroll:true});card.scrollTop=top;}};
 let listPosition=null;
 const closeCard=()=>{const previous=selectedUser?.id;profileDetail.reset();privateProfile={};selectedUser=null;detail.hidden=true;ownerPaint(card,'');uiRaw(cardStatus,'');app.classList.remove('owner-profile-open');document.body?.classList.remove('owner-profile-page');app.querySelector('#owner-users-list').hidden=false;if(profileOpener?.isConnected!==false&&profileOpener?.focus)profileOpener.focus({preventScroll:true});else Array.from(app.querySelectorAll('[data-user]')).find(button=>button.dataset.user===previous)?.focus({preventScroll:true});profileOpener=null;if(listPosition)window.scrollTo?.({...listPosition,behavior:'instant'});};
 const cardHistory=createOwnerCardHistory({dismiss:closeCard,isActive:active,win:window,profileUrl:href=>href.split('#')[0]+'#admin?view=profile',onRoute:()=>window.dispatchEvent?.(new Event('salah:route-history'))});
 const openUser=(user,opener=null)=>{if(!validOwnerUserId(user.id)||(!listenerId&&!cardHistory.open()))return;profileOpener=opener;listPosition={left:window.scrollX||0,top:window.scrollY||0};selectedUser=user;renderCard();uiRaw(cardStatus,'');app.querySelector('#owner-users-list').hidden=true;detail.hidden=false;app.classList.add('owner-profile-open');document.body?.classList.add('owner-profile-page');window.scrollTo?.({top:0,left:0,behavior:'instant'});card.scrollTop=0;card.querySelector('#owner-user-name').focus({preventScroll:true});void profileDetail.select(user.id);};
 const backButton=app.querySelector('#owner-user-back'),refreshButton=app.querySelector('#owner-user-refresh');
 let rankRequest=0,returningToRank=false;
 const returnFromCard=()=>{
  if(!listenerId){cardHistory.back();return;}
  if(returningToRank)return;
  returningToRank=true;rankRequest++;
  if(/^#quran\?/.test(window.history?.state?.salahRankProfileBack||''))window.history.back();
  else location.replace('#quran?view=reciters&filter=salah-top');
 };
 const clearRankCard=message=>{profileDetail.reset();selectedUser=null;ownerPaint(card,'');ownerText(cardStatus,message);};
 const loadRankUser=async()=>{
  const request=++rankRequest;
  detail.hidden=false;app.classList.add('owner-profile-open');document.body?.classList.add('owner-profile-page');
  if(!selectedUser){ownerPaint(card,rankPreview);card.querySelector('#owner-user-name').focus({preventScroll:true});}
  uiRaw(cardStatus,'');refreshButton.disabled=true;
  const current=()=>active()&&location.hash===entryHash&&request===rankRequest;
  try{
   const user=await ownerRankUser(listenerId);
   if(!current())return;
   if(!ownerVerified()||!validOwnerUserId(user?.id)){clearRankCard('Карточка пользователя недоступна.');return;}
   if(selectedUser?.id===user.id){selectedUser=user;renderCard();uiRaw(cardStatus,'');void profileDetail.refresh();}
   else openUser(user);
  }catch{if(current())clearRankCard('Карточка пользователя недоступна. Обновите рейтинг или попробуйте ещё раз.');}
  finally{if(current())refreshButton.disabled=false;}
 };
 backButton.onclick=returnFromCard;
 if(listenerId)ownerPaint(backButton,actionIcon('back')+ownerLeaf('Топ SALAH'));
 bindOwnerCardNavigation(detail,{dismiss:returnFromCard,isOpen:()=>!!selectedUser||!!listenerId});
 refreshButton.onclick=()=>{if(listenerId)return loadRankUser();void profileDetail.refresh();return readUsers(true);};
  const readUsers=async(quiet=false)=>{if(quiet&&usersBusy)return;usersBusy=true;const version=++usersLoad,area=app.querySelector('#owner-users-list'),count=app.querySelector('#owner-users-count');if(!quiet||!area.children.length)ownerPaint(area,"<p class=\"muted\" role=\"status\" data-i18n=\"ownerUi.loadingUsers\">Загружаем пользователей…</p>");try{const result=await ownerUsers(usersPage);if(!active()||version!==usersLoad)return;if(!Number.isSafeInteger(result.total)||result.total<0||!Array.isArray(result.users))throw Error('Список пользователей временно недоступен.');uiNumberSet(count,result.total);const date=value=>value?new Date(value).toLocaleString('ru-RU',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'Ещё не входил';usersSnapshot=result.users;usersLoaded=true;
 if(selectedUser){const current=usersSnapshot.find(user=>user.id===selectedUser.id);if(current){selectedUser=current;if(!card.querySelector('.owner-award-dialog[open]'))renderCard();uiRaw(cardStatus,'');}else ownerText(cardStatus,'Пользователь сейчас на другой странице списка. Данные карточки пока не обновлены.');}
 const focusedUid=document.activeElement?.closest?.('[data-user]')?.dataset.user;ownerPaint(area,'<p class="owner-users-heading"><span>'+uiLeaf('ownerUi.registeredCount','Зарегистрировано: {count}',{count:result.total})+'</span><span class="presence-status is-online">' +uiLeaf('ownerUi.onlineCount','{count} в сети',{count:result.online||0})+'</span></p><div class="owner-user-rows">'+(result.users.length?result.users.map(user=>ownerUserRow(user)).join(''):"<p class=\"muted\" data-i18n=\"ownerUi.noRegisteredUsers\">Пока нет зарегистрированных пользователей.</p>")+'</div>'+(result.total>50?'<div class="button-row"><button class="text-button" id="users-prev" '+(usersPage===1?'disabled':'')+"><span data-i18n=\"common.back\">Назад</span></button><span>"+usersPage+' / '+Math.ceil(result.total/50)+'</span><button class="text-button" id="users-next" '+(usersPage*50>=result.total?'disabled':'')+"><span data-i18n=\"ownerUi.next\">Далее</span></button></div>":'')+"<button class=\"text-button\" id=\"users-refresh\" data-i18n=\"ownerUi.refreshList\">Обновить список</button>");area.querySelectorAll('[data-user]').forEach(button=>button.onclick=()=>{const user=usersSnapshot.find(row=>row.id===button.dataset.user);if(user)openUser(user);});void hydrateUserAvatars();if(focusedUid&&detail.hidden)Array.from(area.querySelectorAll('[data-user]')).find(button=>button.dataset.user===focusedUid)?.focus({preventScroll:true});const prev=area.querySelector('#users-prev'),next=area.querySelector('#users-next');if(prev)prev.onclick=()=>{usersPage--;readUsers();};if(next)next.onclick=()=>{usersPage++;readUsers();};area.querySelector('#users-refresh').onclick=()=>readUsers();}catch(error){if(active()&&version===usersLoad){if(selectedUser){ownerError(cardStatus,error);return;}if(quiet&&usersLoaded){ownerText(area.querySelector('#users-refresh'),'Не удалось обновить · Повторить');return;}uiRaw(count,'—');ownerPaint(area,'<p class="muted" role="status">'+ownerErrorLeaf(error)+"</p><button type=\"button\" class=\"text-button\" id=\"users-retry\" data-i18n=\"common.retry\">Повторить</button>");area.querySelector('#users-retry').onclick=()=>readUsers();}}finally{if(version===usersLoad)usersBusy=false;}};
 let listAvatars=null,avatarLoading=null,avatarBusy=false,avatarAgain=false,avatarScrollTimer=null;
 const hydrateUserAvatars=async()=>{if(!active()||selectedView!=='users'||selectedUser)return;if(avatarBusy){avatarAgain=true;return;}avatarBusy=true;try{if(!listAvatars){avatarLoading??=import('./owner-team-avatars.js');const {createStaffAvatarManager}=await avatarLoading;if(!active()||selectedView!=='users'||selectedUser)return;listAvatars=createStaffAvatarManager({isActive:()=>active()&&selectedView==='users'&&!selectedUser,includeNode:node=>{const r=node.getBoundingClientRect();return r.height>0&&r.bottom>=-120&&r.top<(window.innerHeight||800)+120;}});}await listAvatars.hydrate(app.querySelector('#owner-users-list'));}catch{}finally{avatarBusy=false;if(avatarAgain){avatarAgain=false;void hydrateUserAvatars();}}};
 const avatarScroll=()=>{if(!active()||selectedView!=='users'||selectedUser||avatarScrollTimer!==null)return;avatarScrollTimer=setTimeout(()=>{avatarScrollTimer=null;void hydrateUserAvatars();},100);};window.addEventListener('scroll',avatarScroll,{passive:true,capture:true});
 const selectView=view=>{if(view==='overview')view='activity';if(!Object.hasOwn(panels,view))view='home';if(!workspace.canLeave(view))return false;if(selectedView==='activity'&&view!=='activity')geography.resetView();workspace.select(view);if(view!=='users'&&selectedUser)cardHistory.back();selectedView=view;currentActivity.setActive(view==='current');if(view!=='users'){listAvatars?.dispose();listAvatars=null;}else void hydrateUserAvatars();for(const [name,panel]of Object.entries(panels))panel.hidden=name!==view;for(const tab of tabs){const selected=tab.dataset.view===view;tab.setAttribute('aria-selected',String(selected));tab.setAttribute('tabindex',selected?'0':'-1');}app.querySelector('#owner-periods').hidden=view!=='activity';if(view==='users'&&usersLoad>0)void readUsers(true);return true;};
 tabs.forEach((tab,index)=>{tab.onclick=()=>workspace.navigate(tab.dataset.view);tab.onkeydown=event=>{const target=event.key==='Home'?0:event.key==='End'?tabs.length-1:event.key==='ArrowRight'?(index+1)%tabs.length:event.key==='ArrowLeft'?(index+tabs.length-1)%tabs.length:null;if(target===null)return;event.preventDefault();workspace.navigate(tabs[target].dataset.view);if(tabs[target].getAttribute('aria-selected')==='true')tabs[target].focus();};});
 selectView(selectedView);
 const presenceTimer=setInterval(()=>{if(!active()){app.ownerDispose?.();return;}if(!listenerId&&!document.hidden&&selectedView==='users')void readUsers(true);},30000);
 const closePolling=()=>{if(!active())app.ownerDispose?.();};window.addEventListener('hashchange',closePolling);
 app.ownerHandleRoute=hash=>{if(!active()||!ownerVerified()||hash.split('?')[0]!=='#admin'||listenerId&&hash!==entryHash)return false;const requested=new URLSearchParams(hash.split('?')[1]||'').get('view')||'home';if(requested==='profile')return !!selectedUser;const target=requested==='overview'?'activity':Object.hasOwn(panels,requested)?requested:'home';if(target!==selectedView)selectView(target);return true;};
 const stopRankAccess=listenerId?onOwnerChange(()=>{if(active()&&!ownerVerified()){rankRequest++;clearRankCard('Подтвердите вход владельца.');refreshButton.disabled=false;}}):()=>{};
 app.ownerDispose=()=>{stopOwnerUi(app);rankRequest++;stopRankAccess();stopOwnerReturn();visitors.dispose();geography.dispose();currentActivity.dispose();stopActivity();delete app.ownerHandleRoute;document.body?.classList.remove('owner-profile-page');listAvatars?.dispose();listAvatars=null;if(avatarScrollTimer!==null)clearTimeout(avatarScrollTimer);window.removeEventListener('scroll',avatarScroll,true);workspace.dispose();profileDetail.dispose();privateProfile={};cardHistory.dispose();clearInterval(presenceTimer);window.removeEventListener('hashchange',closePolling);};
 let load=0;
 const readStats=async()=>{
  void visitors.refresh(period);
  void geography.refresh(period);
  const version=++load,activity=app.querySelector('#owner-activity-content'),status=app.querySelector('#owner-activity-status'),button=app.querySelector('#owner-refresh');
  status.className='';ownerText(status,lastStats?'Обновляем статистику…':'Загружаем статистику…');activity.setAttribute('aria-busy','true');button.disabled=true;ownerText(button,'Обновляем…');
  if(!lastStats)ownerPaint(activity,"<p class=\"muted\" role=\"status\" data-i18n=\"ownerUi.loadingStatistics\">Загружаем статистику…</p>");
  try{
   const stats=await ownerStatistics(period);if(!active()||version!==load)return;
   if(!Number.isSafeInteger(stats.total)||stats.total<0||!Array.isArray(stats.stats))throw Error('Статистика временно недоступна.');
   const view=ownerActivityView(stats,period,selectedActivityDay,detailedReports);
   stopActivity();ownerPaint(activity,view.html);stopActivity=bindOwnerActivity(activity,view.model,{onSelect:day=>selectedActivityDay=day});lastStats=stats;lastStatsPeriod=period;uiRaw(status,'');
  }catch(error){if(active()&&version===load){
   if(error?.status===401||error?.status===403||!ownerVerified()){visitors.clear();geography.clear();stopActivity();lastStats=null;lastStatsPeriod=null;selectedActivityDay=null;}
   status.className='owner-activity-warning';lastStats?ownerText(status,'Не удалось обновить. Показаны последние загруженные данные.'):ownerError(status,error);
   if(!lastStats)ownerPaint(activity,'');
   else{if(period!==lastStatsPeriod){void visitors.refresh(lastStatsPeriod);void geography.refresh(lastStatsPeriod);}period=lastStatsPeriod;app.querySelectorAll('[data-period]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.period)===period)));}
  }}finally{if(active()&&version===load){activity.setAttribute('aria-busy','false');button.disabled=false;ownerText(button,'Обновить');}}
 };
 app.querySelector('#owner-refresh').onclick=readStats;
 app.querySelectorAll('[data-period]').forEach(button=>button.onclick=()=>{period=Number(button.dataset.period);app.querySelectorAll('[data-period]').forEach(item=>item.setAttribute('aria-pressed',String(Number(item.dataset.period)===period)));readStats();});
 if(app.querySelector('#owner-sign-out'))app.querySelector('#owner-sign-out').onclick=async()=>{try{await signOutOwner();if(active())showAdmin(app,options);}catch(error){if(active())ownerError(app.querySelector('#owner-activity-status'),error);}};
 if(listenerId){void loadRankUser();return;}
 if(initialView==='profile'&&window.location){window.history?.replaceState(window.history.state,'','#admin?view=users');window.dispatchEvent?.(new Event('salah:route-history'));}readUsers();readStats();
}

// The account shell owns navigation. This panel never grants access from a
// saved session or client-side identity; the existing server gate and MFA stay.
export async function mountOwnerAccount(container,{isActive}={}){
 if(container.dataset.ownerAccountMount)return;container.dataset.ownerAccountMount='1';
 const active=()=>container.isConnected&&location.hash.split('?')[0]==='#account'&&(!isActive||isActive());let unsubscribe=()=>{};
 const cleanup=()=>{if(!active()){unsubscribe();delete container.dataset.ownerAccountMount;window.removeEventListener('hashchange',cleanup);}};
 const update=()=>{if(!active()){cleanup();return;}if(!ownerVerified()&&!ownerNeedsMfa()){container.hidden=true;container.replaceChildren?.();ownerPaint(container,'');return;}container.hidden=false;ownerPaint(container,"<a class=\"owner-cabinet-launch\" href=\"#admin\"><span data-i18n=\"ownerUi.ownerWorkspace\">Кабинет владельца</span><span aria-hidden=\"true\">→</span></a>");};
 unsubscribe=onOwnerChange(update);window.addEventListener('hashchange',cleanup);try{await verifyOwner();}catch{}update();
}
