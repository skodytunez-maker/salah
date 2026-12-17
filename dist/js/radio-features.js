import {RECITERS,reciterIsAvailable,reciterHasSurah} from './quran-reciters.js';
import {radioOrder,RADIO_VOICES} from './radio-candidates.js';
import {mountMinute} from './quran-minute.js';

export function requestPicker(chat,input,catalog){
 const doc=chat.ownerDocument,box=doc.createElement('details');
 box.className='salah-feature request';box.hidden=true;
 box.innerHTML='<summary>Предложить суру</summary><div><select aria-label="Сура"></select><select aria-label="Чтец"></select><button type="button">Добавить в сообщение</button></div>';
 const [chapter,voice]=box.querySelectorAll('select');
 const add=(list,label,value)=>{const item=doc.createElement('option');item.value=value;item.textContent=label;list.append(item);};
 chapter.onchange=()=>{
  const last=voice.value;
  voice.replaceChildren();
  add(voice,'Любой чтец','');
  for(const r of RECITERS)if(RADIO_VOICES.includes(r.id)&&reciterIsAvailable(r.id)&&reciterHasSurah(r.id,+chapter.value))add(voice,r.name,r.id);
  if([...voice.options].some(o=>o.value===last))voice.value=last;
 };
 box.ontoggle=()=>{
  if(!box.open||chapter.options.length)return;
  for(const s of catalog.surahs)add(chapter,s.number+' · '+s.name,s.number);
  chapter.onchange();
 };
 box.querySelector('button').onclick=()=>{
  const s=catalog.surahs[+chapter.value-1];
  if(!s)return;
  const message=(input.value?input.value.trim()+' ':'')+'Прошу в эфир «'+s.name+'»'+(voice.value?' · '+voice.selectedOptions[0].textContent:'');
  if(message.length>input.maxLength){input.focus();return;}
  input.value=message;input.oninput?.();box.open=false;input.focus();
 };
 chat.append(box);
 return box;
}

export function radioFeatures(parent,catalog,station,zone,staff){
 const doc=parent.ownerDocument;
 const removeMinute=mountMinute(parent,catalog,station);
 if(staff)return removeMinute;
 const box=doc.createElement('details');
 box.className='salah-feature schedule';box.hidden=true;
 box.innerHTML='<summary>Программа эфира</summary><div><small></small><ol></ol><div class="salah-actions"><button type="button">Раньше</button><button type="button">Сейчас</button><button type="button">Позже</button></div></div>';
 parent.prepend(box);
 const list=box.querySelector('ol'),[prev,now,next]=box.querySelectorAll('button');
 let page=null,times,tracks,start,windowHours,city,last;
 const size=12;
 function update(){
  const view=station.programme();
  box.hidden=!view.live||!view.tracks.length;
  if(box.hidden||!box.open||doc.hidden)return;
  const local=zone?.();
  const hours=view.hours||24;
  if(view.tracks!==tracks||start!==view.startedAt||city!==local||hours!==windowHours){
   start=view.startedAt;city=local;tracks=view.tracks;windowHours=hours;
   times=radioOrder(tracks,start,hours,local);
   last=null;page=null;
  }
  const i=tracks.indexOf(view.current),p=page??Math.floor(Math.max(0,i)/size),offset=p*size;
  if(last===p+':'+i)return;
  last=p+':'+i;list.replaceChildren();
  box.querySelector('small').textContent='Местное время · '+times.length+' записей';
  times.slice(offset,offset+size).forEach((time,j)=>{
   const row=doc.createElement('li'),track=tracks[offset+j];
   row.innerHTML='<time dir="ltr"></time><span><b></b><small></small></span>';
   row.firstChild.textContent=time;
   row.querySelector('b').textContent=track.title;
   row.querySelector('small').textContent=track.artist;
   if(offset+j===i)row.setAttribute('aria-current','true');
   list.append(row);
  });
  prev.disabled=!p;next.disabled=offset+size>=times.length;
  prev.onclick=()=>{page=p-1;update();};next.onclick=()=>{page=p+1;update();};
 }
 now.onclick=()=>{page=null;update();};
 box.ontoggle=()=>{page=null;update();};
 update();
 const timer=doc.defaultView.setInterval(update,2000);
 return ()=>{doc.defaultView.clearInterval(timer);box.remove();removeMinute();};
}
