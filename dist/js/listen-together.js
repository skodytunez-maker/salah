import {personalDataAllowed} from './audience.js';
import {esc} from './ui.js';
import {OWNER_PROJECT_URL,OWNER_PUBLIC_KEY} from './owner-auth.js';
import {radioListeningState,subscribeRadioListening} from './radio-listening.js';
import {QURAN_SHARE_BASE,togetherCode,parseListeningQr} from './quran-listen-share-core.js';

const label=source=>source==='radio'?'Радио SALAH':'Коран';
const errors={expired:'Приглашение истекло. Попросите новый QR-код.',wait:'Приглашение уже отправлено.',unknown:'Обновите список близких.',inactive:'Встреча уже завершена.',full:'Вместе могут слушать до 10 человек.'};
const people='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 6 0 0 1 14 0v1M16 5a3.5 3.5 0 0 1 0 7m2 2c3 1 4 3 4 6"/></svg>';
const groupIcon='<svg viewBox="0 0 28 24" fill="currentColor" aria-hidden="true"><circle cx="10" cy="7" r="4.25"/><circle cx="20" cy="8" r="3.55" opacity=".8"/><path d="M1.5 19.3c0-4.1 3.9-6.7 8.5-6.7s8.5 2.6 8.5 6.7c0 1.4-.8 2-2.2 2H3.7c-1.4 0-2.2-.6-2.2-2Z"/><path opacity=".8" d="M17.3 13.5c1-.4 1.9-.5 2.8-.5 3.7 0 6.5 2.5 6.5 5.7 0 1.2-.6 1.8-1.9 1.8h-4.4c.4-2.6-.7-5-3-7Z"/></svg>';
const action=(op,title,style='',id='')=>'<button type="button" class="'+style+'" data-lt="'+op+'" data-id="'+esc(id)+'">'+title+'</button>';
const saveBox='<label class="lt-save"><input type="checkbox" data-save> Добавить друг друга в «Близкие»</label>';
const groupLimit=10;
function participants(count){
 return '<div class="lt-participants"><span>Участники</span><strong>'+groupIcon+count+'</strong></div>';
}
const localKey=user=>'salah:together-leave:'+user;
function pending(user){try{return localStorage.getItem(localKey(user));}catch{return null;}}
function setPending(user,id){try{if(id)localStorage.setItem(localKey(user),id);else localStorage.removeItem(localKey(user));}catch{}}

// Bind both request and response to the account that initiated the action.
async function transport(getClient,user,payload){
 // Retrying reads is safe. A timed-out invitation or join may have succeeded already.
 const retryable=payload.op==='status'||payload.op==='preview';
 for(let attempt=0;;attempt++){
  const {data,error}=await getClient().auth.getSession();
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
 let user='',device='',source='quran',room=null,contacts=[],offer=null,code='',dialog,chip,scanner,
     lastView='',error='',note='',busy=false,ready=false,epoch=0,ms=0,due=0,depart='',lastBeat=0,changed=false,paused=false;
 const playing=()=>radioListeningState()?.status==='playing'?'radio':ruqyah?.state?.status==='playing'?'ruqyah':playback.state.status==='playing'?'quran':'';
 function checkUser(){
  const auth=getAccount(),id=personalDataAllowed()&&auth.signedIn&&auth.userId||'';
  if(user===id)return;
  ++epoch;user=id;device=id?crypto.randomUUID():'';
  scanner?.();scanner=null;room=null;contacts=[];offer=null;ms=0;lastBeat=0;due=0;changed=paused=false;ready=false;busy=false;
  depart=id?pending(id)||'':'';error=note=lastView='';
  if(!id){code='';dialog?.close();}
  if(chip)chip.hidden=true;
 }
 function measured(kind,seconds){
  if(!room||depart||getAccount().userId!==user)return;
  if(!room.host||room.control&&room.source!==kind){leave();return;}
  if(!room.control||!Number.isFinite(seconds)||seconds<=0)return;
  ms+=seconds*1000;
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
  depart=room.id;setPending(user,depart);due=0;
  if(!busy)void send('leave');
 }
 async function send(op,extra={}){
  checkUser();
  if(!user||busy)return;
  if(depart)op='leave';
  const token=epoch,selected=code,prior=room?.id;
  const payload={op,device,room:depart||room?.id||code||offer?.id||null,...extra};
  if(op==='start'||op==='join')payload.nick=getAccount().nickname;
  if(op==='pulse'||op==='leave'){
   payload.ms=Math.floor(ms);payload.paused=paused;changed=false;
  }
  if(op==='join')payload.zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
  busy=true;error='';if(!['pulse','status'].includes(op))note='';
  paint();
  try{
   const data=await request(getClient,user,payload);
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
    if(data.contacts)contacts=data.contacts;
    room=data.room||null;
    if(room?.id!==prior){ms=0;changed=paused=false;}
    if(room?.control)lastBeat=Date.now();
    if(room||op==='decline'){code='';offer=null;}
    else if(!code)offer=data.invitation||null;
    if(op==='invite')note='Приглашение отправлено в SALAH';
    if(prior&&!room&&op!=='leave')note='Встреча завершена';
    ready=true;credit(user,data);
    checkPlayback();
   }
   due=Date.now()+(room?5000:contacts.length||offer?20000:60000);
  }catch(e){
   if(epoch!==token)return;
   error=e.message==='session'?'Не удалось подтвердить вход. Проверьте аккаунт и повторите попытку.':
    e.message==='unavailable'?'Совместное прослушивание временно недоступно. Попробуйте чуть позже.':
    e.message==='missing'?'Совместное прослушивание пока недоступно.':'Не удалось связаться с SALAH. Повторите попытку.';
   due=Date.now()+(room||depart?6000:60000);
  }finally{
   if(epoch===token){
    busy=false;paint();
    if(depart&&op!=='leave')void send('leave');
    else if(changed&&room?.control&&!error)void send('pulse');
    else if(code&&code!==offer?.id&&!error)void send('preview');
   }
  }
 }
 function tick(){
  checkUser();
  if(!user||busy||Date.now()<due)return;
  if(depart){void send('leave');return;}
  if(room?.control){
   if(Date.now()-lastBeat>120000){void send('status');return;}
   void send('pulse');return;
  }
  if(document.hidden)return;
  if(code&&offer?.id!==code){void send('preview');return;}
  if(!ready||room||contacts.length||offer||dialog?.open)void send('status');
 }
 function open(kind,invite=''){
  checkUser();source=kind||room?.source||'quran';note=error='';lastView='';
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
  if(user&&!busy)void send(code?'preview':room?.control?'pulse':'status');
 }
 function close(){dialog?.close();}
 function url(){return QURAN_SHARE_BASE+'#quran?invite='+room.id;}
 function list(){
  if(!contacts.length)return '';
  return '<h3>Близкие</h3>'+contacts.map(c=>'<div class="lt-row"><bdi>'+esc(c.nick)+'</bdi>'+
    (room?.control?action('invite','Позвать','lt-small',c.id):'')+
    action('forget','Убрать','lt-small lt-dim',c.id)+'</div>').join('');
 }
 function contents(){
  if(!personalDataAllowed())return '<p>Функция недоступна в этом режиме.</p>';
  if(!user)return '<p>Войдите в свой аккаунт, чтобы время сохранилось у каждого.</p><a class="lt-main" href="#account" data-lt="close">Войти в SALAH</a>';
  if(depart)return '<p>Завершаем совместное прослушивание…</p>'+action('retry','Повторить');
  if((code&&!offer)||(!ready&&!offer))return error?action('retry','Повторить'):'<p>Проверяем подключение…</p>';
  if(room){
   const header='<div class="lt-banner"><span>'+label(room.source)+'</span><strong>'+(room.active?'Слушаем':'Пауза')+'</strong></div>'+participants(room.count);
   if(!room.control)return header+'<p>'+(room.host?'Вы управляете звуком с другого устройства.':'Звук на устройстве <bdi>'+esc(room.nick)+'</bdi>. Время сохраняется в «Мой топ» и учитывается в общем зачёте, если вы участвуете в «Топ SALAH».')+'</p>'+
    action('leave',room.host?'Завершить для всех':'Выйти из группы','lt-danger');
   if(room.count>=groupLimit)return header+'<p>Все места заняты. Когда кто-то выйдет, вы сможете снова пригласить слушателя.</p>'+action('leave','Завершить для всех','lt-danger');
   return header+(room.link?'<div class="lt-qr" role="img" aria-label="QR-код для подключения"></div><p>Покажите один QR-код всем участникам. Он действует 10 минут с начала встречи.</p>'+action('share','Поделиться ссылкой','lt-main'):
    '<p>Срок QR-кода истёк. Можно пригласить близких из списка.</p>')+
    list()+action('leave','Завершить для всех','lt-danger');
  }
  if(offer)return '<div class="lt-banner"><span>'+label(offer.source)+'</span><strong>Приглашение</strong></div><p><bdi>'+esc(offer.nick)+'</bdi> приглашает вас слушать вместе.</p><p>Звук останется на одном телефоне. Время начнёт считаться после подключения. Если вы участвуете в «Топ SALAH», оно войдёт в общий зачёт.</p>'+
    (offer.save?saveBox:'')+action('join','Присоединиться','lt-main',offer.id)+action('decline','Отклонить','lt-dim',offer.id);
  return '<div class="lt-banner"><span>'+label(source)+'</span></div><p>Пригласите слушателей по QR-коду или ссылке. Звук останется на вашем телефоне, а время сохранится у каждого.</p><p>Группа закроется через 10 минут паузы или через 6 часов с начала встречи.</p>'+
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
   chip.setAttribute('aria-label',title);chip.title=title;
   chip.querySelector('span').textContent=depart?'…':room?String(room.count):'+';
  }else if(chip){chip.remove();chip=null;}
  if(!dialog?.open)return;
  const section=dialog.querySelector('section'),html=contents();
  if(html!==lastView){
   scanner?.();scanner=null;lastView=html;section.innerHTML=html;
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
  for(const btn of section.querySelectorAll('[data-lt]'))btn.disabled=busy&&!['leave','share','close'].includes(btn.dataset.lt);
  const msg=dialog.querySelector('[role=status]');msg.textContent=error||note;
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
  if(op==='share'&&room?.control&&room.link){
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
  else if(op==='retry')await send(code?'preview':'status');
  else if(op==='invite'||op==='forget'){
   if(op==='invite'||window.confirm('Убрать из списка близких у обоих участников?'))await send(op,{contact:id});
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
 window.addEventListener('hashchange',fromLink);
 window.addEventListener('salah:counter-status',()=>{checkUser();tick();});
 window.addEventListener('storage',e=>{if(user&&e.key===localKey(user)&&e.newValue===room?.id)leave();});
 window.addEventListener('online',()=>{due=0;tick();});
 document.addEventListener('visibilitychange',()=>{due=0;tick();});
 playback.subscribe(checkPlayback);ruqyah?.subscribe(checkPlayback);subscribeRadioListening(checkPlayback);
 setInterval(tick,2000);
 queueMicrotask(()=>{fromLink();tick();});
 return {measured};
}
