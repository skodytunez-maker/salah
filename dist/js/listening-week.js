import {personalListening,goalMinutes,saveGoal} from './reciter-popularity.js';
import {listeningDayKey} from './reciter-popularity-core.js';
import {t,getLanguage} from './i18n.js';
import {RECITERS,reciterIsAvailable,reciterHasSurah,reciterInfo} from './quran-reciters.js';

export function weekSummary(days,date=new Date(),radioDays={}){
 const totals=new Map(),week=[];
 for(let ago=6;ago>=0;ago--){
  const day=new Date(date);day.setDate(day.getDate()-ago);
  const radio=radioDays?.[listeningDayKey(day)]?.seconds;
  let seconds=Number.isFinite(radio)&&radio>0?radio:0;
  for(const [key,value] of Object.entries(days?.[listeningDayKey(day)]||{})){
   if(!Number.isFinite(value)||value<=0)continue;
   seconds+=value;totals.set(key,(totals.get(key)||0)+value);
  }
  week.push(seconds);
 }
 return {week,date,total:week.reduce((a,b)=>a+b,0),active:week.filter(v=>v>=60).length,leader:[...totals].sort((a,b)=>b[1]-a[1])[0]};
}
const duration=s=>s<60?Math.floor(s)+' с':(s>=3600?Math.floor(s/3600)+' ч ':'')+Math.floor(s/60%60)+' мин';
export function weekSlides(data,goal){
 const {total,week,active,leader}=data;
 const slides=[['За семь дней',duration(total),'Прослушано Корана'],['Дней с Кораном',active+' из 7','Хотя бы минута в день']];
 if(leader)slides.push(['Больше всего слушали',reciterInfo(leader[0]).name.replace(' · сура целиком',''),duration(leader[1])]);
 if(goal&&week[6]>=goal*60)slides.push(['Цель на сегодня',duration(week[6]),'Цель достигнута']);
 return slides;
}
export function paintWeek(canvas,slide,week,date=new Date()){
 canvas.width=1080;canvas.height=1920;
 const c=canvas.getContext('2d'),bg=c.createLinearGradient(0,0,350,1920);
 bg.addColorStop(0,'#0b1429');bg.addColorStop(.52,'#233e59');bg.addColorStop(1,'#090f20');
 c.fillStyle=bg;c.fillRect(0,0,1080,1920);
 c.textAlign='center';
 const text=(s,y,size,color='#f3dbab',font='Georgia,serif')=>{
  c.fillStyle=color;c.font=size+'px '+font;c.fillText(s,540,y,900);
 };
 c.strokeStyle='#e6ca9266';c.lineWidth=3;
 c.beginPath();c.moveTo(76,1660);c.lineTo(76,740);
 c.bezierCurveTo(76,437,420,386,540,236);c.bezierCurveTo(660,386,1004,437,1004,740);c.lineTo(1004,1660);c.stroke();
 c.save();c.translate(540,551);
 for(let i=0;i<12;i++){
  c.rotate(Math.PI/6);c.beginPath();c.moveTo(0,-129);c.lineTo(41,-69);c.lineTo(0,-20);c.lineTo(-41,-69);c.closePath();c.stroke();
 }
 c.restore();
 text(slide[0],853,46,'#ceddec','Arial,sans-serif');
 text(slide[1],1015,slide[1].length>14?65:114);
 text(slide[2],1135,48,'#fff','Arial,sans-serif');
 const peak=Math.max(60,...week);
 for(const [i,n] of week.entries()){
  const x=300+i*80,h=6+150*n/peak;
  c.fillStyle=n>=60?'#f0d093':'#b0c9dd88';c.beginPath();c.roundRect(x-18,1485-h,36,h,Math.min(18,h/2));c.fill();
  const day=new Date(date);day.setDate(day.getDate()-6+i);
  c.fillStyle='#cbd8e9';c.font='30px Arial';c.fillText(['Вс','Пн','Вт','Ср','Чт','Пт','Сб'][day.getDay()],x,1545);
 }
 text('S A L A H',1735,53);
}
// A daily pair derived solely from this device's individual reciter
// history. Radio and shared totals cannot identify a preferred voice.
export function dailySuggestions(summary,index,goal=0){
 if(!summary.leader||!index?.surahs)return [];
 const original=RECITERS.find(r=>r.id===summary.leader[0]);
 const favorite=RECITERS.find(r=>r.id===(original?.variantOf||original?.id));
 if(!favorite||!reciterIsAvailable(favorite.id))return [];
 const date=summary.date;
 const seed=Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
 const candidates=RECITERS.filter(r=>!r.variantOf&&r.id!==favorite.id&&reciterIsAvailable(r.id));
 const related=candidates.filter(r=>r.group&&r.group===favorite.group);
 const pool=related.length?related:candidates;
 const picks=[];
 for(const reader of [favorite,pool[seed%pool.length]]){
  if(!reader)continue;
  const eligible=index.surahs.filter(s=>s&&s.number>=1&&s.number<=114&&!picks.some(p=>p.surah.number===s.number)&&reciterHasSurah(reader.id,s.number));
  const short=goal>0?eligible.filter(s=>s.ayahs<=goal*5):[];
  const choices=short.length?short:eligible;
  if(choices.length)picks.push({reader,surah:choices[(seed+picks.length)%choices.length]});
 }
 return picks;
}
function mountSuggestions(box,index){
 const area=box.ownerDocument.createElement('div');area.className='week-suggestions';
 box.append(area);let last='';
 return (summary,goal)=>{
  if(!box.open){area.replaceChildren();last='';return;}
  const stamp=summary.leader?.[0]+'|'+summary.date.toDateString()+'|'+goal+'|'+getLanguage();
  if(last===stamp)return;
  last=stamp;area.replaceChildren();
  const picks=dailySuggestions(summary,index,goal);
  if(!picks.length)return;
  const doc=box.ownerDocument,title=doc.createElement('small');
  title.textContent=t('rankingUi.suggested');area.append(title);
  for(const {reader,surah} of picks){
   const link=doc.createElement('a'),name=doc.createElement('strong'),voice=doc.createElement('span');
   link.href='#quran?surah='+surah.number+'&ayah=1&reciter='+encodeURIComponent(reader.id);
   name.textContent=surah.name;voice.textContent=reader.name;
   link.append(name,voice);area.append(link);
  }
 };
}
export function mountWeek(parent,index){
 const doc=parent.ownerDocument,win=doc.defaultView;
 const box=doc.createElement('details');
 box.className='salah-feature weekly';
 box.innerHTML='<summary>Моя неделя <small></small></summary><div><label>Цель на день <select aria-label="Цель на день"></select></label><progress></progress><small role="status"></small><button type="button">Итоги за 7 дней</button></div>';
 parent.append(box);
 const select=box.querySelector('select'),bar=box.querySelector('progress'),button=box.querySelector('button'),note=box.querySelector('[role=status]');
 for(const m of [0,5,10,15,20,30,45,60]){
  const item=doc.createElement('option');item.value=m;item.textContent=m?m+' мин':'Без цели';select.append(item);
 }
 const suggest=mountSuggestions(box,index);
 let dialog,last;
 function refresh(){
  const heard=personalListening(),data=weekSummary(heard.days,new Date(),heard.extraDays||heard.radioDays),goal=goalMinutes(),today=data.week[6];
  suggest(data,goal);
  select.value=String(goal);
  bar.hidden=!goal;bar.max=goal*60||1;bar.value=today;bar.setAttribute('aria-label','Прослушано сегодня');
  box.querySelector('small').textContent=duration(today)+(goal?' / '+goal+' мин':' сегодня');
  note.textContent=goal&&today>=goal*60?'Цель на сегодня достигнута':'Сегодня · '+duration(today);
  button.disabled=data.total<1;
  button.textContent=button.disabled?'Итоги появятся после прослушивания':'Итоги за 7 дней';
  last=Date.now();
 }
 select.onchange=()=>{const saved=saveGoal(+select.value);refresh();if(!saved)note.textContent='Не удалось сохранить цель';};
 box.ontoggle=refresh;
 const changed=()=>{if(!last||Date.now()-last>=1000)refresh();};
 win.addEventListener('salah:personal-listening-progress',changed);
 win.addEventListener('salah:personal-listening-final',refresh);
 win.addEventListener('pageshow',refresh);
 const timer=win.setInterval(()=>{if(!doc.hidden)refresh();},60000);
 refresh();
 button.onclick=()=>{
  const heard=personalListening(),data=weekSummary(heard.days,new Date(),heard.extraDays||heard.radioDays),slides=weekSlides(data,goalMinutes());
  if(!data.total)return;
  dialog=doc.createElement('dialog');dialog.className='salah-week-story';
  dialog.innerHTML='<canvas></canvas><div class="salah-actions"><button aria-label="Назад">‹</button><button>Поделиться</button><button aria-label="Вперёд">›</button><button aria-label="Закрыть">×</button></div><small role="status"></small>';
  const sheet=dialog,canvas=sheet.querySelector('canvas'),[prev,share,next,exit]=sheet.querySelectorAll('button');
  let i=0,x;
  const draw=()=>{
   paintWeek(canvas,slides[i],data.week,data.date);canvas.setAttribute('aria-label',slides[i].join(' · '));
   sheet.querySelector('small').textContent=(i+1)+' / '+slides.length;
   prev.disabled=i===0;next.disabled=i===slides.length-1;
   const index=i;canvas.toBlob(blob=>{if(blob&&sheet.open&&i===index)canvas.ready=blob;},'image/png');
  };
  const goto=k=>{i=Math.max(0,Math.min(slides.length-1,k));canvas.dataset.slide=String(i);canvas.ready=null;draw();};
  prev.onclick=()=>goto(i-1);next.onclick=()=>goto(i+1);exit.onclick=()=>sheet.close();
  canvas.onpointerdown=e=>{x=e.clientX;canvas.setPointerCapture(e.pointerId);};
  canvas.onpointerup=e=>{if(Math.abs(e.clientX-x)>44)goto(i+(e.clientX<x?1:-1));};
  share.onclick=async()=>{
   try{
    const blob=canvas.ready||await new Promise(r=>canvas.toBlob(r));
    const file=new win.File([blob],'SALAH-week.png',{type:'image/png'});
    if(win.navigator.canShare?.({files:[file]}))await win.navigator.share({files:[file]});
    else{
     const a=doc.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();win.setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }
   }catch(e){if(e.name!=='AbortError')sheet.querySelector('small').textContent='Не удалось сохранить карточку';}
  };
  sheet.onclose=()=>sheet.remove();doc.body.append(sheet);sheet.showModal();goto(0);
 };
 return ()=>{dialog?.remove();win.clearInterval(timer);win.removeEventListener('pageshow',refresh);win.removeEventListener('salah:personal-listening-progress',changed);win.removeEventListener('salah:personal-listening-final',refresh);box.remove();};
}
