import{radioReading}from './radio-listening.js';
import{createMediaSession}from './media-session.js';
import{createPlaybackAudioSession}from './playback-audio-session.js';
// Same published slot on every device, including a listener joining midway.
// The manual studio cue keeps the original signature. No new time is inserted.
const stationIds=Object.freeze(["station","station-welcome","station-together","station-kindness","station-onair","station-continue","station-thanks","station-daily","station-peace","station-reading"]);
export function radioIdent(slot,startedAt,next,zone){
 if(zone&&slot?.key==='station'&&Number.isFinite(startedAt)){
  const parts=new Intl.DateTimeFormat('en-GB',{weekday:'short',hour:'2-digit',hourCycle:'h23',timeZone:zone}).formatToParts(startedAt+slot.from);
  const local=Object.fromEntries(parts.map(p=>[p.type,p.value]));
  if(local.weekday==='Fri'&&local.hour==='10')return 'station-salawat';
  if(local.weekday==='Fri'&&local.hour==='14')return 'station-dua';
 }
 if(slot?.key!=='station')return 'station';
 const hour=Math.max(0,Math.floor(slot.from/3600000)-1);
 const day=Number.isFinite(startedAt)?Math.floor(startedAt/86400000):0;
 const name=stationIds[(hour+day*3)%stationIds.length];
 if(next?.kind!=='quran'&&['station-continue','station-reading'].includes(name))return 'station-onair';
 return name;
}
import{audioUrl}from './quran-data.js';
import{makeRotation,fitTrack,radioTimeline,minuteReadings,minuteLength}from './radio-rotation.js';
import{registerPlayback}from './media-playback-focus.js';
import{foregroundAudioBusy,setForegroundAudio,subscribeAudioOwners,foregroundAudioBusyExcept}from './audio-focus.js';
import{personalAlbum,unpackAlbum,paintPersonalList}from './radio-personal.js';
import{teamLeaf,teamMessage,teamText}from './team-ui.js';
import{uiLeaf}from './ui.js';
import{tahajjudFor}from './tahajjud.js';
import{normalizeReminders}from './reminder-events.js';

export const calls=[
 ['Fajr','mansour-fajr','Мансур аз-Захрани','منصور الزهراني','Mansour Al-Zahrani'],
 ['Dhuhr','nafees','Ахмад ан-Нафис','أحمد النفيس','Ahmad Al-Nafees'],
 ['Asr','qatami','Насир аль-Катами','ناصر القطامي','Nasser Al-Qatami'],
 ['Maghrib','mulla','Али Ахмад Мулла','علي أحمد ملا','Ali Ahmad Mulla'],
 ['Isha','saad','Мухаммад Рамадан Саад','محمد رمضان سعد','Muhammad Ramadan Saad']
];
// Pinned unmodified recordings for Islamic app use. No copies in the app archive.
const extra=[
 [
  "basit-fajr",
  "Абдуль-Басит Абдус-Самад",
  "عبد الباسط عبد الصمد",
  "Abdulbasit Abdusamad"
 ],
 [
  "nawaf-fajr",
  "Ахмад Наваф аль-Миджлад",
  "أحمد نواف المجلد",
  "Ahmad Nawaf Al Mejlad"
 ],
 [
  "toubar-fajr",
  "Насруддин Тубар",
  "نصر الدين طوبار",
  "Nasreddine Toubar"
 ],
 [
  "mishary-fajr",
  "Мишари Рашид аль-Афаси",
  "مشاري راشد العفاسي",
  "Mishary Rashid Alafasy"
 ],
 [
  "basit",
  "Абдуль-Басит Абдус-Самад",
  "عبد الباسط عبد الصمد",
  "Abdulbasit Abdusamad"
 ],
 [
  "hijazi",
  "Махмуд Хиджази",
  "محمود حجازي",
  "Mahmoud Hijazi"
 ],
 [
  "zamel",
  "Маджид аз-Замиль",
  "ماجد الزامل",
  "Majid Al Zamel"
 ],
 [
  "junayd",
  "Таха аль-Джунайд",
  "طه الجنيد",
  "Taha Al Junayd"
 ],
 [
  "dosari",
  "Ясир ад-Даусари",
  "ياسر الدوسري",
  "Yasser Al-Dosari"
 ],
 [
  "filkawi",
  "Ясир аль-Филькави",
  "ياسر الفيلكاوي",
  "Yasser Al Filkawi"
 ],
 [
  "mansour",
  "Мансур аз-Захрани",
  "منصور الزهراني",
  "Mansour Al-Zahrani"
 ],
 [
  "mishary",
  "Мишари Рашид аль-Афаси",
  "مشاري راشد العفاسي",
  "Mishary Rashid Alafasy"
 ]
];
const pref='salah:radio-muezzin:';
const scheduleKey='salah:radio-adhan-schedule-v1';
function readScheduleChoice(win){
 try{
  const value=win.localStorage.getItem(scheduleKey);
  if(value==='on'||value==='off')return value==='on';
 }catch{}
 return null;
}
export function voicesFor(key){
 const base=calls.find(c=>c[0]===key);
 if(!base)return [];
 return [base.slice(1),...calls.filter(c=>c!==base).map(c=>c.slice(1)),...extra].filter(([id])=>id.endsWith('-fajr')===(key==='Fajr'));
}
function chosen(key,choices){
 const list=voicesFor(key);
 return list.find(([id])=>id===choices?.[key])||list[0];
}
function readChoices(win){
 const result={};
 for(const [key] of calls)try{result[key]=win.localStorage.getItem(pref+key);}catch{}
 return result;
}
const names=([id,ru,ar,en])=>'<bdi data-ru>'+ru+'</bdi><bdi data-ar>'+ar+'</bdi><bdi data-en>'+en+'</bdi>';
function pickers(panel,choices,update){
 const doc=panel.ownerDocument,win=doc.defaultView;
 let lang;
 function render(){
  const next=doc.documentElement.lang.split('-')[0];
  if(next===lang)return;
  lang=next;
  const col=lang==='ru'?1:lang==='ar'?2:3;
  const label=lang==='ru'?'Муадзин':lang==='ar'?'المؤذن':'Muezzin';
  const labels=lang==='ru'?['Фаджр','Зухр','Аср','Магриб','Иша']:lang==='ar'?['الفجر','الظهر','العصر','المغرب','العشاء']:null;
  const notice=lang==='ru'?'Выбор сохранится только до закрытия раздела':lang==='ar'?'لن يتم حفظ الاختيار بعد إغلاق القسم':'Selection is temporary on this device';
  for(const [key] of calls){
   const b=panel.querySelector('[data-track="'+key+'"]');
   let select=panel.querySelector('[data-muezzin="'+key+'"]');
   if(!select){
    select=doc.createElement('select');select.dataset.muezzin=key;
    b.after(select);
    select.addEventListener('change',()=>{
     const [id]=chosen(key,{[key]:select.value});
     choices[key]=id;
     select.value=id;
     const small=b.querySelector('small');
     if(small)small.innerHTML=names(chosen(key,choices));
     update(key);
     try{win.localStorage.setItem(pref+key,id);}
     catch{panel.querySelector('[role=status]').textContent=notice;}
    });
   }
   select.setAttribute('aria-label',label+' · '+(labels?.[calls.findIndex(c=>c[0]===key)]||key));
   select.replaceChildren();
   for(const v of voicesFor(key)){
    const o=doc.createElement('option');o.value=v[0];o.textContent=v[col];select.append(o);
   }
   select.value=chosen(key,choices)[0];
  }
 }
 render();
 const observer=new win.MutationObserver(render);
 observer.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 return ()=>observer.disconnect();
}
const sources=Object.freeze({

  "basit-fajr": "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Abdulbasit_Abdusamad_7_-_Fajr_Egypt_(%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D8%A8%D8%A7%D8%B3%D8%B7_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D8%B5%D9%85%D8%AF_-_%D9%81%D8%AC%D8%B1_%D9%85%D8%B5%D8%B1).mp3",
  "nawaf-fajr": "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Ahmad_Nawaf_Al_Mejlad_2_-_Fajr_(%D8%A3%D8%AD%D9%85%D8%AF_%D9%86%D9%88%D8%A7%D9%81_%D8%A7%D9%84%D9%85%D8%AC%D9%84%D8%AF_-_%D8%A7%D9%84%D9%81%D8%AC%D8%B1).mp3",
  "toubar-fajr": "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Fajr_Adhan_by_Nasreddine_Toubar_(%D8%A7%D8%B0%D8%A7%D9%86_%D8%A7%D9%84%D9%81%D8%AC%D8%B1_%D8%A8%D8%B5%D9%88%D8%AA_%D9%86%D8%B5%D8%B1_%D8%A7%D9%84%D8%AF%D9%8A%D9%86_%D8%B7%D9%88%D8%A8%D8%A7%D8%B1).mp3",
  "mishary-fajr": "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Mishary_Rashid_Alafasy_3_-_Fajr_Kuwait_(%D9%85%D8%B4%D8%A7%D8%B1%D9%8A_%D8%B1%D8%A7%D8%B4%D8%AF_%D8%A7%D9%84%D8%B9%D9%81%D8%A7%D8%B3%D9%8A_-_%D9%81%D8%AC%D8%B1_%D8%A7%D9%84%D9%83%D9%88%D9%8A%D8%AA).mp3",
  "basit": "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Abdulbasit_Abdusamad_3_-_Egypt_(%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D8%A8%D8%A7%D8%B3%D8%B7_%D8%B9%D8%A8%D8%AF_%D8%A7%D9%84%D8%B5%D9%85%D8%AF_-_%D9%85%D8%B5%D8%B1).mp3",
  "hijazi": "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Mahmoud_Hijazi_(%D9%85%D8%AD%D9%85%D9%88%D8%AF_%D8%AD%D8%AC%D8%A7%D8%B2%D9%8A).mp3",
  "zamel": "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Majid_Al_Zamel_(%D9%85%D8%A7%D8%AC%D8%AF_%D8%A7%D9%84%D8%B2%D8%A7%D9%85%D9%84).mp3",
  "junayd": "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Taha_Al_Junayd_(%D8%B7%D9%87_%D8%A7%D9%84%D8%AC%D9%86%D9%8A%D8%AF).mp3",
  "dosari": "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Yasser_Al-Dosari_-_Saudi_Arabia_(%D9%8A%D8%A7%D8%B3%D8%B1_%D8%A7%D9%84%D8%AF%D9%88%D8%B3%D8%B1%D9%8A_-_%D8%A7%D9%84%D9%85%D9%85%D9%84%D9%83%D8%A9_%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9_%D8%A7%D9%84%D8%B3%D8%B9%D9%88%D8%AF%D9%8A%D8%A9).mp3",
  "filkawi": "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Yasser_Al_Filkawi_(%D9%8A%D8%A7%D8%B3%D8%B1_%D8%A7%D9%84%D9%81%D9%8A%D9%84%D9%83%D8%A7%D9%88%D9%8A).mp3",
  "saad": "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Muhammad_Ramadan_Saad_-_Al_Haram_Al_Maki_(%D9%85%D8%AD%D9%85%D8%AF_%D8%B1%D9%85%D8%B6%D8%A7%D9%86_%D8%B3%D8%B9%D8%AF_-_%D8%A7%D9%84%D8%AD%D8%B1%D9%85_%D8%A7%D9%84%D9%85%D9%83%D9%8A).mp3",
  "nafees": "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Ahmad_Al_Nafees_(%D8%A3%D8%AD%D9%85%D8%AF_%D8%A7%D9%84%D9%86%D9%81%D9%8A%D8%B3).mp3",
  "mulla": "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Ali_Ibn_Ahmad_Mala_HQ.mp3",
  "qatami": "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Nasser_Al_Qatami_1_-_Saudi_Arabia_(%D9%86%D8%A7%D8%B5%D8%B1_%D8%A7%D9%84%D9%82%D8%B7%D8%A7%D9%85%D9%8A_-_%D8%A7%D9%84%D9%85%D9%85%D9%84%D9%83%D8%A9_%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9_%D8%A7%D9%84%D8%B3%D8%B9%D9%88%D8%AF%D9%8A%D8%A9).mp3"
});
export function radioDay({times,tomorrow,reminders}={},choices={}){
 const p=normalizeReminders(reminders);
 const rows=calls.map(([key])=>{const [id,ru,ar,en]=chosen(key,choices);return {
  key,id,ru,ar,en,at:times?.[key],next:tomorrow?.[key],
  regular:p.enabled&&p.prayers[key].adhan,
  src:sources[id]||'./assets/audio/adhan-'+id+'.mp3'
 };});
 return rows;
}
// Seconds from the pinned MP3 frame counts or CBR audio bytes. This lets
// Play choose the right source synchronously, before the first network read.
// Once metadata arrives the player's actual duration takes precedence.
const callSeconds=Object.freeze({
 'mansour-fajr':186.671,'basit-fajr':193.236,'nawaf-fajr':221.902,'toubar-fajr':288.418,'mishary-fajr':187.376,
 nafees:212.820,qatami:132.075,mulla:198.165,saad:219.429,mishary:257.149,
 basit:187.120,hijazi:214.395,zamel:173.148,junayd:151.463,dosari:182.356,filkawi:214.968,
 mansour:131.553
});
function callLength(row,backup){
 return callSeconds[backup&&sources[row.id]?(row.key==='Fajr'?'mansour-fajr':'mansour'):row.id];
}
function callInProgress(row,stamp,offline){
 return Number.isFinite(row?.at)&&stamp>=row.at&&(stamp-row.at)/1000<callLength(row,offline);
}
const minute=60000;


// Supplied prayer times are already absolute instants, including city adjustments.
// Determine Friday from the selected city's calendar, never the phone's weekday.
export function radioEvents(rows,date){
 const events=[];
 const add=(at,key,priority)=>events.push({at,key,priority,date});
 for(const r of rows){
  if(!Number.isFinite(r.at))continue;
  add(r.at,r.regular?null:r.key,3);
  add(r.at-5*minute,'before-'+r.key.toLowerCase(),2);
  if(r.key==='Fajr'||r.key==='Maghrib')add(r.at+5*minute,r.key==='Fajr'?'morning':'evening',1);
 }
 const maghrib=rows.find(r=>r.key==='Maghrib')?.at,asr=rows.find(r=>r.key==='Asr')?.at;
 const friday=new Date(date+'T12:00:00Z').getUTCDay()===5;
 if(friday&&Number.isFinite(asr)&&Number.isFinite(maghrib)&&maghrib-60*minute>=asr)
  add(maghrib-60*minute,'friday',1);
 return events;
}
function scheduledEvents(clock){
 const events=[];
 for(const [date,times] of [[clock.yesterdayDate,clock.yesterday],[clock.date,clock.times],[clock.tomorrowDate,clock.tomorrow]]){
  if(times)events.push(...radioEvents(radioDay({times,reminders:clock.reminders}),date));
 }
 return events;
}
export function dueEvent(clock,prev,now,live=false,rows,offline=false){
 if(!Number.isFinite(prev)||now<=prev)return;
 const delayed=now-prev>15000;
 if(delayed&&!live)return;
 // A live stream already owns an unlocked audio element. Keep Android's
 // native alarm authoritative when it is actually configured for this call.
 const plan=live&&!clock.nativeAdhan?{...clock,reminders:null}:clock;
 const events=scheduledEvents(plan);
 if(live){
  const night=tahajjudFor(now,{previous:clock.yesterday,today:clock.times,next:clock.tomorrow});
  if(night)events.push({at:night.time,key:'tahajjud',priority:1});
 }
 // A background timer may wake well into the selected muezzin's recording.
 const current=e=>callInProgress((rows??radioDay(clock)).find(r=>r.key===e.key&&r.at===e.at),now,offline);
 return events.filter(e=>prev<e.at&&e.at<=now&&(!delayed||e.priority===3&&current(e)))
  .sort((a,b)=>b.priority-a.priority||a.at-b.at)[0];
}
export function nextRadioEvent(clock,now,voice){
 return scheduledEvents(clock).filter(e=>e.at>now&&(voice!=='off'||e.priority===3))
  .sort((a,b)=>a.at-b.at||b.priority-a.priority)[0];
}

export function mountRadioStation(root,{allowed,readClock,host,initial=[],listener=false,onProgramme=null,onListen=()=>{},onIdle=()=>{},createAudio=()=>new Audio(),now=Date.now}){
 const doc=root.ownerDocument,win=doc.defaultView,panel=doc.createElement('section');
 panel.className='radio-station';
 const prayer=key=>uiLeaf('home.'+key.toLowerCase());
 const play='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 5.7Q8 4 9.6 5l10 6q1.6 1 0 2l-10 6Q8 20 8 18.3Z"/></svg>';
 const square='<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
 const mark='<i class="rs-play">'+play+'</i>';
 const choices=readChoices(win),rows=radioDay({},choices);
 const media=createMediaSession({nav:win.navigator,Metadata:win.MediaMetadata});
 const playbackSession=createPlaybackAudioSession({nav:win.navigator,doc,win,now,
  canResume:()=>active?.held==='system'&&canContinue(active),resume:()=>continueStream(active)});
 const mosque='<svg class="rs-mosque" viewBox="0 0 56 64" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'+
  '<path fill="currentColor" fill-opacity=".06" stroke-opacity=".46" d="M3 60V31C3 17 20 12 28 3c8 9 25 14 25 28v29Z"/>'+
  '<path stroke-opacity=".22" d="M8 60V32c0-11 13-16 20-23 7 7 20 12 20 23v28"/>'+
  '<path stroke-width="1.5" d="M12 52h32m-29 0V37l-1.6-2.5h7.2L19 37v15m-4-20v-3l2-4 2 4v3m2 20V41h21v11m-20-11c0-7 6-7 9.5-12 3.5 5 9.5 5 9.5 12m-13 11v-4q0-2 3.5-4 3.5 2 3.5 4v4"/>'+
  '<path fill="currentColor" stroke="none" d="M32 19a4.6 4.6 0 1 0 5 6 5 5 0 0 1-5-6Zm8 0 .7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7Z"/></svg>';
 const meter='<div class="rs-meter" aria-hidden="true">'+Array.from({length:57},(_,i)=>'<i style="--h:'+(2+Math.round(13*Math.abs(Math.sin(i*.47)*Math.cos(i*.19))))+'px;--delay:-'+i*53+'ms"></i>').join('')+'</div>';
 panel.innerHTML=listener?'<div class="rs-status" role="status"></div>':'<details class="rs-dial"><summary class="rs-sky">'+mosque+'<span class="rs-caption">'+teamLeaf('rsNext')+'<bdi data-city></bdi></span><span class="rs-hero"><strong data-next></strong><time dir="ltr"></time></span></summary>'+
 '<div class="rs-list">'+rows.map(r=>'<button type="button" data-track="'+r.key+'" aria-pressed="false"><time dir="ltr">—</time><span>'+prayer(r.key)+'<small><bdi data-ru>'+r.ru+'</bdi><bdi data-ar>'+r.ar+'</bdi><bdi data-en>'+r.en+'</bdi></small></span>'+mark+'</button>').join('')+'</div></details>'+
 '<div class="rs-controls"><button type="button" role="switch" aria-checked="false" data-auto>'+teamLeaf('rsAuto')+'<i></i></button><small>'+teamLeaf('rsInfo')+'</small><small data-regular hidden>'+teamLeaf('rsRegular')+'</small><strong>'+teamLeaf('rsDhikr')+'</strong><div class="rs-reminders">'+['morning','evening'].map(k=>'<button type="button" data-track="'+k+'" aria-pressed="false">'+mark+teamLeaf('rs'+k)+'</button>').join('')+'</div></div>'+
 '<div class="rs-file"><small>'+teamLeaf('rsLocal')+'</small><label>'+teamLeaf('rsPick')+'<input type="file" accept="audio/*" multiple></label></div><div class="rs-status" role="status"></div>';
 root.querySelector('.radio-pages').before(panel);
 const speaker=root.querySelector('.radio-host');
 if(speaker&&!listener){
  const setting=doc.createElement('details');
  setting.className='rs-voice-setting';
  setting.innerHTML='<summary>'+teamLeaf('hostTitle')+'</summary>';
  setting.append(speaker);
  panel.append(setting);
 }
 const get=s=>panel.querySelector(s),toggle=get('[data-auto]'),file=get('input'),status=get('.rs-status');
 let lastCall=null,notifyDock=null;
 let scheduled=false,canSchedule=false,previous=null,city=null,closed=false,active=null,signature='',clock,day;
 if(listener){
  panel.insertAdjacentHTML('afterbegin','<section class="rs-stream rs-live-player" hidden>'+
   '<div class="rs-song"><div><bdi data-title></bdi><small data-artist></small></div>'+meter+
   '<span data-index dir="ltr"></span><button type="button" data-track="stream" disabled aria-pressed="false">'+mark+'<span data-action></span></button></div></section>');
 }else{
  panel.insertAdjacentHTML('afterbegin','<section class="rs-stream"><div class="rs-station-brand"><strong data-format>'+teamLeaf('radioTitle')+'</strong><span data-index dir="ltr"></span></div>'+
   '<div class="rs-song"><button type="button" data-track="stream" aria-pressed="false">'+mark+'<span data-action></span></button><div><bdi lang="ar" dir="rtl" data-title></bdi><small dir="ltr" data-artist></small></div><button type="button" data-skip><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 5v14l11-7zM17 5h2v14h-2z"/></svg><span>'+teamLeaf('rsSkip')+'</span></button></div>'+
   meter+'<progress value="0" max="1" aria-hidden="true"></progress><small>'+teamLeaf('rsFlow')+'</small></section>');
  get('.rs-controls strong').insertAdjacentHTML('beforebegin','<div class="rs-reminders rs-preview">'+['before-maghrib','friday'].map((k,i)=>'<button type="button" data-track="'+k+'" aria-pressed="false">'+mark+teamLeaf(i?'rsFriday':'rsFive')+'</button>').join('')+'</div>');
 }
 const progress=get('progress');
 const showProgress=value=>{if(progress)progress.value=value;};
 // Mobile packaging rewrites this one root for all hosted radio audio.
 const radioAudioRoot='./assets/radio-host/';
 const featured={id:'ya-mannan',kind:'vocal',title:'يا منان',artist:'فهد طه · Fahd Taha · AI',duration:154.802,src:radioAudioRoot+'ya-mannan.mp3'};
 let library=[],preview=null,loadToken=0;
 let identPending=false,lastIdent=-Infinity;
 // Report actual local playback separately from the server's deduplication window.
 let identListener=null;
 function reportIdent(phase){identListener?.(phase);}
 let speech=false,downlink=null,broadcast=null,draft=initial;
 let readings=initial,personal=[],cycle=0,part=0,waiting=null,networkWait=null;
 function rotation(){
  if(!readings.length)return personal.slice();
  const vocals=broadcast?[featured].filter(track=>broadcast.vocals.includes(track.id)):[featured,...personal];
  if(!vocals.length)return readings.slice();
  const at=cycle%vocals.length;
  const mixed=makeRotation(readings,vocals.slice(at).concat(vocals.slice(0,at)));
  cycle+=mixed.length-readings.length;
  return mixed;
 }
 let queue=rotation();
 // A separate photograph keeps every control clear of the dome and minarets.
 const panorama=doc.createElement('div');
 panorama.className='rs-panorama';
 panorama.setAttribute('aria-hidden','true');
 get('.rs-song').before(panorama);
 const stream=get('[data-track="stream"]');
 get('.rs-stream').insertAdjacentHTML('beforeend',(listener?'':'<small data-upcoming></small>')+'<details class="rs-credit"><summary>'+teamLeaf('rsCredit')+'</summary><p dir="auto"><a target="_blank" rel="noopener noreferrer" href="https://archive.org/details/ya-mannan">يا منان · فهد طه · Fahd Taha</a> · Instinct / Google Flow Music · AI vocals · SALAH edit (−25.25 s, fade, normalized) · <a target="_blank" rel="noopener noreferrer" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p></details>');

 const libraryPanel=doc.createElement('section');
 libraryPanel.className='rs-personal';libraryPanel.hidden=true;
 if(!listener)get('.rs-stream').after(libraryPanel);
 get('.rs-credit').insertAdjacentHTML('beforebegin','<button type="button" data-together="radio"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 6 0 0 1 14 0v1M16 5a3.5 3.5 0 0 1 0 7m2 2c3 1 4 3 4 6"/></svg>Слушаем вместе</button>');
 if(!listener)get('.rs-credit').insertAdjacentHTML('beforebegin','<button type="button" class="rs-vocal" data-vocal>'+mark+'<bdi>يا منان</bdi> · '+teamLeaf('rsNasheed')+'</button>');
 let index=0,offset=0,airSeconds=0,playing=false,player=null;
 // Only the studio has a switch. Listeners retain their independent live default.
 let scheduleChoice=listener?null:readScheduleChoice(win);
 // Anchor to the server's elapsed time, not the listener's time zone,
 // the moment Listen was pressed, or a previous tab's playback cursor.
 let timeline=null,origin=0;
 const parts=new Map();
 function elapsed(){return Math.max(0,(now()-origin)/1000);}
 function syncBroadcast(id,seconds,roundTrip=0,hours){
  if(!timeline||broadcast?.id!==id||!Number.isFinite(seconds))return;
  if(hours&&broadcast.hours!==hours)broadcast={...broadcast,hours};
  const anchor=now()-seconds*1000;
  // A state poll is stamped before the response reaches this device.
  // Ignore apparent negative drift inside the measured network delay.
  if(playing&&anchor>origin&&anchor-origin<=roundTrip+100)return;
  if(active?.slot&&Math.abs(anchor-origin)>1500)active.reanchor=true;
  origin=anchor;
  if(!playing)showLive();
 }
 function buildTimeline(){
  return radioTimeline(queue,broadcast.continuous?windowLength():undefined,broadcast.continuous?broadcast.episode:undefined);
 }
 function windowLength(){return broadcast.dayUntil-broadcast.startedAt;}
 function advanceWindow(minimum=0){
  if(!broadcast?.continuous)return minimum;
  // Switch only at a track boundary. Keep the same playback owner, local
  // prayer settings, studio and wall clock, including with a locked screen.
  for(let n=0;n<3&&Math.round(Math.max(elapsed(),minimum)*1000)>=windowLength();n++){
   const length=windowLength(),next=broadcast.roll?.(broadcast);
   if(!next||!(length>0))return null;
   origin+=length;
   minimum=Math.max(0,minimum-length/1000);
   broadcast=next;readings=next.tracks;queue=rotation();parts.clear();
   timeline=buildTimeline();
   index=part=offset=0;
  }
  return Math.round(Math.max(elapsed(),minimum)*1000)<windowLength()?minimum:null;
 }
 const handoffLimit=6;
 function livePoint(minimum=0,handoff=false){
  const at=handoff?minimum:Math.max(elapsed(),minimum);
  let slot=timeline(at);
  if(slot&&slot.key!=='stream'&&(slot.key!=='minute'||slot.stage===0)&&host.voice()==='off')slot=timeline(slot.until/1000);
  if(!slot)return null;
  let base=0,p=0;
  const seconds=Math.max(0,Math.round(at*1000)-slot.from)/1000;
  const urls=slot.key==='stream'&&queue[slot.index].urls;
  while(p+1<urls?.length){
   const length=queue[slot.index].verseSeconds?.[p]??parts.get(urls[p]);
   if(!length||Math.round((base+length)*1000)>Math.round(seconds*1000))break;
   base+=length;p++;
  }
  return {slot,part:p,base,seconds:Math.max(0,seconds-base)};
 }
 function showLive(){
  if(advanceWindow()===null)return;
  const point=livePoint();
  if(!point)return;
  index=point.slot.index;part=point.part;offset=0;
  showProgress(point.slot.key==='stream'?(point.base+point.seconds)/queue[index].duration:0);
  describe();
 }
 // Always seek again once metadata is available. iOS may ignore a
 // pre-metadata seek and the connection itself can take several seconds.
 function align(job,tolerance,metadata=false){
  if(!job.slot||job!==active||job.held||!playing)return true;
  const a=job.audio,slot=job.slot;
  if(metadata&&slot.key==='stream'&&Number.isFinite(a.duration)&&a.duration>0){
   const urls=queue[index].urls;
   if(urls?.length>1)parts.set(urls[part],a.duration);
  }
  if(!metadata&&a.seeking&&!job.reanchor)return true;
  // A file can end just ahead of its rounded broadcast boundary.
  // Never replay its tail on the next timer tick.
  const minimum=job.reanchor?0:slot.from/1000+job.base;
  // A slow source switch is not a new listener. Never seek over speech
  // or cut off the outgoing file just because the next slot has begun.
  const lag=elapsed()-minimum-a.currentTime;
  if(job.handoff){
   if(!job.reanchor&&lag<=handoffLimit){
    job.restoring=false;
    // Recover small load delays gradually, maintaining voice pitch.
    // Avoid rate changes on IDs, greetings and unsupported devices.
    if(slot.key==='stream'&&a.preservesPitch===true){
     const rate=lag>1.5?1.015:1;
     if(a.playbackRate!==rate)try{a.playbackRate=rate;}catch{}
    }
    return true;
   }
   if(a.playbackRate===1.015)try{a.playbackRate=1;}catch{}
   job.handoff=false;
  }
  if(!metadata&&!job.reanchor&&job.began&&Number.isFinite(a.duration)&&a.duration>0&&
     a.currentTime<=a.duration&&a.duration-a.currentTime<=1&&lag<=handoffLimit)return true;
  const point=livePoint(minimum);
  if(broadcast?.continuous&&elapsed()*1000>=windowLength()){
   if(!job.reanchor&&elapsed()*1000<windowLength()+1000)return true;
   stop(true);start('stream');return false;
  }
  if(!point){stop();return false;}
  if(point.slot!==slot||point.part!==part){
   if(!job.reanchor&&tolerance>=1&&point.slot!==slot&&elapsed()-slot.until/1000<1)return true;
   stop(true);start('stream',false,0,{minimum});return false;
  }
  const pos=point.seconds,reset=job.reanchor;
  job.reanchor=false;
  // Do not repeat words already heard after an early transition, a delayed
  // metadata event or a buffering recovery. Resume still seeks to live.
  if(job.began&&!reset&&a.currentTime>pos)return true;
  if(metadata&&Number.isFinite(a.duration)&&a.duration>0&&pos>=a.duration){
   stop(true);start('stream',false,0,{minimum:slot.until/1000});return false;
  }
  const correcting=Math.abs(a.currentTime-pos)>tolerance;
  if(correcting){
   job.meter?.stop();
   try{a.currentTime=pos;resetAudience(job);if(job.returnProbe)job.returnProbe.position=pos;}catch{job.resumeMeter?.();return true;}
  }
  job.position=pos;job.restoring=false;
  // A synchronous correction may not emit seeked. Restart the baseline
  // only at the new position. Async seeks rebase in onseeked instead.
  if(correcting&&!a.seeking&&Math.abs(a.currentTime-pos)<.1)job.resumeMeter?.();
  return true;
 }
 function describe(){
  const audition=get('[data-rs-preview]');
  if(audition){
   const on=active?.key==='local'&&preview===featured;
   audition.setAttribute('aria-pressed',String(on));
   audition.querySelector('i').innerHTML=on?square:play;
  }
  for(const b of libraryPanel.querySelectorAll('button')){
   b.setAttribute('aria-pressed',String(active?.key==='local'&&preview===library[Number(b.dataset.auditionLocal)]));
   b.disabled=!!active?.automatic;
  }
  for(const c of libraryPanel.querySelectorAll('input'))c.disabled=!!active||!!waiting||!!networkWait;
  const slot=active?active.slot:timeline?.(elapsed());
  const episode=slot?.key==='minute'?minuteReadings[slot.episode]:null;
  const key=active?.key,interlude=key&&key!=='stream'&&key!=='local';
  const title=get('[data-title]'),artist=get('[data-artist]');
  get('.rs-stream').hidden=!queue.length&&!interlude&&key!=='local';
  if(!queue.length&&!interlude&&key!=='local'){
   if(listener){
    stream.disabled=true;
    stream.setAttribute('aria-pressed','false');
    title.textContent=artist.textContent=get('[data-index]').textContent='';
   }
   return;
  }
  get('.rs-credit').hidden=listener?!broadcast?.vocals?.includes(featured.id):!readings.length;
  if(!listener){
    get('[data-format]').innerHTML=teamLeaf(broadcast?'radioTitle':'rbOnly');
    get('[data-vocal]').hidden=!!broadcast||!readings.length;
    get('[data-vocal]').disabled=!!interlude||!!waiting||playing&&queue[index]===featured;
    const ahead=get('[data-upcoming]');
    const returning=waiting||interlude&&playing&&active.automatic;
    ahead.hidden=episode?true:returning?!queue.length:queue.length<2||!!interlude||key==='local';
    ahead.textContent=ahead.hidden?'':'→ '+queue[returning?index:(index+1)%queue.length].title;
  }
  get('[data-index]').removeAttribute('role');
  get('[data-index]').textContent=listener||interlude||key==='local'?'':(index+1)+' / '+queue.length;
  if(progress)progress.hidden=Boolean(interlude||key==='local');
  if(waiting){
   const {key,at,priority}=waiting;
   const before=rows.find(r=>'before-'+r.key.toLowerCase()===key);
   const call=priority===3&&day.find(r=>r.key===key||r.at===at||r.next===at);
   title.removeAttribute('lang');title.dir=artist.dir='auto';
   title.innerHTML=before?prayer(before.key):teamLeaf(priority===3?'rsNext':key==='friday'?'rsFriday':'rsDhikr');
   artist.innerHTML=call?prayer(call.key):before?teamLeaf('rsFive'):key==='morning'||key==='evening'?teamLeaf('rs'+key):'';
   const time=doc.createElement('bdi');time.dir='ltr';time.textContent=clock.format(at,clock.zone);
   if(artist.textContent)artist.append(' · ');
   artist.append(time);
   if(progress)progress.hidden=true;
   get('[data-index]').setAttribute('role','timer');
  }else if(episode){
   title.lang='ru';title.dir=artist.dir='auto';
   title.textContent='Минута с Кораном';
   artist.textContent=[`Сура ${episode[0]} · аят ${episode[1]}`,'Чтение · Мишари аль-Афаси','Перевод смыслов · Эльмир Кулиев'][slot.stage];
   if(progress)progress.hidden=true;
  }else if(interlude){
   const call=rows.find(r=>r.key===key),before=rows.find(r=>'before-'+r.key.toLowerCase()===key);
   title.removeAttribute('lang');title.dir=artist.dir='auto';
   title.innerHTML=call||key==='tahajjud'?prayer(key):before?prayer(before.key):teamLeaf(key==='station'||key==='opening'?'radioTitle':key==='friday'?'rsFriday':'rsDhikr');
   if(call)artist.innerHTML=names(active.fallback?calls[0].slice(1):active.recording);
   else artist.innerHTML=teamLeaf(before?'rsFive':key==='station'||key==='opening'||key==='friday'||key==='tahajjud'?(active.presenter==='clear'?'hostClear':'hostWarm'):'rs'+key);
  }else{
   title.removeAttribute('lang');title.dir=artist.dir='auto';
   const shown=key==='local'?preview:queue[index];title.textContent=shown.title;artist.textContent=shown.artist;
  }
  const running=playing&&!active?.held;
  get('[data-action]').innerHTML=!running&&broadcast&&active?.held?uiLeaf('extraUi.continue'):teamLeaf(running?'hostStop':listener||broadcast?'rsListen':'rbListen');
  stream.setAttribute('aria-pressed',String(running));
  stream.querySelector('i').innerHTML=running?square:play;
  stream.disabled=!queue.length;
  if(!listener)get('[data-skip]').disabled=!!broadcast||!queue.length||playing&&active?.key!=='stream';
  notifyDock?.();
 }
 describe();
 const report=k=>{status.innerHTML=k?teamLeaf(k):'';};
 const button=k=>get('[data-track="'+k+'"]');
 function paint(k,on){
  if(!k)return;
  const b=button(k.startsWith('before-')?'before-maghrib':k);if(!b){panel.classList.toggle('is-playing',on);return;}b.setAttribute('aria-pressed',String(on));b.querySelector('i').innerHTML=on?square:play;
  panel.classList.toggle('is-playing',on);
 }
 function canContinue(job){
  return job&&active===job&&playing&&ready()&&!foregroundAudioBusyExcept(job)&&(!job.audio.ended||!!job.slot)&&!job.audio.error;
 }
 function syncControls(job,state){
  if(active!==job||!playing)return;
  media.update({status:state,title:get('[data-title]').textContent,artist:get('[data-artist]').textContent||teamText(teamMessage('radioTitle'))},{
   pause:()=>holdStream(job,'user'),stop:()=>{if(active===job)stop();},play:()=>continueStream(job,true)
  });
 }
 function holdStream(job,reason){
  if(active!==job||!playing||job.held==='user')return;
  job.held=reason;job.returnProbe=null;resetAudience(job);job.meter?.stop();win.clearTimeout(job.timer);
  if(reason==='user'){
   playbackSession.setIntent(false,{retainPlayback:true});
   if(!job.audio.paused)job.audio.pause();
  }
  setForegroundAudio(job,false);panel.classList.remove('is-playing');describe();syncControls(job,'paused');
  if(reason==='system')playbackSession.notifyPause();
 }
 function continueStream(job,explicit=false){
  if(!canContinue(job)||(!explicit&&job.held!=='system'))return;
  // iOS may have suspended the element without dispatching pause.
  // Never rewind an already playing programme on a duplicate Play.
  if(!job.held&&(!(job.slot||job.syncCall)||!explicit||!job.audio.paused&&!job.audio.ended))return;
  job.held=null;previous=now();
  playbackSession.setIntent(true,{reacquire:explicit});
  setForegroundAudio(job,true);if(active!==job)return;
  if(timeline){
   // Both Play and an authorized system resume can fall inside the live call.
   if(job.slot&&joinCurrentCall())return;
   job.reanchor=true;
   if(job.syncCall){
    if(!job.syncCall())return;
   }else{
    if(!job.slot||job.audio.ended){stop(true);return start('stream');}
    if(!align(job,0))return;
   }
  }
  describe();job.restart();
 }
 function stop(keepStream=false,identFinished=false,handoff=false){
  const job=active;active=null;
  if(networkWait){networkWait.cancel();networkWait=null;report();}
  if(waiting){waiting.release();waiting=null;}
  if(job?.key==='station'||!keepStream)reportIdent(identFinished?'finished':'idle');
  if(!keepStream){if(playing)Promise.resolve().then(()=>{if(!closed&&!playing&&!downlink)onIdle();});media.clear();playing=false;identPending=false;playbackSession.setIntent(false);}
  if(job){
   win.clearTimeout(job.timer);job.off?.();job.release?.();
   const a=job.audio;
   if(job.handoff&&a.playbackRate===1.015)try{a.playbackRate=1;}catch{}
   job.meter?.stop(false,handoff);
   a.onseeking=a.onvolumechange=a.onended=a.onpause=a.onerror=a.onplaying=a.onwaiting=a.ontimeupdate=a.onseeked=a.onloadedmetadata=null;
   if(!timeline&&job.key==='stream'&&!a.ended&&!job.restoring){
    if(Number.isFinite(a.currentTime)&&(!job.failed||a.currentTime>0))countMusic(job);
    offset=job.position;
   }
   // A completed live item is replaced synchronously on the same player.
   // An empty source/load in between can drop the background media session.
   if(!handoff||!job.slot||a!==player){
    try{a.pause();a.removeAttribute('src');a.load();}catch{}
   }
   setForegroundAudio(job,false);paint(job.key,false);
  }
  describe();
 }
 // Visibility alone is not a stop command. Only an already started
 // programme may continue through a lock, never an audition or idle alarm.
 function ready(){return !speech&&!closed&&allowed()&&(!panel.hidden||(broadcast&&playing))&&(!doc.hidden||playing);}
 // A preference persists across mounts. Arming playback still needs a gesture.
 function scheduleEnabled(){return scheduleChoice??(!!broadcast||scheduled);}
 function paintSchedule(){
  const checked=String(scheduleEnabled());
  if(toggle&&toggle.getAttribute('aria-checked')!==checked)toggle.setAttribute('aria-checked',checked);
 }
 function setSchedule(value){
  scheduled=value;previous=now();paintSchedule();
 }
 // Count played media only, never wall time while stopped or buffering.
 function countMusic(job){
  const pos=job.audio.currentTime;
  if(job.restoring||!Number.isFinite(pos)||job.audio.seeking)return;
  airSeconds+=Math.max(0,pos-job.position);
  job.position=pos;
 }
 function advance(failures=0,completed=false){
  const minimum=active?.slot?.until/1000||0;
  if(!queue.length)return;
  const afterSurah=completed&&queue[index]?.kind==='quran';
  stop(true,false,completed);index++;
  if(index>=queue.length){index=0;if(!timeline)queue=rotation();}
  part=offset=0;showProgress(0);
  const hourly=!timeline&&completed&&airSeconds>=3600;
  if(hourly||afterSurah&&identPending){
   const voice=host.voice(),stamp=now();
   const event=scheduled&&nextRadioEvent(clock,stamp,voice);
   // Defer the hourly station ID if a prayer or announcement is imminent.
   if(!event||event.at-stamp>10000){
    // A manual cue never restarts the hour. Coalesce nearby calls.
    const manual=identPending&&afterSurah;
    if(hourly)airSeconds=0;
    identPending=false;
    if(timeline&&['station','minute'].includes(livePoint(minimum,completed&&elapsed()-minimum<=handoffLimit)?.slot.key))return start('stream',false,0,{minimum,handoff:completed});
    if(voice!=='off'&&(manual||stamp-lastIdent>=60000)){
     lastIdent=stamp;
     return start('station',true,0,{minimum,handoff:!!timeline&&completed});
    }
    reportIdent('idle');
   }
  }
  start('stream',false,failures,{minimum,handoff:completed});
 }
 function prepareTrack(stamp,voice){
  if(timeline||!scheduled||!readings.length||offset>0||part>0)return;
  const event=nextRadioEvent(clock,stamp,voice);
  if(!event)return;
  const pos=fitTrack(queue,index,(event.at-stamp)/1000);
  if(pos===-1)return event;
  if(pos!==index)queue.splice(index,0,queue.splice(pos,1)[0]);
 }
 function waitForEvent(event){
  if(foregroundAudioBusy()){stop();return report('hostBusy');}
  if(waiting?.at===event.at&&waiting.key===event.key&&waiting.zone===clock.zone)return;
  waiting?.release();
  const token={...event,zone:clock.zone};
  const cancel=()=>{if(waiting===token)stop();};
  const off=registerPlayback(token,cancel);
  const release=subscribeAudioOwners(()=>{if(foregroundAudioBusy())cancel();});
  // Recalculate from the city instant each tick, including after timer throttling.
  const countdown=()=>{
   if(waiting!==token)return;
   const left=event.at-now();
   if(left<=0){refresh();return;}
   const seconds=Math.ceil(left/1000);
   get('[data-index]').textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
   token.timer=win.setTimeout(countdown,left%1000||1000);
  };
  token.release=()=>{win.clearTimeout(token.timer);off();release();};
  playing=true;waiting=token;describe();report();countdown();
 }
 function waitForConnection(){
  stop(true);
  if(!ready()||foregroundAudioBusy()){stop();return;}
  const token={};
  const cancel=()=>{if(networkWait===token)stop();};
  const reconnect=()=>{
   if(networkWait!==token||win.navigator.onLine===false)return;
   if(!ready()||foregroundAudioBusy())return cancel();
   token.cancel();networkWait=null;report();
   // The online event may arrive before the first timer after suspension.
   if(!joinCurrentCall())start('stream');
  };
  const unregister=registerPlayback(token,cancel);
  const release=subscribeAudioOwners(()=>{if(foregroundAudioBusy())cancel();});
  token.cancel=()=>{unregister();release();win.removeEventListener('online',reconnect);};
  token.reconnect=reconnect;networkWait=token;
  win.addEventListener('online',reconnect);
  describe();report('rsOffline');
 }
 function start(key,automatic=false,failures=0,{retried=false,requested=false,minimum=0,handoff=false}={}){
  if(!ready()){stop();return;}
  if(key==='stream'&&active&&active.key!=='stream')stop();
  let point;
  if(key==='stream'&&timeline){
   minimum=advanceWindow(minimum);
   if(minimum===null){stop();return;}
   handoff=handoff&&elapsed()-minimum<=handoffLimit;
   point=livePoint(minimum,handoff);
   if(!point){stop();return;}
   index=point.slot.index;part=point.part;offset=point.seconds;
   key=point.slot.key;
   if(key!=='stream'){automatic=true;playing=true;}
   if(key==='station'||key==='minute'){lastIdent=now();identPending=false;if(key==='minute')reportIdent('idle');}
  }
  const row=day.find(r=>r.key===key),voice=host.voice(),song=key==='stream';
  if(song&&!queue.length)return;
  if(!row&&automatic&&voice==='off'&&key!=='minute')return;
  const presenter=key==='friday'||key==='opening'||key==='tahajjud'?'clear':(voice==='off'?'warm':voice);
  const pending=song&&!requested&&prepareTrack(now(),voice);
  if(pending)return waitForEvent(pending);
  const backup=row&&sources[row.id]?(key==='Fajr'?'./assets/audio/adhan-mansour-fajr.mp3':'./assets/audio/adhan-mansour.mp3'):null;
  const fallback=!!backup&&win.navigator.onLine===false;
  const clip=key==='station'?radioIdent(point?.slot,broadcast?.startedAt,queue[index],scheduled?clock?.zone:null):key;
  const episode=key==='minute'&&minuteReadings[point.slot.episode];
  const src=episode?[radioAudioRoot+presenter+'-minute.mp3',audioUrl(episode[2],'ar.alafasy',episode[0]),radioAudioRoot+'verse-'+episode[0]+'-'+episode[1]+'.mp3'][point.slot.stage]:key==='opening'?radioAudioRoot+'opening.mp3':fallback?backup:key==='local'?preview?.src:song?(queue[index].urls?.[part]||queue[index].src):row?.src||radioAudioRoot+presenter+'-'+clip+'.mp3';
  if(!src)return;
  if(automatic&&active&&!['stream','local','station','opening','minute'].includes(active.key)&&(!row||day.some(r=>r.key===active.key)))return;
  stop(automatic||song);host.stop();report();
  if(foregroundAudioBusy()){stop();return report('hostBusy');}
  if(song)playing=true;
  let job;
  try{
   // Keep the user-started media element for the entire programme on mobile.
   if(playing)playbackSession.setIntent(true);
   const audio=playing?(player??=createAudio()):createAudio();
   job=active={key,audio,handoff,automatic,presenter,fallback,slot:point?.slot,base:point?.base,position:point?.seconds??(song?offset:0),restoring:!!point||song&&offset>0,recording:row&&[row.id,row.ru,row.ar,row.en]};
   if(song&&point&&broadcast){
    job.meter=radioReading(audio,queue[index]);
    job.resumeMeter=()=>{
     if(job===active&&job.began&&!job.restoring&&!job.held&&!job.buffering)job.meter?.start();
    };
    audio.onseeking=()=>{if(active===job&&audio.seeking)job.meter?.stop(true);};
    audio.onseeked=()=>{if(active===job){resetAudience(job);job.resumeMeter();}};
    audio.onvolumechange=()=>{
     if(audio.muted||audio.volume===0){resetAudience(job);job.meter?.stop(true);}
     else job.resumeMeter();
    };
   }
   const end=()=>{if(active===job)stop();};
   const finish=event=>{
    if(active!==job||job.held==='user')return;
    // A queued event from the previous source can hit the new handler.
    if(event?.type==='ended'&&audio.ended===false)return;
    if(point&&interrupted())return holdStream(job,'system');
    if(song){
     if(!point)countMusic(job);
     if(part+1<(queue[index].urls?.length||1)){
      let next=0;
      if(point){
       const length=queue[index].verseSeconds?.[part]||audio.duration||audio.currentTime;
       if(!(Number.isFinite(length)&&length>0)){stop();return report('rsError');}
       parts.set(queue[index].urls[part],length);
       next=point.slot.from/1000+point.base+length;
      }
      stop(true,false,true);part++;offset=0;return start('stream',false,0,{minimum:next,handoff:true});
     }
     return advance(0,true);
    }
    const resume=automatic&&playing;
    // A city cue occupies only this listener's player. Rejoin by server time.
    stop(resume,key==='station'&&job.began,resume);if(resume)start('stream',false,0,{minimum:point?point.slot.until/1000:minimum,handoff:!!point||handoff});
   };
   // A quick Pause → Play can reject the old promise after a successful
   // restart on the very same element and job. Only the latest attempt owns it.
   let attempt=0;
   if(row&&automatic&&playing&&broadcast){
    let seconds=callLength(row,job.fallback),correctedAt=-1;
    job.reanchor=true;
    job.syncCall=(initial=false,afterWait=false)=>{
     if(active!==job||job.held)return false;
     const target=(now()-row.at)/1000;
     if(target<0||target>=seconds){finish();return false;}
     // A seek can cause waiting/playing again. Correct another stall only
     // after audible progress, but always honour the end of the call above.
     if(afterWait&&(audio.seeking||audio.currentTime<=correctedAt+.25))return true;
     // Set the default position before play() on iOS, then correct for
     // network delay when the new media becomes seekable.
     if(initial||Math.abs(audio.currentTime-target)>0.25){
      if(job.began)correctedAt=target;
      try{audio.currentTime=target;}catch{if(!initial){finish();return false;}}
     }
     return true;
    };
    audio.onloadedmetadata=()=>{
     if(active!==job)return;
     if(Number.isFinite(audio.duration)&&audio.duration>0)seconds=audio.duration;
     job.syncCall();
    };
    job.useBackup=()=>{seconds=callLength(row,true);return job.syncCall(true);};
   }
   const playAudio=onFailure=>{
    const token=++attempt;
    Promise.resolve(audio.play()).catch(error=>{if(token===attempt)onFailure(error);});
   };
   const fail=error=>{
    if(active!==job)return;
    if(job.held){if(audio.error)stop();return;}
    job.failed=true;
    // Preserve the verse even if the browser resets currentTime during a reload.
    if(song&&queue[index].kind==='quran'&&/^https?:/i.test(src)&&error?.name!=='NotAllowedError'){
     if(win.navigator.onLine===false)return waitForConnection();
     if(retried){stop();return report('rsError');}
     if(point||job.began||offset>0){
      stop(true);return start('stream',false,failures,{retried:true});
     }
    }
    if(backup&&!job.fallback&&!job.began&&error?.name!=='NotAllowedError'&&ready()){
     job.fallback=true;
     try{
      audio.src=backup;
      if(job.useBackup&&!job.useBackup())return;
      describe();watch();playAudio(fail);return;
     }catch{}
    }
    if(automatic&&playing&&error?.name!=='NotAllowedError'){stop(true);return start('stream',false,0,{minimum:point?point.slot.until/1000:0});}
    if(!point&&song&&error?.name!=='NotAllowedError'&&failures+1<(queue[index].kind==='quran'?Math.min(3,queue.length):queue.length))return advance(failures+1);
    stop();report('rsError');
   };
   const watch=()=>{if(active!==job||job.held)return;win.clearTimeout(job.timer);job.timer=win.setTimeout(fail,18000);};
   job.off=registerPlayback(job,end);
   job.release=subscribeAudioOwners(()=>{if(foregroundAudioBusyExcept(job))end();});
   const interrupted=()=>{try{return win.navigator.audioSession?.state==='interrupted';}catch{return false;}};
   // A hidden player can deliver its final timeupdate or pause first.
   // Only the actual media end qualifies, never an estimated slot boundary.
   const atHiddenEnd=()=>doc.hidden&&active===job&&point&&playing&&job.began&&
    !job.held&&!job.restoring&&!audio.error&&!audio.seeking&&!interrupted()&&
    (audio.ended||Number.isFinite(audio.duration)&&audio.duration>0&&audio.currentTime>=audio.duration);
   // A suspended document can miss both the final timeupdate and ended.
   // Consult the media element, never the broadcast clock, before advancing.
   job.finishIfEnded=()=>{
    if(active!==job||(!point&&!job.syncCall)||!playing||!job.began||job.held==='user'||job.restoring||
       !audio.ended||audio.error||audio.seeking||interrupted())return false;
    finish();return true;
   };
   audio.onpause=()=>{
    if(active!==job||!audio.paused||audio.error||job.held)return;
    if(atHiddenEnd())return finish();
    if(audio.ended)return;
    // The new live source may be suspended before its first playing event.
    if(playing&&(job.began||point||job.syncCall)&&(interrupted()||doc.hidden&&win.navigator.standalone===true))holdStream(job,'system');
    else end();
   };
   audio.onended=finish;audio.onerror=fail;
   job.restart=()=>{
    const failed=()=>{if(active===job&&!job.held){stop();report('rsError');}};
    try{watch();playAudio(failed);}catch{failed();}
   };
   audio.onplaying=()=>{if(active===job){
    if(job.held==='user'){if(!audio.paused)audio.pause();return;}
    if(playing){
     if(job.held){
      job.held=null;previous=now();
      if(timeline){
       // iOS can resume the element before notifying the audio session.
       if(job.slot&&joinCurrentCall())return;
       job.reanchor=true;
       if(!job.slot&&!job.syncCall){stop(true);return start('stream');}
      }
      setForegroundAudio(job,true);if(active!==job)return;describe();
     }
     if(job.syncCall){
      // A seek can emit playing again. Do not chase buffer latency forever.
      if((job.reanchor||job.buffering)&&!job.syncCall(false,!job.reanchor))return;
      job.reanchor=false;
     }
     if(point&&!align(job,0.35))return;
     playbackSession.notifyPlaying();syncControls(job,'playing');
    }
    if(!job.began||job.buffering)resetAudience(job);
    if(key==='station')reportIdent('playing');job.began=true;job.buffering=false;job.resumeMeter?.();win.clearTimeout(job.timer);panel.classList.add('is-playing');notifyDock?.();}};
   if(point){
    audio.onloadedmetadata=()=>{if(active===job)align(job,0.08,true);};
    audio.ontimeupdate=()=>{
     if(atHiddenEnd())return finish();
     if(active===job)job.meter?.progress();
     if(active===job&&song&&!job.restoring)showProgress((point.base+audio.currentTime)/queue[index].duration);
    };
   }else if(song){
    audio.onloadedmetadata=()=>{
     if(active!==job||!job.restoring)return;
     try{
      if(!(offset<audio.duration))return fail();
      audio.currentTime=offset;
      job.restoring=false;
     }catch{fail();}
    };
    audio.onseeked=()=>{if(active===job)job.position=audio.currentTime;};
    audio.ontimeupdate=()=>{if(active===job&&!job.restoring&&audio.duration>0){countMusic(job);showProgress((part+audio.currentTime/audio.duration)/(queue[index].urls?.length||1));}};
   }
   if(key==='station')reportIdent('loading');
   audio.onwaiting=()=>{
    if(active!==job)return;
    job.buffering=true;job.meter?.stop();
    if(key==='station')reportIdent('loading');
    panel.classList.remove('is-playing');notifyDock?.();watch();
   };watch();audio.src=src;
   // A reused player may still expose the previous file's end before
   // metadata arrives, including when switching to a manual station ID.
   if(job.syncCall){
    if(!job.syncCall(true))return;
   }else if(point?.seconds>0||playing&&(handoff||!job.restoring)&&audio.currentTime>0){
    try{audio.currentTime=point?.seconds??0;}catch{}
   }
   setForegroundAudio(job,true);if(active!==job)return;
   paint(key,true);describe();panel.classList.remove('is-playing');
   // The previous media handlers point at the outgoing job until playing.
   // Keep OS control of the live station through the whole source switch.
   if(point||job.syncCall)syncControls(job,'loading');
   playAudio(fail);
  }catch{if(!job||active===job){stop();report('rsError');}}
 }
 // Re-entering the station rejoins the same instant, even after Stop.
 function joinCurrentCall(){
  if(!broadcast||!scheduled||scheduleChoice===false)return false;
  const stamp=now();
  const call=day.find(row=>!(clock.nativeAdhan&&row.regular)&&callInProgress(row,stamp,win.navigator.onLine===false));
  if(!call)return false;
  playing=true;
  return startCall(call.key,call.at);
 }
 // Both the app reminder and the radio timer can arrive first.
 // Only the active programme can take ownership from the ordinary reminder.
 function handleAdhan({key,at}){
  if(lastCall?.key===key&&lastCall.at===at)return true;
  if(!broadcast||!playing||active?.held||!scheduled||!ready()||
     !callInProgress(day.find(row=>row.key===key&&row.at===at&&!(clock.nativeAdhan&&row.regular)),now(),win.navigator.onLine===false))return false;
  return startCall(key,at);
 }
 function startCall(key,at){
  start(key,true);
  if(active?.key!==key)return false;
  lastCall={key,at};
  try{win.localStorage.setItem('salah:radio-day:'+key,String(at));}catch{}
  return true;
 }
 // On iOS an apparently playing audio element can stop decoding during
 // suspension. Check the media clock before each programme correction.
 // A seek made by align() is not proof of playback.
 function checkReturn(job,stamp){
  const probe=job.returnProbe,a=job.audio;
  if(!probe||doc.hidden)return false;
  if(job.held||a.error||a.ended||a.muted||a.volume===0||foregroundAudioBusyExcept(job)){
   job.returnProbe=null;return false;
  }
  try{if(win.navigator.audioSession?.state==='interrupted')return true;}catch{}
  if(job.began&&!job.restoring&&!a.paused&&!a.seeking&&!job.buffering&&a.currentTime>probe.position+.08){
   job.returnProbe=null;return false;
  }
  // Don't chase the timeline with repeated seeks while waiting for
  // actual audio. A fresh source is tried once, at the live position.
  if(stamp<probe.deadline)return true;
  job.returnProbe=null;
  if(probe.restarted){
   stop();report('rsError');return true;
  }
  if(win.navigator.onLine===false){waitForConnection();return true;}
  stop(true);start('stream',false,0,{retried:true});
  if(active?.slot&&active.key==='stream'&&!active.held){
   active.returnProbe={position:active.position,deadline:stamp+12000,restarted:true};
  }
  return true;
 }
 function refresh(){
  if(!ready()){previous=null;if(active||waiting||networkWait)stop();return;}
  if(active?.held){
   previous=null;
   // The final pause may arrive just before ended becomes true. Treat
   // only a confirmed end as completion and never override user intent.
   if(active.held==='system'&&!foregroundAudioBusyExcept(active))active.finishIfEnded?.();
   return;
  }
  const stamp=now();clock=readClock()||{};day=radioDay(clock,choices);
  canSchedule=day.some(r=>Number.isFinite(r.at));
  if(broadcast&&playing&&canSchedule&&scheduleChoice!==false&&!scheduled)setSchedule(true);
  if(toggle&&toggle.disabled===canSchedule)toggle.disabled=!canSchedule;
  const next=day.flatMap(r=>[r,{...r,at:r.next}]).filter(r=>Number.isFinite(r.at)&&r.at>=stamp).sort((a,b)=>a.at-b.at)[0];
  const sig=JSON.stringify([!!broadcast,!!clock.nativeAdhan,clock.city,clock.zone,day.map(r=>[r.at,r.next,r.regular]),next?.key,next?.at]);
  if(!listener&&signature!==sig){
   signature=sig;
   const time=at=>Number.isFinite(at)?clock.format(at,clock.zone):'—';
   get('[data-city]').textContent=clock.city||'';
   get('[data-next]').innerHTML=next?prayer(next.key):teamLeaf('rsNone');
   get('.rs-hero time').textContent=next?time(next.at):'';
   for(const r of day){
    const b=button(r.key);b.querySelector('time').textContent=time(r.at);
    b.classList.toggle('is-next',next?.key===r.key&&next.at===r.at);
   }
   get('[data-regular]').hidden=!broadcast||clock.nativeAdhan||!day.some(r=>r.regular);
  }
  const id=JSON.stringify([clock.city,clock.zone,clock.place]);
  if(city!==id){
   if(city!==null&&active?.automatic&&!active.slot){
    const rejoin=!!timeline&&playing;
    stop(rejoin);if(rejoin)start('stream');
   }
   city=id;previous=null;
  }
  const event=scheduled&&(!broadcast||playing)&&dueEvent(clock,previous,stamp,!!broadcast&&playing,day,win.navigator.onLine===false),due=event?.key;previous=stamp;
  if(!due){
   // A suspended document can miss online. Reuse the pending request
   // and its ownership checks, without fetching or starting a new timer.
   if(networkWait&&!doc.hidden&&win.navigator.onLine===true)return networkWait.reconnect();
   if(timeline&&!playing&&!active)showLive();
   if(active?.finishIfEnded?.())return;
   if(active?.returnProbe&&checkReturn(active,stamp))return;
   if(active?.slot&&active.began&&!active.audio.paused&&!active.audio.ended)align(active,1.5);
   if(waiting&&playing&&!active)start('stream');
   return;
  }
  // Local preview can wait for a gap. On air a long reading must not
  // silently swallow the listener's scheduled announcement.
  if(!broadcast&&active?.key==='stream'&&queue[index]?.kind==='quran'&&event.priority<3)return;
  if(event.priority===3&&broadcast&&playing){handleAdhan(event);return;}
  if(event.priority<3&&host.voice()==='off')return;
  const seen='salah:radio-day:'+due;
  try{if(win.localStorage.getItem(seen)===String(event.at))return;win.localStorage.setItem(seen,String(event.at));}catch{}
  start(due,true);
 }
 function click(e){
  const b=e.target.closest('button');
  if(!b||!panel.isConnected||doc.hidden||!ready()||(listener&&b!==stream))return;
  if(b.hasAttribute('data-rs-preview')&&!listener&&!broadcast&&!b.disabled){
   if(active?.key==='local'&&preview===featured)return stop();
   preview=featured;start('local');return;
  }
  if(!broadcast&&b.hasAttribute('data-audition-local')&&!listener&&!b.disabled){
   const item=library[Number(b.dataset.auditionLocal)];
   if(!item)return;
   if(active?.key==='local'&&preview===item){stop();return;}
   preview=item;start('local');return;
  }
  if(b===toggle&&canSchedule){
   scheduleChoice=!scheduleEnabled();
   try{win.localStorage.setItem(scheduleKey,scheduleChoice?'on':'off');}catch{}
   setSchedule(scheduleChoice);
   if(!scheduled&&waiting&&playing){start('stream');return;}
   if(!scheduled&&active?.automatic&&!['opening','station','minute'].includes(active.key)){const resume=playing&&!active.held;stop(resume);if(resume)start('stream');}if(!networkWait)report();return;
  }
  if(b.hasAttribute('data-skip')){if(broadcast)return;if(!playing&&scheduleChoice!==false&&canSchedule)setSchedule(true);advance();return;}
  if(!broadcast&&b.hasAttribute('data-vocal')&&readings.length&&!b.disabled){
   if(scheduleChoice!==false&&canSchedule)setSchedule(true);
   stop();offset=part=0;showProgress(0);
   const at=queue.indexOf(featured);
   if(at>=0)queue.splice(at,1);
   index=Math.min(index,queue.length);
   queue.splice(index,0,featured);start('stream',false,0,{requested:true});return;
  }
  if(b===stream){
   if(active?.held)return continueStream(active,true);
   if(playing){stop();setSchedule(false);return;}
   if(broadcast){onListen();refresh();}
   if(scheduleChoice!==false&&canSchedule)setSchedule(true);
   if(joinCurrentCall())return;
   start('stream');return;
  }
  const key=b.dataset.track;
  if(key==='before-maghrib'&&active?.key.startsWith('before-')){stop();return;}
  if(key){if(active?.key===key)stop();else start(key);}
 }
 function setProgram(list){
  draft=list;
  if(!broadcast)resetProgram(list);
 }
 function replaceTail(state){
  if(!state||!broadcast||state.id!==broadcast.id||state.startedAt!==broadcast.startedAt||
     !timeline||broadcast.vocals.length||state.vocals.length||!!state.continuous!==!!broadcast.continuous)return false;
  const point=timeline(state.elapsed);
  if(!point)return false;
  const last=Math.max(point.index,active?.slot?.index??0);
  for(let i=0;i<=last;i++){
   const a=queue[i],b=state.tracks[i];
   if(!a||!b||a.surah!==b.surah||a.reciter!==b.reciter||a.duration!==b.duration||a.src!==b.src)return false;
  }
  broadcast=state;readings=state.tracks;queue=rotation();
  timeline=buildTimeline();
  if(active?.slot)active.slot=timeline(active.slot.from/1000);
  syncBroadcast(state.id,state.elapsed);
  describe();onProgramme?.();return true;
 }
 // Only for a previously started show. A detached player has no clickable
 // stream button and must rejoin at the current clock position directly.
 function rejoinLive(){
  playing=true;
  if(!ready()){stop();return;}
  if(scheduleChoice!==false&&canSchedule)setSchedule(true);
  start('stream');
 }
 function setBroadcast(state,monitor=false,revised=false){
  if(revised&&replaceTail(state))return;
  if(revised&&state?.continuous&&broadcast?.continuous&&state.id===broadcast.id&&
    state.startedAt>broadcast.startedAt&&active?.automatic&&!active.slot){
   // A local adhan or reminder outlives the old programme. Replace only
   // the clock and upcoming readings; the cue owns the audio until ended.
   broadcast=state;readings=state.tracks;queue=rotation();parts.clear();
   timeline=buildTimeline();
   origin=now()-state.elapsed*1000;index=part=offset=0;
   onProgramme?.();return;
  }
  if(!revised&&state?.id===broadcast?.id){if(state)syncBroadcast(state.id,state.elapsed);return;}
  const rejoining=revised&&playing&&!active?.held&&state&&state.id===broadcast?.id;
  const resume=monitor||playing&&!active?.held;
  ++loadToken;
  broadcast=state;
  timeline=null;parts.clear();
  if(!listener)get('.rs-file').hidden=!!state;
  libraryPanel.hidden=!!state||!library.length;
  resetProgram(state?state.tracks:draft);
  setSchedule(false);
  if(!state){onProgramme?.();return;}
  timeline=buildTimeline();
  syncBroadcast(state.id,state.elapsed);onProgramme?.();
  if(rejoining)rejoinLive();
  else if(resume&&ready())stream.click();
 }
 function resetProgram(list){
  stop();readings=list;cycle=0;queue=rotation();
  lastIdent=-Infinity;index=part=offset=airSeconds=0;showProgress(0);
  describe();report();
 }
 function releaseFiles(files){for(const item of files)win.URL.revokeObjectURL(item.src);}
 function updateSelection(e){
  if(broadcast||!e.target.hasAttribute('data-include-local')||listener||!ready()||active||waiting||networkWait)return;
  const item=library[Number(e.target.dataset.includeLocal)];if(!item)return;
  item.enabled=e.target.checked;
  personal=library.filter(t=>t.enabled);
  setProgram(readings);
 }
 function choose(){
  const files=Array.from(file.files||[]);file.value='';
  if(broadcast||listener||!ready()||!files.length)return;
  const token=++loadToken;
  if(files.some(f=>!f.type.startsWith('audio/')))return report('rsError');
  if(files.length===1&&files[0].size===personalAlbum.size){
   unpackAlbum(files[0],win.crypto).then(tracks=>{
    if(token!==loadToken||!ready())return;
    if(!tracks)return report('rsError');
    install(files,tracks);
   }).catch(()=>{if(token===loadToken&&ready())report('rsError');});
   return;
  }
  install(files);
 }
 function install(files,tracks=null){
  const list=[];
  try{
   if(tracks)for(const {file:audio,...track} of tracks)list.push({...track,src:win.URL.createObjectURL(audio)});
   else for(const f of files)list.push({src:win.URL.createObjectURL(f),title:f.name,artist:''});
  }catch{releaseFiles(list);return report('rsError');}
  stop();releaseFiles(library.length?library:personal);
  preview=null;library=tracks?list:[];
  personal=tracks?list.filter(t=>t.enabled):list;
  paintPersonalList(libraryPanel,library,{personal:teamLeaf('rsPersonal'),program:teamLeaf('program'),programText:teamText(teamMessage('program'))});
  setProgram(readings);
 }
 const visibility=()=>{if(!playing)previous=null;refresh();};
 let away=doc.hidden;
 const lifecycle=()=>{
  const returning=!doc.hidden&&away&&playing&&broadcast&&active?.slot&&active.key==='stream'&&!active.held?active:null;
  if(doc.hidden){away=true;if(active)active.returnProbe=null;}
  else if(away){
   away=false;
   // A local call has no programme slot. Recheck its own time window
   // once on return, including when both pause and ended were missed.
   if(active?.syncCall&&active.began&&!active.held&&canContinue(active)){
    active.syncCall();
   }
   if(returning){
    active.returnProbe={position:active.audio.currentTime,deadline:now()+3000,restarted:false};
    if(active.began&&!active.audio.paused&&!active.audio.ended)align(active,1.5);
   }
  }
  visibility();
  // align() or a missed end can replace the source on the foreground edge.
  // Keep the new load under observation, allowing the same startup grace as a retry.
  if(returning&&active&&active!==returning&&playing&&broadcast&&active.slot&&
     active.key==='stream'&&!active.held&&!active.returnProbe){
   active.returnProbe={position:active.position,deadline:now()+12000,restarted:false};
  }
 };
 libraryPanel.addEventListener('change',updateSelection);
 panel.addEventListener('click',click);file?.addEventListener('change',choose);
 const pageHidden=()=>{away=true;};
 doc.addEventListener('visibilitychange',lifecycle);
 win.addEventListener('pagehide',pageHidden);win.addEventListener('pageshow',lifecycle);
 const detach=listener?()=>{}:pickers(panel,choices,key=>{if(active?.key===key&&!active.automatic)stop();day=radioDay(clock,choices);});
 paintSchedule();refresh();const timer=win.setInterval(()=>{refresh();if(!doc.hidden&&timeline)onProgramme?.();},2000);
 function resetAudience(job){
  job.audiencePosition=job.audio.currentTime;
  job.advancedAt=-Infinity;
 }
 function audible(id){
  const job=active,a=job?.audio;
  if(!playing||!broadcast||broadcast.id!==id||!job?.began)return false;
  if(job.held||job.restoring||job.buffering||a.paused||a.ended||a.muted||a.volume===0||a.error||a.seeking||!Number.isFinite(a.currentTime)){
   resetAudience(job);return false;
  }
  // An initial live offset isn't playback. A visibility event and the dock
  // can read the same media frame before currentTime advances again.
  const at=now();
  if(a.currentTime>job.audiencePosition)job.advancedAt=at;
  else if(a.currentTime<job.audiencePosition)job.advancedAt=-Infinity;
  job.audiencePosition=a.currentTime;
  return at>=job.advancedAt&&at-job.advancedAt<750;
 }
 return {setProgram,setBroadcast,syncBroadcast,handleAdhan,
  canPark:()=>!!broadcast&&!closed&&(!!downlink||playing&&!speech),
  stopListening(){stop();},
  toggleListening(){
   if(downlink){downlink.toggle();notifyDock?.();return;}
   if(!playing||!broadcast||!active||!ready())return;
   if(active.held)continueStream(active,true);else holdStream(active,'user');
  },
  watchDock(fn){
   notifyDock=fn;fn();
   return ()=>{if(notifyDock===fn)notifyDock=null;};
  },
  dockState(){
   if(downlink)return {title:teamText(teamMessage('studioLive')),artist:'',paused:downlink.paused(),canToggle:true,sounding:!downlink.paused()};
   const lang=doc.documentElement.lang.split('-')[0];
   const artist=get('[data-artist]'),localized=artist.querySelector(lang==='ru'?'[data-ru]':lang==='ar'?'[data-ar]':'[data-en]');
   return {title:get('[data-title]').textContent,artist:(localized||artist).textContent,
    adhan:day?.some(row=>row.key===active?.key),offline:!!networkWait,
    paused:!!active?.held,canToggle:!!active,sounding:panel.classList.contains('is-playing')};
  },
  voice:()=>host.voice(),listening:()=>playing&&!active?.held,audible,
  queueIdent(id){
   if(broadcast?.id!==id||!playing||active?.held||!ready()||['station','minute'].includes(active?.key)||host.voice()==='off'||now()-lastIdent<10000)return;
   identPending=true;reportIdent('queued');
  },
  identPending:()=>identPending,
  onIdentChange(fn){
   identListener=fn;
   return ()=>{if(identListener===fn)identListener=null;};
  },
  holdSpeech(receiver=null){
   downlink=receiver;
   const resume=playing&&!active?.held;stop();host.stop();speech=true;panel.classList.add('rs-speaking');return resume;
  },
  releaseSpeech(resume){
   const remote=downlink;
   speech=false;downlink=null;panel.classList.remove('rs-speaking');previous=null;
   // The speech channel may finish with the programme panel detached.
   // Return directly to the live position, without clicking a hidden button.
   if(remote){
    if(resume&&!remote.paused()&&broadcast&&!closed){
     rejoinLive();
    }
    if(!playing&&!closed)Promise.resolve().then(()=>{if(!closed&&!playing&&!downlink)onIdle();});
    notifyDock?.();
   }else if(resume&&ready()&&broadcast)stream.click();
  },
  programme(){
   // Follow the shared clock even if this device is paused or just monitoring.
   const slot=timeline?.(elapsed());
   return {tracks:readings,live:!!broadcast,episode:broadcast?.episode,minuteAt:minuteLength(broadcast?.episode)?broadcast.dayUntil-minuteLength(broadcast.episode):null,startedAt:broadcast?.startedAt,hours:broadcast?.continuous?windowLength()/3600000:broadcast?.hours,current:slot?.key==='stream'?queue[slot.index]:null};
  },
  readings:()=>draft,vocals:()=>[featured],tab(key){panel.hidden=key!=='air';visibility();},dispose(){
  notifyDock=null;closed=true;identListener=null;detach();stop();playbackSession.destroy();win.clearInterval(timer);libraryPanel.removeEventListener('change',updateSelection);releaseFiles(library.length?library:personal);library=[];personal=[];queue=[];
  win.removeEventListener('pagehide',pageHidden);win.removeEventListener('pageshow',lifecycle);
  doc.removeEventListener('visibilitychange',lifecycle);panel.removeEventListener('click',click);file?.removeEventListener('change',choose);panel.remove();
 }};
}
