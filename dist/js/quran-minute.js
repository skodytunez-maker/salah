import {audioUrl,loadSurah} from './quran-data.js';
import {registerPlayback,claimPlayback} from './media-playback-focus.js';
import {setForegroundAudio,subscribeAudioOwners,foregroundAudioBusyExcept} from './audio-focus.js';
import {dateKey} from './prayers.js';

import {minuteReadings} from './radio-rotation.js';
const radioRoot='./assets/radio-host/';
export function minuteFor(day){
 const d=Date.parse(day+'T00:00:00Z')/86400000;
 return minuteReadings[((d%minuteReadings.length)+minuteReadings.length)%minuteReadings.length].slice(0,2);
}
export function mountMinute(parent,index,station){
 const doc=parent.ownerDocument,win=doc.defaultView;
 const box=doc.createElement('details');
 box.className='salah-feature minute';
 box.innerHTML='<summary>Минута с Кораном</summary><div><small></small><p lang="ar" dir="rtl"></p><p lang="ru"></p><small>Перевод смыслов · Эльмир Кулиев</small><div class="salah-actions"><button type="button">▶ Слушать с переводом</button><button type="button">Поделиться</button></div><small role="status"></small></div>';
 parent.append(box);
 const [play,share]=box.querySelectorAll('button'),[arabic,meaning]=box.querySelectorAll('p'),status=box.querySelector('[role=status]');
 let epoch=0,job;
 function stop(message=''){
  const old=job;job=null;
  if(old){old.off();old.unsubscribe?.();old.audio.onended=old.audio.onerror=null;old.audio.pause();old.audio.removeAttribute('src');setForegroundAudio(old,false);}
  play.textContent='▶ Слушать с переводом';status.textContent=message;
 }
 box.ontoggle=async()=>{
  const token=++epoch;
  stop();
  if(!box.open)return;
  const {episode,minuteAt}=station?.programme?.()??{};
  const [n,i]=minuteReadings[episode]??minuteFor(dateKey());
  play.disabled=share.disabled=true;
  arabic.textContent=meaning.textContent='';
  const meta=index.surahs[n-1];
  const time=Number.isFinite(minuteAt)?new Intl.DateTimeFormat('ru',{hour:'2-digit',minute:'2-digit',day:'numeric',month:'short'}).format(minuteAt):'';
  box.querySelector('small').textContent=meta.name+' · '+n+':'+i+(time?' · В эфире '+time:'');
  try{
   const surah=await loadSurah(n);
   if(token!==epoch||!box.open)return;
   const verse=surah.verses[i-1];
   arabic.textContent=verse.arabic;meaning.textContent=verse.translation;
   share.onclick=async()=>{const {showAyahCard}=await import('./quran-ayah-card.js');if(epoch===token)showAyahCard(surah,verse,meta);};
   play.disabled=share.disabled=false;
   play.onclick=()=>{
    if(token!==epoch||!box.open)return;
    if(job)return stop();
    if(station?.listening())return stop('Чтобы послушать аят отдельно, приостановите эфир.');
    const current={audio:new win.Audio()};
    const {audio}=current;
    const owner=()=>job===current;
    job=current;
    current.off=registerPlayback(current,()=>{if(owner())stop();});
    claimPlayback(current);
    if(!owner())return;
    if(foregroundAudioBusyExcept(current))return stop('Уже играет другая запись.');
    setForegroundAudio(current,true);
    current.unsubscribe=subscribeAudioOwners(()=>{if(owner()&&foregroundAudioBusyExcept(current))stop();});
    const voice=station?.voice?.()??'clear';
    const stages=[
     ...(voice==='off'?[]:[['В эфире · Минута с Кораном',radioRoot+(voice==='warm'?'warm':'clear')+'-minute.mp3']]),
     ['Чтение · Мишари аль-Афаси',audioUrl(verse.number,'ar.alafasy',n)],
     ['Перевод смыслов · Эльмир Кулиев',radioRoot+'verse-'+n+'-'+i+'.mp3']
    ];
    let phase=-1;
    function next(){
     if(!owner())return;
     const at=++phase;
     if(at===stages.length)return stop();
     const [label,src]=stages[at];
     status.textContent=label;
     const valid=()=>owner()&&phase===at;
     const fail=()=>{
      if(!valid())return;
      // Do not lose the reading if just the station announcement is unavailable.
      if(stages.length===3&&at===0)return next();
      stop('Не удалось воспроизвести запись. Попробуйте ещё раз.');
     };
     audio.onerror=fail;
     audio.onended=event=>{if(valid()&&!(event?.type==='ended'&&audio.ended===false))next();};
     try{audio.src=src;Promise.resolve(audio.play()).catch(fail);}catch{fail();}
    }
    play.textContent='■ Остановить';next();
   };
  }catch{if(token===epoch)status.textContent='Не удалось загрузить аят. Откройте карточку ещё раз.';}
 };
 return ()=>{epoch++;box.ontoggle=null;stop();box.remove();};
}
