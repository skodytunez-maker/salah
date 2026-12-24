import {personalDataAllowed} from './audience.js';
import {esc} from './ui.js';
import {OWNER_PROJECT_URL,OWNER_PUBLIC_KEY} from './owner-auth.js';
import {radioListeningState,subscribeRadioListening} from './radio-listening.js';
import {QURAN_SHARE_BASE,togetherCode,parseListeningQr} from './quran-listen-share-core.js';

const label=source=>source==='radio'?'Радио SALAH':'Коран';
const errors={known:'Вы уже в списке близких.',gone:'Запрос или участник больше недоступен.',present:'Этот человек уже в группе.',expired:'Приглашение истекло. Попросите новый QR-код.',wait:'Приглашение уже отправлено.',unknown:'Обновите список близких.',inactive:'Встреча уже завершена.',full:'Вместе могут слушать до 10 человек.'};
const people='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 6 0 0 1 14 0v1M16 5a3.5 3.5 0 0 1 0 7m2 2c3 1 4 3 4 6"/></svg>';
const groupIcon='<svg viewBox="0 0 28 24" fill="currentColor" aria-hidden="true"><circle cx="10" cy="7" r="4.25"/><circle cx="20" cy="8" r="3.55" opacity=".8"/><path d="M1.5 19.3c0-4.1 3.9-6.7 8.5-6.7s8.5 2.6 8.5 6.7c0 1.4-.8 2-2.2 2H3.7c-1.4 0-2.2-.6-2.2-2Z"/><path opacity=".8" d="M17.3 13.5c1-.4 1.9-.5 2.8-.5 3.7 0 6.5 2.5 6.5 5.7 0 1.2-.6 1.8-1.9 1.8h-4.4c.4-2.6-.7-5-3-7Z"/></svg>';
const action=(op,title,style='',id='')=>'<button type="button" class="'+style+'" data-lt="'+op+'" data-id="'+esc(id)+'">'+title+'</button>';
const saveBox='<label class="lt-save"><input type="checkbox" data-save> Добавить друг друга в «Близкие»</label>';
const groupLimit=10;
// Display-only summary. Never submit it as listening credit. A host hears
// one interval, however many participants are present. A guest receives
// absolute personal totals, so replayed snapshots must not add another delta.
export function meetingSummary(previous,room,total,measuredSeconds=0){
 if(!room?.id)return null;
 const same=previous?.id===room.id&&previous.control===room.control&&previous.host===room.host;
 const valid=Number.isSafeInteger(total)&&total>=0;
 const base=same&&previous.base!==null?previous.base:valid?total:null;
 const peak=Math.max(same?previous.peak:1,Math.min(groupLimit,room.count||1));
 let ms=same?previous.ms:0;
 if(room.control&&room.count>1&&Number.isFinite(measuredSeconds)&&measuredSeconds>0)ms+=measuredSeconds*1000;
 else if(!room.host&&base!==null&&valid)ms=Math.max(ms,total-base);
 return {id:room.id,control:room.control,host:room.host,base,ms,peak};
}
function summaryLine(summary){
 if(!summary||summary.peak<2)return '';
 const seconds=Math.floor(summary.ms/1000);
 const value=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
 return summary.host&&!summary.control?'':'Вместе · '+value;
}
function participants(count){
 return '<div class="lt-participants"><span>Участники</span><strong>'+groupIcon+count+' из '+groupLimit+'</strong></div>';
}
const localKey=user=>'salah:together-leave:'+user;
function pending(user){try{return localStorage.getItem(localKey(user));}catch{return null;}}
function setPending(user,id){try{if(id)localStorage.setItem(localKey(user),id);else localStorage.removeItem(localKey(user));}catch{}}

// Bind both request and response to the account that initiated the action.
async function transport(getClient,user,payload){
 // Retrying reads is safe. A timed-out invitation or join may have succeeded already.
 const retryable=payload.op==='status'||payload.op==='preview';
 for(let attempt=0;;attempt++){
  // Don't pin the room's only transport slot on a stalled auth lock.
  // Expire only this waiter. Late credentials cannot initiate a POST.
  let deadline;
  const {data,error}=await Promise.race([
   getClient().auth.getSession(),
   new Promise((_,reject)=>{deadline=setTimeout(()=>reject(Error('connection')),12000);})
  ]).finally(()=>clearTimeout(deadline));
  if(error)throw Error('connection');
  if(!data?.session?.access_token||data.session.user.id!==user)throw Error('session');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
  try{
   const response=await fetch(OWNER_PROJECT_URL+'/functions/v1/listen-together',{
    method:'POST',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:controller.signal,
    headers:{apikey:OWNER_PUBLIC_KEY,Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'},
    body:JSON.stringify({payload})
   });
   if(response.status===401||response.status===403)throw Error('session');
   if(response.status===404)throw Error('missing');
   if(!response.ok)throw Error(response.status>=500?'unavailable':'request');
   const result=await response.json();
   if(!result||typeof result!=='object'||Array.isArray(result))throw Error('unavailable');
   return result;
  }catch(e){
   if(!retryable||attempt||['session','missing','request'].includes(e.message)||globalThis.navigator?.onLine===false)throw e;
  }finally{clearTimeout(timer);}
  await new Promise(resolve=>setTimeout(resolve,500));
 }
}

export function initTogether({playback,ruqyah,getAccount,getClient,credit,request=transport}){
 // Serialize writes with room updates, while keeping feedback local to each recipient.
 let renewPending=false,syncFailures=0;
 const invitations=new Set(),inviteErrors=new Map();
 function clearInvites(){renewPending=false;invitations.clear();inviteErrors.clear();}
 function canInvite(id){
  return room?.control&&!depart&&room.count<groupLimit&&contacts.some(c=>c.id===id&&!c.here&&!c.invited);
 }
 function flushInvites(){
  if(busy||depart)return;
  for(const id of invitations){
   if(canInvite(id)){void send('invite',{contact:id});return;}
   invitations.delete(id);
  }
  paint();
 }
 let peers=[],tab='meeting',manage=false;
 let summary=null;
 function paintSummary(){
  const line=dialog?.open&&dialog.querySelector('[data-lt-summary]');
  if(!line)return;
  line.textContent=summaryLine(summary);line.hidden=!line.textContent;
 }
 let user='',device='',source='quran',room=null,contacts=[],offer=null,code='',dialog,chip,scanner,
     lastView='',error='',note='',busy=false,ready=false,epoch=0,ms=0,due=0,depart='',lastBeat=0,changed=false,paused=false;
 // Only measured audio advances the shared ledger. Schedule from the start
 // of a request so a round trip does not add another delay to each second.
 let wake=null,rosterAt=0,lastSentMs=0;
 function cancelWake(){if(wake!==null)clearTimeout(wake);wake=null;}
 function fastRoom(){
  if(!room||depart||room.count<2)return false;
  if(room.control)return !paused;
  return !room.host&&!document.hidden&&(dialog?.open||/^#quran\?.*\bfilter=(?:my-top|salah-top)\b/.test(location.hash));
 }
 function scheduleWake(){
  cancelWake();
  if(!fastRoom()||busy||navigator.onLine===false)return;
  wake=setTimeout(()=>{wake=null;tick();},Math.max(0,due-Date.now())+(room.control?100:0));
 }
 const playing=()=>radioListeningState()?.status==='playing'?'radio':ruqyah?.state?.status==='playing'?'ruqyah':playback.state.status==='playing'?'quran':'';
 // A private signal can only request a refresh, never open or accept a room.
 let watch=null,refreshPending=false,retryAt=0,retryDelay=4000;
 function stopWatching(){
  const old=watch;watch=null;refreshPending=false;retryAt=0;retryDelay=4000;
  if(old?.channel)try{Promise.resolve(old.client.removeChannel(old.channel)).catch(()=>{});}catch{}
 }
 function refreshTogether(){
  checkUser();
  if(!user||document.hidden||depart||code)return;
  if(busy){refreshPending=true;return;}
  refreshPending=false;rosterAt=0;
  void send(room?.control?'pulse':'status');
 }
 // Only the current failed subscription may schedule its replacement.
 // Use the existing tick, keeping normal status polling and user actions independent.
 function retryWatch(current){
  if(current!==watch)return;
  watch=null;retryAt=Date.now()+retryDelay;retryDelay=Math.min(60000,retryDelay*2);
  if(current.channel)try{Promise.resolve(current.client.removeChannel(current.channel)).catch(()=>{});}catch{}
  if(contacts.length)due=Math.min(due,Date.now()+4000);
 }
 async function watchInvitations(){
  if(!user||watch||document.hidden||navigator.onLine===false||Date.now()<retryAt)return;
  const current=watch={online:false},account=user;
  try{
   const client=current.client=getClient();
   if(!client?.channel||!client.realtime?.setAuth)return retryWatch(current);
   await client.realtime.setAuth();
   if(current!==watch||getAccount().userId!==account)return;
   const channel=current.channel=client.channel('salah-together:'+account,{config:{private:true}});
   channel.on('broadcast',{event:'refresh'},()=>{
    if(current===watch)refreshTogether();
   }).subscribe(state=>{
    if(current!==watch)return;
    if(state==='CLOSED')return retryWatch(current);
    const wasOnline=current.online;
    current.online=state==='SUBSCRIBED';
    // Close the gap between the last read and subscription or reconnect.
    if(current.online&&!wasOnline){retryAt=0;retryDelay=4000;refreshTogether();}
    else if(!current.online&&contacts.length)due=Math.min(due,Date.now()+4000);
   });
  }catch{retryWatch(current);}
 }
 function checkUser(){
  const auth=getAccount(),id=personalDataAllowed()&&auth.signedIn&&auth.userId||'';
  if(user===id)return;
  stopWatching();cancelWake();rosterAt=lastSentMs=0;++epoch;syncFailures=0;summary=null;clearInvites();peers=[];tab='meeting';manage=false;user=id;device=id?crypto.randomUUID():'';
  scanner?.();scanner=null;room=null;contacts=[];offer=null;ms=0;lastBeat=0;due=0;changed=paused=false;ready=false;busy=false;
  depart=id?pending(id)||'':'';error=note=lastView='';
  if(!id){code='';dialog?.close();}
  if(chip)chip.hidden=true;
  if(id)void watchInvitations();
 }
 function measured(kind,seconds){
  if(!room||depart||getAccount().userId!==user)return;
  if(!room.host||room.control&&room.source!==kind){leave();return;}
  if(!room.control||!Number.isFinite(seconds)||seconds<=0)return;
  ms+=seconds*1000;
  summary=meetingSummary(summary,room,null,seconds);paintSummary();
  if(Date.now()>=due)tick();
 }
 function checkPlayback(){
  if(!room||depart)return;
  const kind=playing();
  if(kind&&(!room.host||room.control&&kind!==room.source)){leave();return;}
  if(room.control&&paused!==!kind){
   paused=!kind;changed=true;
   // Let the meter commit the final fraction of a second first.
   queueMicrotask(()=>{if(changed&&!busy&&room?.control)void send('pulse');});
  }
 }
 function leave(){
  if(!room||depart)return;
  clearInvites();depart=room.id;setPending(user,depart);due=0;
  if(!busy)void send('leave');
 }
 async function send(op,extra={}){
  checkUser();
  if(!user||busy)return;
  if(depart)op='leave';
  cancelWake();
  const token=epoch,selected=code,prior=room?.id,started=Date.now();
  // Intermediate checkpoints only need the room and cumulative totals.
  // Refresh contacts periodically and always on user actions or a join hint.
  const compact=fastRoom()&&started-rosterAt<5000&&['status','pulse'].includes(op)&&!changed;
  const payload={op,device,circle:!compact,room:depart||room?.id||code||offer?.id||null,...extra};
  if(op==='start'||op==='join')payload.nick=getAccount().nickname;
  if(op==='pulse'||op==='leave'){
   payload.ms=Math.floor(ms);payload.paused=paused;changed=false;
  }
  if(op==='join')payload.zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
  busy=true;error='';if(!['pulse','status'].includes(op))note='';
  paint();
  try{
   let data;
   try{data=await request(getClient,user,payload);}
   catch(failure){
    // A lost response can follow a committed write. Reconcile once, never replay the action.
    checkUser();
    if(epoch!==token||!['join','start','renew'].includes(op)||['session','missing','request'].includes(failure.message)||navigator.onLine===false)throw failure;
    const state=await request(getClient,user,{op:'status',device,circle:true});
    if(!state?.room||op==='renew'&&(!state.room.inviteCode||state.room.id!==prior))throw failure;
    data=state;
   }
   checkUser();if(epoch!==token)return;
   if(data.error){
    error=errors[data.error]||'Попробуйте ещё раз.';
    if(data.error==='expired'){code='';offer=null;ready=true;}
   }else if(data.preview){
    if(selected===code)offer=data.preview;
   }else{
    if(op==='leave'){
     if(pending(user)===depart)setPending(user,null);
     depart='';note='Совместное прослушивание завершено';
     if(!room?.host)setTimeout(()=>{if(epoch===token&&!room&&!busy&&!code)void send('status');},9000);
    }
    if(data.contacts&&(!compact||!data.room))contacts=data.contacts;
    room=data.room||null;
    if(!compact)rosterAt=started;
    if(room?.id!==prior||op==='pulse'||op==='status')syncFailures=0;
    if(room?.id!==prior)lastSentMs=0;
    else if(room?.control&&op==='pulse')lastSentMs=payload.ms;
    summary=meetingSummary(summary,room,data.total);
    if(!compact||room?.id!==prior)peers=room?(data.peers||[]):[];
    if(!contacts.length)manage=false;
    if(room?.id!==prior)clearInvites();
    for(const id of inviteErrors.keys())if(!canInvite(id))inviteErrors.delete(id);
    if(room?.id!==prior){ms=0;changed=paused=false;manage=false;tab='meeting';}
    if(op==='accept')note='Вы добавили друг друга в «Близкие».';
    if(op==='forget')note='Контакт удалён у обоих участников.';
    if(room?.control&&['pulse','start','status'].includes(op))lastBeat=Date.now();
    if(room||op==='decline'){code='';offer=null;}
    else if(!code)offer=data.invitation||null;
    if(prior&&!room&&op!=='leave')note='Встреча завершена';
    ready=true;credit(user,data);
    checkPlayback();
   }
   if(fastRoom()&&!data.error){
    const next=Math.max(started+1000,Date.now()+50);
    due=room.control&&op!=='pulse'&&due>started&&prior===room.id?Math.min(due,next):next;
   }else due=room?.control&&!['pulse','start'].includes(op)?Math.min(due,Date.now()+5000):Date.now()+(room?5000:contacts.length||offer||dialog?.open?(watch?.online?20000:4000):60000);
  }catch(e){
   if(epoch!==token)return;
   error=e.message==='session'?'Не удалось подтвердить вход. Проверьте аккаунт и повторите попытку.':
    e.message==='unavailable'?'Совместное прослушивание временно недоступно. Попробуйте чуть позже.':
    e.message==='missing'?'Совместное прослушивание пока недоступно.':'Не удалось связаться с SALAH. Повторите попытку.';
   if(room&&!depart&&['pulse','status'].includes(op)&&!['session','missing','request'].includes(e.message)){
    // Retry a fresh cumulative measurement, including audio heard during the outage.
    syncFailures=Math.min(syncFailures+1,3);
    error=room.control?'Сервер пока не подтвердил время. Повторяем отправку…':'Не удалось обновить время. Повторяем подключение…';
    due=Date.now()+[0,1500,3000,6000][syncFailures];
   }else due=Date.now()+(room||depart?6000:60000);
  }finally{
   if(epoch===token){
    if(op==='invite'){
     invitations.delete(extra.contact);
     if(error&&canInvite(extra.contact)){
      inviteErrors.set(extra.contact,error);
      error='';
     }
    }
    if(op==='renew'||!canRenew())renewPending=false;
    busy=false;paint();
    if(depart&&op!=='leave')void send('leave');
    else if(changed&&room?.control&&!error)void send('pulse');
    else if(code&&code!==offer?.id&&!error)void send('preview');
    else if(renewPending)void send('renew');
    else if(invitations.size)flushInvites();
    else if(refreshPending){refreshPending=false;refreshTogether();}
    if(!busy)scheduleWake();
   }
  }
 }
 function tick(){
  checkUser();
  if(retryAt&&!watch&&Date.now()>=retryAt)void watchInvitations();
  if(!user||busy||Date.now()<due||navigator.onLine===false)return;
  if(depart){void send('leave');return;}
  if(room?.control){
   if(Date.now()-lastBeat>120000){void send('status');return;}
   // Give a simultaneous media callback a chance to deliver its last sample.
   // During buffering only the existing slow keepalive is needed.
   if(fastRoom()&&!changed&&Date.now()-lastBeat<5000){
    if(Math.floor(ms)===lastSentMs)return;
    if(ms-lastSentMs<999&&Date.now()<due+100)return;
   }
   void send('pulse');return;
  }
  if(document.hidden)return;
  if(code&&offer?.id!==code){void send('preview');return;}
  if(!ready||room||contacts.length||offer||dialog?.open||!watch?.online||due===0)void send('status');
 }
 function open(kind,invite=''){
  checkUser();manage=false;tab=peers.some(p=>p.state==='incoming')?'circle':'meeting';source=kind||room?.source||'quran';note=error='';lastView='';
  if(invite){code=invite;offer=null;}
  if(!dialog){
   dialog=document.createElement('dialog');dialog.className='lt-dialog';
   dialog.setAttribute('aria-labelledby','lt-title');
   dialog.innerHTML='<header>'+people+'<h2 id="lt-title">Слушаем вместе</h2>'+action('close','×','lt-close')+'</header><section></section><div role="status" aria-live="polite"></div>';
   dialog.querySelector('.lt-close').setAttribute('aria-label','Закрыть');
   dialog.addEventListener('click',click);
   dialog.addEventListener('close',()=>{scanner?.();scanner=null;lastView='';paint();});
   document.body.append(dialog);
  }
  if(!dialog.open)dialog.showModal();
  paint();
  rosterAt=0;
  if(user&&!busy)void send(code?'preview':room?.control?'pulse':'status');
 }
 function close(){dialog?.close();}
 function canRenew(){return room?.control&&room.renewable&&!room.link&&!room.inviteCode&&!depart&&room.count<groupLimit;}
 function url(){return QURAN_SHARE_BASE+'#quran?invite='+(room.inviteCode||room.id);}
 function tabs(){
  const incoming=peers.filter(p=>p.state==='incoming').length;
  const item=(name,title)=>'<button type="button" data-lt="'+name+'" aria-pressed="'+(tab===name)+'">'+title+'</button>';
  return '<div class="lt-tabs" role="group" aria-label="Слушаем вместе">'+item('meeting',room.control?'QR-код':'Встреча')+
    item('circle','Близкие'+(incoming?'<span class="lt-badge" aria-label="Новых запросов: '+incoming+'">'+incoming+'</span>':''))+'</div>';
 }
 function person(p,control,status='',here=false,tone=''){
  const nick=String(p.nick||'Слушатель');
  const initials=nick.trim().split(/\s+/).slice(0,2).map(s=>Array.from(s)[0]).join('').toUpperCase();
  return '<div class="lt-row"><span aria-hidden="true" class="lt-initials">'+esc(initials)+'</span><div class="lt-person"><bdi>'+esc(nick)+'</bdi>'+
    (status?'<small class="'+(here?'lt-here':tone)+'"'+(tone?' role="status"':'')+'>'+status+'</small>':'')+'</div>'+control+'</div>';
 }
 function list(){
  const incoming=peers.filter(p=>p.state==='incoming'),others=peers.filter(p=>p.state!=='incoming');
  const title=text=>'<h3>'+text+'</h3>';
  let html='';
  if(incoming.length)html+=title('Запросы в близкие')+incoming.map(p=>'<div class="lt-request">'+person(p,'','Добавить друг друга в «Близкие»?')+
   '<div>'+action('dismiss','Отклонить','lt-small lt-dim',p.id)+action('accept','Принять','lt-small lt-main',p.id)+'</div></div>').join('');
  if(contacts.length)html+='<div class="lt-list-head">'+title('Мои близкие')+action('manage',manage?'Готово':'Изменить','lt-small lt-dim')+'</div>'+
    contacts.map(c=>{
     const failure=inviteErrors.get(c.id);
     const status=c.here?(room?.active?'Слушает вместе':'В группе · Пауза'):c.invited?'Приглашение отправлено':failure||'';
     const control=manage?action('forget','Убрать','lt-small lt-danger',c.id):
      c.invited&&!c.here?'<span class="lt-check" aria-hidden="true">✓</span>':
      canInvite(c.id)?action('invite','Позвать','lt-small',c.id):'';
     return person(c,control,status,c.here,c.invited?'lt-sent':failure?'lt-failed':'');
    }).join('');
  if(others.length)html+=title('Участники встречи')+others.map(p=>person(p,p.state==='sent'?'':action('ask','Добавить','lt-small',p.id),
    p.state==='sent'?'Запрос отправлен':'')).join('');
  if(!html&&room)html='<div class="lt-empty">'+people+'<strong>Здесь появятся близкие</strong><p>Когда вы слушаете вместе, нажмите «Добавить» рядом с именем. После подтверждения вы сможете приглашать друг друга без QR-кода.</p></div>';
  return html;
 }
 function contents(){
  if(!personalDataAllowed())return '<p>Функция недоступна в этом режиме.</p>';
  if(!user)return '<p>Войдите в свой аккаунт, чтобы время сохранилось у каждого.</p><a class="lt-main" href="#account" data-lt="close">Войти в SALAH</a>';
  if(depart)return '<p>Завершаем совместное прослушивание…</p>'+action('retry','Повторить');
  if((code&&!offer)||(!ready&&!offer))return error?action('retry','Повторить'):'<p>Проверяем подключение…</p>';
  if(room){
   const header='<div class="lt-banner"><span>'+label(room.source)+'</span><strong>'+(room.active?'Слушаем':'Пауза')+'</strong></div>'+participants(room.count);
   const details=room.control?room.count>=groupLimit?'<p>Все места заняты. Когда кто-то выйдет, вы сможете снова пригласить слушателя.</p>':
     room.link||room.inviteCode?'<div class="lt-qr" role="img" aria-label="QR-код для подключения"></div><p>QR-код действует до 10 минут.</p>'+action('share','Поделиться ссылкой','lt-main'):
      canRenew()?'<p>Срок кода истёк. Пригласите ещё кого-нибудь, не прерывая встречу.</p>'+action('renew','Новый QR-код','lt-main'):
      '<p>Срок QR-кода истёк. Пригласите слушателей во вкладке «Близкие».</p>':
     '<p>'+(room.host?'Вы управляете звуком с другого устройства.':'Звук на устройстве <bdi>'+esc(room.nick)+'</bdi>. Время сохраняется в «Мой топ» и учитывается в общем зачёте, если вы участвуете в «Топ SALAH».')+'</p>';
   return header+'<small class="lt-summary" data-lt-summary hidden></small>'+tabs()+(tab==='circle'?list():details)+action('leave','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+
    (room.host?'<circle cx="12" cy="12" r="9"/><rect x="8" y="8" width="8" height="8" rx="1.5" stroke="none" fill="currentColor"/>':'<path d="M10 4H5v16h5m5-13 5 5-5 5m5-5H9"/>')+'</svg>'+
    (room.host?'Завершить для всех':'Выйти из группы'),'lt-danger lt-finish');
  }
  if(offer)return '<div class="lt-banner"><span>'+label(offer.source)+'</span><strong>Приглашение</strong></div><p><bdi>'+esc(offer.nick)+'</bdi> приглашает вас слушать вместе.</p><p>Участники увидят ваш ник и инициалы. Звук останется на одном телефоне. Время начнёт считаться после подключения. Если вы участвуете в «Топ SALAH», оно войдёт в общий зачёт.</p>'+
    (offer.save?saveBox:'')+action('join','Присоединиться','lt-main',offer.id)+action('decline','Отклонить','lt-dim',offer.id);
  return '<div class="lt-banner"><span>'+label(source)+'</span></div><p>Пригласите слушателей по QR-коду или ссылке. Участники увидят ваш ник и инициалы. Звук останется на вашем телефоне, а время сохранится у каждого.</p><p>Группа закроется через 10 минут паузы или через 6 часов с начала встречи.</p>'+
   saveBox+action('start','Пригласить слушателей','lt-main')+action('scan','Сканировать QR-код')+list();
 }
 function paint(){
  const home=(room||offer)&&user&&document.querySelector('.app-home-top');
  if(home){
   if(!chip){
    chip=document.createElement('button');chip.type='button';chip.className='lt-chip';
    chip.innerHTML=groupIcon+'<span aria-hidden="true"></span>';
    chip.onclick=()=>open();
   }
   if(chip.parentNode!==home)home.append(chip);
   chip.hidden=!!dialog?.open;
   const title=depart?'Выход…':room?(error?'Нет связи':(room.active?'Слушаем вместе':'Пауза')+' · '+room.count):'Приглашение слушать вместе';
   const hasRequest=peers.some(p=>p.state==='incoming');
   chip.classList.toggle('lt-new',hasRequest);
   chip.title=title+(hasRequest?' · Запрос в близкие':'');
   chip.setAttribute('aria-label',chip.title);
   chip.querySelector('span').textContent=depart?'…':room?String(room.count):'+';
  }else if(chip){chip.remove();chip=null;}
  if(!dialog?.open)return;
  const section=dialog.querySelector('section'),html=contents();
  if(html!==lastView){
   const focused=section.contains(document.activeElement)?document.activeElement.dataset.lt:'';
   scanner?.();scanner=null;lastView=html;section.innerHTML=html;
   if(focused==='meeting'||focused==='circle')section.querySelector('[data-lt="'+focused+'"]')?.focus({preventScroll:true});
   const box=section.querySelector('.lt-qr');
   if(box){
    const link=url();
    import('./vendor/qrcode-generator.js').then(({default:qrCode})=>{
     if(!box.isConnected)return;
     const qr=qrCode(0,'M');qr.addData(link);qr.make();
     box.innerHTML=qr.createSvgTag({cellSize:4,margin:16,scalable:true});
    }).catch(()=>{box.hidden=true;});
   }
  }
  paintSummary();
  for(const btn of section.querySelectorAll('[data-lt]')){
   if(btn.dataset.lt==='renew'){
    btn.disabled=renewPending;
    btn.setAttribute('aria-busy',String(renewPending));
   }else if(btn.dataset.lt==='invite'){
    const waiting=invitations.has(btn.dataset.id);
    btn.disabled=waiting;
    if(btn.getAttribute('aria-busy')!==String(waiting)){
     btn.setAttribute('aria-busy',String(waiting));
     btn.textContent=waiting?'Отправка…':'Позвать';
    }
   }else btn.disabled=busy&&!['leave','share','close','meeting','circle','manage'].includes(btn.dataset.lt);
  }
  const msg=dialog.querySelector(':scope > [role=status]');msg.textContent=error||note;
  msg.classList.toggle('lt-error',!!error);
 }
 async function click(e){
  const btn=e.target.closest('[data-lt]');if(!btn)return;
  const {lt:op,id}=btn.dataset;
  if(op==='close'){close();return;}
  if(op==='scan'&&scanner)return;
  const token=epoch;checkUser();if(!user||token!==epoch)return;
  const save=!!dialog.querySelector('[data-save]')?.checked;
  error=note='';
  if(op==='circle'||op==='meeting'){tab=op;manage=false;}
  else if(op==='manage')manage=!manage;
  else if(['ask','accept','dismiss'].includes(op)&&room&&peers.some(p=>p.id===id))await send(op,{member:id});
  else if(op==='renew'&&canRenew()&&!renewPending){
   renewPending=true;
   if(!busy)await send('renew');
  }else if(op==='share'&&room?.control&&(room.link||room.inviteCode)){
   const link=url();
   try{
    if(navigator.share)await navigator.share({title:'Слушаем вместе · SALAH',url:link});
    else{await navigator.clipboard.writeText(link);note='Ссылка скопирована';}
   }catch(e){if(e.name!=='AbortError')error='Покажите QR-код для подключения.';}
  }else if(op==='scan'){
   try{
    const {mountQrScanner}=await import('./qr-scanner.js');
    if(!dialog.open||token!==epoch||room||offer)return;
    const section=dialog.querySelector('section');
    scanner?.();
    scanner=mountQrScanner(section,{entryButton:btn,entryLabel:'Сканировать QR-код',title:'Слушаем вместе',
     hint:'Наведите камеру на QR-код приглашения',invalidHint:'Нужен QR-код совместного прослушивания',
     parse:value=>togetherCode(parseListeningQr(value)?.hash)||null,
     onScan:id=>{scanner?.();scanner=null;open(source,id);}});
    await scanner.open();
   }catch{error='Не удалось открыть камеру. Используйте ссылку.';}
  }else if(op==='start'){
   if(playing()!==source)error='Сначала включите чтение в разделе «'+label(source)+'».';
   else await send(op,{source,save});
  }else if(op==='join'&&offer?.id===id){
   if(playing())error='Сначала поставьте свой плеер на паузу.';
   else await send(op,{room:id,save});
  }else if(op==='decline'){code='';offer=null;await send(op,{room:id});close();}
  else if(op==='leave'){leave();}
  else if(op==='retry')await send(code?'preview':room?.control?'pulse':'status');
  else if(op==='invite'){
   if(!canInvite(id)||invitations.has(id))return;
   inviteErrors.delete(id);invitations.add(id);flushInvites();
  }else if(op==='forget'){
   if(window.confirm('Убрать из списка близких у обоих участников?'))await send(op,{contact:id});
  }
  paint();
 }
 function fromLink(){
  const id=togetherCode(location.hash);if(!id)return;
  history.replaceState(history.state,'','#quran');open('quran',id);
 }
 document.addEventListener('click',e=>{
  const btn=e.target.closest?.('[data-together]');if(btn)open(btn.dataset.together);
 });
 window.addEventListener('salah:together-home',paint);
 window.addEventListener('hashchange',()=>{
  fromLink();
  if(!busy&&fastRoom()&&!room.control){due=Math.min(due,Date.now()+1000);scheduleWake();}
 });
 window.addEventListener('salah:counter-status',()=>{checkUser();tick();});
 window.addEventListener('storage',e=>{if(user&&e.key===localKey(user)&&e.newValue===room?.id)leave();});
 function resume(){
  checkUser();void watchInvitations();rosterAt=0;due=0;tick();
 }
 window.addEventListener('online',resume);
 window.addEventListener('offline',()=>{cancelWake();stopWatching();});
 window.addEventListener('pagehide',stopWatching);
 window.addEventListener('pageshow',e=>{if(e.persisted)resume();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopWatching();else resume();});
 playback.subscribe(checkPlayback);ruqyah?.subscribe(checkPlayback);subscribeRadioListening(checkPlayback);
 setInterval(tick,2000);
 queueMicrotask(()=>{fromLink();tick();});
 return {measured};
}
