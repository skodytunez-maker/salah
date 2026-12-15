import {OWNER_PROJECT_URL,OWNER_PUBLIC_KEY} from './owner-auth.js';
import {teamPreviewVerified,teamPreviewAccessToken,onTeamPreviewChange} from './team-preview-access.js';
import {mountRadioHost} from './radio-host.js';

async function send(payload,signal){
 const headers={'Content-Type':'application/json',apikey:OWNER_PUBLIC_KEY};
 if(['start','stop'].includes(payload.action))headers.Authorization='Bearer '+await teamPreviewAccessToken();
 const r=await fetch(OWNER_PROJECT_URL+'/functions/v1/radio-quiz',{method:'POST',headers,body:JSON.stringify(payload),
  signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
 if(!r.ok)throw Object.assign(Error('quiz'),{status:r.status});
 return r.json();
}
let temporaryId;
function device(win){
 const key='salah-radio-quiz-device';
 try{
  const saved=win.localStorage.getItem(key);
  if(saved&&/^[a-f0-9-]{36}$/.test(saved))return saved;
  const id=temporaryId||crypto.randomUUID();win.localStorage.setItem(key,id);return id;
 }catch{return temporaryId??=crypto.randomUUID();}
}
export function mountLiveQuiz(root,{request=send,staff=teamPreviewVerified,watch=onTeamPreviewChange,player,now=Date.now}={}){
 const doc=root.ownerDocument,win=doc.defaultView;
 player??=device(win);
 root.innerHTML=`<section class="radio-preview rq-live">
 <a href="#home" class="radio-back">← Главная</a>
 <div class="rq-brand">Радио SALAH <span>Викторина</span></div>
 <div class="radio-pages">
 <article class="rq-card">
 <div class="rq-bar"><b data-label>Подключаемся…</b><time dir="ltr"></time></div>
 <progress max="22" value="0" hidden></progress>
 <h2 aria-live="polite"></h2>
 <div data-options></div><p data-note role="status"></p>
 <div class="rq-bar"><span data-people></span><b data-score></b></div>
 </article>
 <div data-staff hidden><button type="button" class="button" data-control></button></div>
 <div class="rq-error" role="status"></div>
 <button type="button" class="button secondary" data-retry hidden>Повторить</button>
 </div></section>`;
 const box=root.firstElementChild,get=s=>box.querySelector(s);
 const control=get('[data-control]'),bar=get('progress'),options=get('[data-options]'),note=get('[data-note]');
 let current,until=0,poll,job,dead=false,submitting=false,failures=0,stamp='',denied=false;
 const live=()=>!dead&&box.isConnected&&!doc.hidden;
 const voice=mountRadioHost(box,{allowed:live,readState:()=>({tab:'quiz',quiz:{round:current?.round??5,phase:current?.phase==='reveal'?'review':current?.phase}})});
 function controls(){
  get('[data-staff]').hidden=denied||!staff()||!current;
  control.textContent=['idle','finished'].includes(current?.phase)?'Запустить для всех':'Завершить викторину';
  control.disabled=submitting||!!failures;
 }
 function tick(){
  if(!live()||!current)return;
  const left=Math.max(0,until-now()),active=['waiting','question','reveal'].includes(current.phase);
  get('time').textContent=active?Math.ceil(left/1000)+' с':'';
  bar.hidden=!active;bar.max=current.phase==='question'?22:8;bar.value=left/1000;
  for(const b of options.children)b.disabled=!!failures||submitting||!left||current.phase!=='question'||current.choice!=null;
 }
 function draw(s){
  const key=[s.game,s.phase,s.round].join('/');
  if(stamp!==key){voice.stop();stamp=key;options.replaceChildren();}
  const play=s.phase==='question',reveal=s.phase==='reveal',done=s.phase==='finished';
  const heading=play||reveal?'Вопрос '+(s.round+1)+' из 5':done?'Итоги':s.phase==='waiting'?'Скоро начнём':'Вне эфира';
  get('[data-label]').textContent=heading;
  const text=play||reveal?s.text:done?'Ваш результат — '+s.score+' из 5':s.phase==='waiting'?'Приготовьтесь к первому вопросу':'Ждём ведущего';
  if(get('h2').textContent!==text)get('h2').textContent=text;
  if(play||reveal){
   if(!options.children.length)s.options.forEach((value,i)=>{
    const b=doc.createElement('button');b.type='button';b.dataset.choice=i;
    const label=doc.createElement('span'),count=doc.createElement('small');label.textContent=value;
    b.append(label,count);options.append(b);
   });
   for(const [i,b] of Array.from(options.children).entries()){
    b.setAttribute('aria-pressed',String(s.choice===i));
    b.classList.toggle('rq-correct',reveal&&s.correct===i);
    b.lastChild.textContent=reveal?(s.correct===i?'✓ ':'')+(s.counts?.[i]||0):s.choice===i?'✓':'';
   }
  }
  note.textContent=reveal?(s.choice===s.correct?'Верно! ':'')+'Правильный ответ — '+s.options[s.correct]:
   play?(s.choice==null?'Выберите один вариант. Ответ изменить нельзя.':'Ответ принят. Ждём окончания отсчёта.'):
   done?'Спасибо за участие!':s.phase==='waiting'?'Пять вопросов о Коране. На каждый ответ — 22 секунды.':
   'Когда ведущий запустит викторину, здесь появятся вопросы.';
  get('[data-people]').textContent=s.phase==='idle'?'':'Участников · '+s.participants;
  get('[data-score]').textContent=play||reveal?'Верно · '+s.score:'';
  controls();tick();
 }
 async function sync(action='state',choice){
  if(!live()||submitting)return;
  if(action==='answer'&&(!current||current.choice!=null||current.phase!=='question'||until<=now()))return;
  if((action==='start'||action==='stop')&&(!staff()||denied||!current))return;
  win.clearTimeout(poll);job?.abort();
  const controller=job=new AbortController(),timeout=win.setTimeout(()=>controller.abort(),9000);
  submitting=action!=='state';controls();tick();
  const before=now();
  try{
   const state=await request({action,player,game:current?.game??null,...(action==='answer'?{round:current.round,choice}:{})},controller.signal);
   if(!live()||job!==controller)return;
   failures=0;get('.rq-error').textContent='';get('[data-retry]').hidden=true;
   until=now()+(state.remaining??0)-Math.min(1000,(now()-before)/2);
   current=state;draw(state);
  }catch(e){
   if(job!==controller||!live())return;
   if(e.status===403&&['start','stop'].includes(action))denied=true;
   failures++;
   get('.rq-error').textContent=denied?'Нужно подтвердить доступ команды.':e.status===409?'Эфир уже изменился. Обновляем…':'Нет связи с викториной. Восстанавливаем…';
   get('[data-retry]').hidden=false;
  }finally{
   win.clearTimeout(timeout);
   if(job===controller){
    job=null;submitting=false;controls();tick();
    if(live()){
     const delay=failures?Math.min(15000,1000*2**failures):current?.phase==='idle'||current?.phase==='finished'?5000:
      Math.max(300,Math.min(3200,until-now()+100));
     poll=win.setTimeout(()=>sync(),delay);
    }
   }
  }
 }
 const click=e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled)return;
  if(b===control)void sync(['idle','finished'].includes(current?.phase)?'start':'stop');
  if(b.hasAttribute('data-choice'))void sync('answer',Number(b.dataset.choice));
  if(b.hasAttribute('data-retry'))void sync();
 };
 const visibility=()=>{win.clearTimeout(poll);job?.abort();job=null;submitting=false;if(live())void sync();};
 const off=watch(()=>{denied=false;controls();});
 box.addEventListener('click',click);doc.addEventListener('visibilitychange',visibility);
 const timer=win.setInterval(tick,250);void sync();
 return ()=>{dead=true;visibility();off();voice.dispose();win.clearInterval(timer);box.removeEventListener('click',click);doc.removeEventListener('visibilitychange',visibility);box.remove();};
}
