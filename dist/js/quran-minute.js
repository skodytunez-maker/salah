import {audioUrl,loadSurah} from './quran-data.js';
import {registerPlayback,claimPlayback} from './media-playback-focus.js';
import {setForegroundAudio,subscribeAudioOwners,foregroundAudioBusyExcept} from './audio-focus.js';
import {dateKey} from './prayers.js';

const readings=[[94,5],[2,152],[93,11],[55,60],[20,8],[3,139],[2,153],[16,128],[29,69],[17,53],[51,55],[14,7],[59,24],[13,28]];
export function minuteFor(day){
 const d=Date.parse(day+'T00:00:00Z')/86400000;
 return readings[((d%readings.length)+readings.length)%readings.length];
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
  if(old){old.off();old.unsubscribe?.();old.audio.pause();old.audio.removeAttribute('src');setForegroundAudio(old,false);}
  play.textContent='▶ Слушать с переводом';status.textContent=message;
 }
 box.ontoggle=async()=>{
  const token=++epoch;
  stop();
  if(!box.open)return;
  const [n,i]=minuteFor(dateKey());
  play.disabled=share.disabled=true;
  arabic.textContent=meaning.textContent='';
  const meta=index.surahs[n-1];
  box.querySelector('small').textContent=meta.name+' · '+n+':'+i;
  try{
   const surah=await loadSurah(n);
   if(token!==epoch||!box.open)return;
   const verse=surah.verses[i-1];
   arabic.textContent=verse.arabic;meaning.textContent=verse.translation;
   share.onclick=async()=>{const {showAyahCard}=await import('./quran-ayah-card.js');if(epoch===token)showAyahCard(surah,verse,meta);};
   play.disabled=share.disabled=false;
   play.onclick=()=>{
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
    const fail=()=>{if(owner())stop('Не удалось воспроизвести запись. Попробуйте ещё раз.');};
    const run=src=>{audio.src=src;audio.play().catch(fail);};
    play.textContent='■ Остановить';status.textContent='Чтение · Мишари аль-Афаси';
    audio.onerror=fail;
    audio.onended=()=>{
     if(!owner())return;
     audio.onended=()=>{if(owner())stop();};
     status.textContent='Перевод смыслов';
     run('./assets/radio-host/'+'verse-'+n+'-'+i+'.mp3');
    };
    run(audioUrl(verse.number,'ar.alafasy',n));
   };
  }catch{if(token===epoch)status.textContent='Не удалось загрузить аят. Откройте карточку ещё раз.';}
 };
 return ()=>{epoch++;box.ontoggle=null;stop();box.remove();};
}
