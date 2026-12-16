import{registerPlayback}from './media-playback-focus.js';
import{foregroundAudioBusy,setForegroundAudio,subscribeAudioOwners,foregroundAudioBusyExcept}from './audio-focus.js';
import{teamLeaf}from './team-ui.js';
import{uiLeaf}from './ui.js';
import{normalizeReminders}from './reminder-events.js';

export const calls=[
 ['Fajr','mansour-fajr','Мансур аз-Захрани','منصور الزهراني','Mansour Al-Zahrani'],
 ['Dhuhr','nafees','Ахмад ан-Нафис','أحمد النفيس','Ahmad Al-Nafees'],
 ['Asr','qatami','Насир аль-Катами','ناصر القطامي','Nasser Al-Qatami'],
 ['Maghrib','mulla','Али Ахмад Мулла','علي أحمد ملا','Ali Ahmad Mulla'],
 ['Isha','saad','Мухаммад Рамадан Саад','محمد رمضان سعد','Muhammad Ramadan Saad']
];
// Pinned unmodified recordings for Islamic app use. No copies in the app archive.
const sources=Object.freeze({
  "saad": "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Muhammad_Ramadan_Saad_-_Al_Haram_Al_Maki_(%D9%85%D8%AD%D9%85%D8%AF_%D8%B1%D9%85%D8%B6%D8%A7%D9%86_%D8%B3%D8%B9%D8%AF_-_%D8%A7%D9%84%D8%AD%D8%B1%D9%85_%D8%A7%D9%84%D9%85%D9%83%D9%8A).mp3",
  "nafees": "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Ahmad_Al_Nafees_(%D8%A3%D8%AD%D9%85%D8%AF_%D8%A7%D9%84%D9%86%D9%81%D9%8A%D8%B3).mp3",
  "mulla": "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Ali_Ibn_Ahmad_Mala_HQ.mp3",
  "qatami": "https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/Nasser_Al_Qatami_1_-_Saudi_Arabia_(%D9%86%D8%A7%D8%B5%D8%B1_%D8%A7%D9%84%D9%82%D8%B7%D8%A7%D9%85%D9%8A_-_%D8%A7%D9%84%D9%85%D9%85%D9%84%D9%83%D8%A9_%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9_%D8%A7%D9%84%D8%B3%D8%B9%D9%88%D8%AF%D9%8A%D8%A9).mp3"
});
export function radioDay({times,tomorrow,reminders}={}){
 const p=normalizeReminders(reminders);
 const rows=calls.map(([key,id,ru,ar,en])=>({
  key,id,ru,ar,en,at:times?.[key],next:tomorrow?.[key],
  regular:p.enabled&&p.prayers[key].adhan,
  src:sources[id]||'./assets/audio/adhan-'+id+'.mp3'
 }));
 return rows;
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
export function dueEvent(clock,prev,now){
 if(!Number.isFinite(prev)||now<=prev||now-prev>15000)return;
 const events=[];
 for(const [date,times] of [[clock.yesterdayDate,clock.yesterday],[clock.date,clock.times],[clock.tomorrowDate,clock.tomorrow]]){
  if(!times)continue;
  for(const e of radioEvents(radioDay({times,reminders:clock.reminders}),date))
   if(prev<e.at&&e.at<=now)events.push(e);
 }
 return events.sort((a,b)=>b.priority-a.priority||a.at-b.at)[0];
}

export function mountRadioStation(root,{allowed,readClock,host,createAudio=()=>new Audio(),now=Date.now}){
 const doc=root.ownerDocument,win=doc.defaultView,panel=doc.createElement('section');
 panel.className='radio-station';
 const prayer=key=>uiLeaf('home.'+key.toLowerCase());
 const play='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 5.7Q8 4 9.6 5l10 6q1.6 1 0 2l-10 6Q8 20 8 18.3Z"/></svg>';
 const square='<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
 const mark='<i class="rs-play">'+play+'</i>';
 const rows=radioDay();
 panel.innerHTML='<div class="rs-dial"><div class="rs-sky"><div class="rs-caption">'+teamLeaf('rsNext')+'<bdi data-city></bdi></div><div class="rs-hero"><strong data-next></strong><time dir="ltr"></time></div><div class="rs-meter" aria-hidden="true">'+Array.from({length:57},(_,i)=>'<i style="--h:'+(2+Math.round(13*Math.abs(Math.sin(i*.47)*Math.cos(i*.19))))+'px;--delay:-'+i*53+'ms"></i>').join('')+'</div></div>'+
 '<div class="rs-list">'+rows.map(r=>'<button type="button" data-track="'+r.key+'" aria-pressed="false"><time dir="ltr">—</time><span>'+prayer(r.key)+'<small><bdi data-ru>'+r.ru+'</bdi><bdi data-ar>'+r.ar+'</bdi><bdi data-en>'+r.en+'</bdi></small></span>'+mark+'</button>').join('')+'</div></div>'+
 '<div class="rs-controls"><button type="button" role="switch" aria-checked="false" data-auto>'+teamLeaf('rsAuto')+'<i></i></button><small>'+teamLeaf('rsInfo')+'</small><small data-regular hidden>'+teamLeaf('rsRegular')+'</small><strong>'+teamLeaf('rsDhikr')+'</strong><div class="rs-reminders">'+['morning','evening'].map(k=>'<button type="button" data-track="'+k+'" aria-pressed="false">'+mark+teamLeaf('rs'+k)+'</button>').join('')+'</div></div>'+
 '<div class="rs-file"><small>'+teamLeaf('rsLocal')+'</small><label>'+teamLeaf('rsPick')+'<input type="file" accept="audio/*" multiple></label></div><div class="rs-status" role="status"></div>';
 root.querySelector('.radio-pages').before(panel);
 const speaker=root.querySelector('.radio-host');
 if(speaker)panel.querySelector('.rs-file').before(speaker);
 const get=s=>panel.querySelector(s),toggle=get('[data-auto]'),file=get('input'),status=get('.rs-status');
 let scheduled=false,previous=null,city=null,closed=false,active=null,signature='',clock,day;
 panel.insertAdjacentHTML('afterbegin','<section class="rs-stream"><div class="rs-station-brand"><strong data-format>'+teamLeaf('radioTitle')+'</strong><span data-index dir="ltr"></span></div>'+
  '<div class="rs-song"><button type="button" data-track="stream" aria-pressed="false">'+mark+'<span data-action></span></button><div><bdi lang="ar" dir="rtl" data-title></bdi><small dir="ltr" data-artist></small></div><button type="button" data-skip><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 5v14l11-7zM17 5h2v14h-2z"/></svg><span>'+teamLeaf('rsSkip')+'</span></button></div>'+
  '<progress value="0" max="1" aria-hidden="true"></progress><small>'+teamLeaf('rsFlow')+'</small></section>');
 get('.rs-controls strong').insertAdjacentHTML('beforebegin','<div class="rs-reminders rs-preview">'+['before-maghrib','friday'].map((k,i)=>'<button type="button" data-track="'+k+'" aria-pressed="false">'+mark+teamLeaf(i?'rsFriday':'rsFive')+'</button>').join('')+'</div>');
 let nasheeds=[];
 const stream=get('[data-track="stream"]');
 let index=0,offset=0,airSeconds=0,playing=false,automaticChosen=false,player=null;
 function describe(){
  const key=active?.key,interlude=key&&key!=='stream'&&key!=='local';
  const title=get('[data-title]'),artist=get('[data-artist]');
  get('.rs-stream').hidden=!nasheeds.length&&!interlude;
  if(!nasheeds.length&&!interlude)return;
  get('[data-format]').innerHTML=teamLeaf('radioTitle');
  get('[data-index]').textContent=interlude?'':(index+1)+' / '+nasheeds.length;
  get('progress').hidden=Boolean(interlude);
  if(interlude){
   const call=rows.find(r=>r.key===key),before=rows.find(r=>'before-'+r.key.toLowerCase()===key);
   title.removeAttribute('lang');title.dir=artist.dir='auto';
   title.innerHTML=call?prayer(key):before?prayer(before.key):teamLeaf(key==='station'?'radioTitle':key==='friday'?'rsFriday':'rsDhikr');
   if(call)artist.innerHTML=button(active.fallback?'Fajr':key).querySelector('small').innerHTML;
   else artist.innerHTML=teamLeaf(before?'rsFive':key==='station'||key==='friday'?(active.presenter==='clear'?'hostClear':'hostWarm'):'rs'+key);
  }else{
   title.removeAttribute('lang');title.dir=artist.dir='auto';
   title.textContent=nasheeds[index].title;artist.textContent=nasheeds[index].artist;
  }
  get('[data-action]').innerHTML=teamLeaf(playing?'hostStop':'rsListen');
  stream.setAttribute('aria-pressed',String(playing));
  stream.querySelector('i').innerHTML=playing?square:play;
  stream.disabled=!nasheeds.length;
  get('[data-skip]').disabled=!nasheeds.length||playing&&active?.key!=='stream';
 }
 describe();
 const report=k=>{status.innerHTML=k?teamLeaf(k):'';};
 const button=k=>get('[data-track="'+k+'"]');
 function paint(k,on){
  if(!k)return;
  const b=button(k.startsWith('before-')?'before-maghrib':k);if(!b){panel.classList.toggle('is-playing',on);return;}b.setAttribute('aria-pressed',String(on));b.querySelector('i').innerHTML=on?square:play;
  panel.classList.toggle('is-playing',on);
 }
 function stop(keepStream=false){
  const job=active;active=null;
  if(!keepStream)playing=false;
  if(job){
   win.clearTimeout(job.timer);job.off?.();job.release?.();
   const a=job.audio;
   a.onended=a.onpause=a.onerror=a.onplaying=a.onwaiting=a.ontimeupdate=a.onseeked=a.onloadedmetadata=null;
   if(job.key==='stream'&&Number.isFinite(a.currentTime)&&!a.ended){countMusic(job);offset=a.currentTime;}
   try{a.pause();a.removeAttribute('src');a.load();}catch{}
   setForegroundAudio(job,false);paint(job.key,false);
  }
  describe();
 }
 function ready(){return !closed&&allowed()&&!doc.hidden&&!panel.hidden;}
 function setSchedule(value){
  scheduled=value;previous=now();toggle.setAttribute('aria-checked',String(scheduled));
 }
 // Count played media only, never wall time while stopped or buffering.
 function countMusic(job){
  const pos=job.audio.currentTime;
  if(!Number.isFinite(pos)||job.audio.seeking)return;
  airSeconds+=Math.max(0,pos-job.position);
  job.position=pos;
 }
 function advance(failures=0,completed=false){
  if(!nasheeds.length)return;
  stop(true);index=(index+1)%nasheeds.length;offset=0;get('progress').value=0;
  if(completed&&airSeconds>=3600){
   airSeconds=0;
   if(host.voice()!=='off')return start('station',true);
  }
  start('stream',false,failures);
 }
 function start(key,automatic=false,failures=0){
  if(!ready()){stop();return;}
  const row=day.find(r=>r.key===key),voice=host.voice(),song=key==='stream';
  if(song&&!nasheeds.length)return;
  if(!row&&automatic&&voice==='off')return;
  const presenter=key==='friday'?'clear':(voice==='off'?'warm':voice);
  const src=song?nasheeds[index].src:row?.src||'./assets/radio-host/'+presenter+'-'+key+'.mp3';
  if(!src)return;
  if(automatic&&active&&!['stream','local','station'].includes(active.key)&&(!row||day.some(r=>r.key===active.key)))return;
  stop(automatic||song);host.stop();report();
  if(foregroundAudioBusy()){stop();return report('hostBusy');}
  if(song)playing=true;
  let job;
  try{
   // Keep the user-started media element for the entire programme on mobile.
   const audio=playing?(player??=createAudio()):createAudio();
   job=active={key,audio,automatic,presenter,position:offset};
   const end=()=>{if(active===job)stop();};
   const finish=()=>{
    if(active!==job)return;
    if(song){countMusic(job);return advance(0,true);}
    const resume=automatic&&playing;
    stop(resume);if(resume)start('stream');
   };
   const fail=error=>{
    if(active!==job)return;
    if(row&&sources[row.id]&&!job.fallback&&!job.began&&error?.name!=='NotAllowedError'&&ready()){
     job.fallback=true;
     try{
      audio.src='./assets/audio/adhan-mansour.mp3';
      describe();watch();Promise.resolve(audio.play()).catch(fail);return;
     }catch{}
    }
    if(key==='station'&&playing){stop(true);return start('stream');}
    if(song&&error?.name!=='NotAllowedError'&&failures+1<nasheeds.length)return advance(failures+1);
    stop();report('rsError');
   };
   const watch=()=>{if(active!==job)return;win.clearTimeout(job.timer);job.timer=win.setTimeout(fail,18000);};
   job.off=registerPlayback(job,end);
   job.release=subscribeAudioOwners(()=>{if(foregroundAudioBusyExcept(job))end();});
   audio.onpause=()=>{if(audio.paused&&!audio.ended)end();};audio.onended=finish;audio.onerror=fail;
   audio.onplaying=()=>{if(active===job){job.began=true;win.clearTimeout(job.timer);panel.classList.add('is-playing');}};
   if(song){
    audio.onloadedmetadata=()=>{if(active===job&&offset>0&&offset<audio.duration)audio.currentTime=offset;};
    audio.onseeked=()=>{if(active===job)job.position=audio.currentTime;};
    audio.ontimeupdate=()=>{if(active===job&&audio.duration>0){countMusic(job);get('progress').value=audio.currentTime/audio.duration;}};
   }
   audio.onwaiting=watch;watch();audio.src=src;
   setForegroundAudio(job,true);if(active!==job)return;
   paint(key,true);describe();panel.classList.remove('is-playing');
   Promise.resolve(audio.play()).catch(fail);
  }catch{if(!job||active===job){stop();report('rsError');}}
 }
 function refresh(){
  if(!ready()){previous=null;if(active)stop();return;}
  const stamp=now();clock=readClock()||{};day=radioDay(clock);
  toggle.disabled=!day.some(r=>Number.isFinite(r.at));
  const next=day.flatMap(r=>[r,{...r,at:r.next}]).filter(r=>Number.isFinite(r.at)&&r.at>=stamp).sort((a,b)=>a.at-b.at)[0];
  const sig=JSON.stringify([clock.city,clock.zone,day.map(r=>[r.at,r.next,r.regular]),next?.key,next?.at]);
  if(signature!==sig){
   signature=sig;
   const time=at=>Number.isFinite(at)?clock.format(at,clock.zone):'—';
   get('[data-city]').textContent=clock.city||'';
   get('[data-next]').innerHTML=next?prayer(next.key):teamLeaf('rsNone');
   get('.rs-hero time').textContent=next?time(next.at):'';
   for(const r of day){
    const b=button(r.key);b.querySelector('time').textContent=time(r.at);
    b.classList.toggle('is-next',next?.key===r.key&&next.at===r.at);
   }
   get('[data-regular]').hidden=!day.some(r=>r.regular);
  }
  const id=JSON.stringify([clock.city,clock.zone,clock.place]);
  if(city!==id){if(city!==null&&active?.automatic)stop();city=id;previous=null;}
  const event=scheduled&&dueEvent(clock,previous,stamp),due=event?.key;previous=stamp;
  if(!due)return;
  const seen='salah:radio-day:'+due;
  try{if(win.localStorage.getItem(seen)===String(event.at))return;win.localStorage.setItem(seen,String(event.at));}catch{}
  start(due,true);
 }
 function click(e){
  const b=e.target.closest('button');
  if(!b||!ready())return;
  if(b===toggle&&!toggle.disabled){
   automaticChosen=true;setSchedule(!scheduled);
   if(!scheduled&&active?.automatic&&active.key!=='station'){const resume=playing;stop(resume);if(resume)start('stream');}report();return;
  }
  if(b.hasAttribute('data-skip')){if(!playing&&!automaticChosen&&!toggle.disabled)setSchedule(true);advance();return;}
  if(b===stream){
   if(playing){stop();if(!automaticChosen)setSchedule(false);return;}
   if(!automaticChosen&&!toggle.disabled)setSchedule(true);
   start('stream');return;
  }
  const key=b.dataset.track;
  if(key==='before-maghrib'&&active?.key.startsWith('before-')){stop();return;}
  if(key){if(active?.key===key)stop();else start(key);}
 }
 function releaseFiles(files){for(const item of files)win.URL.revokeObjectURL(item.src);}
 function choose(){
  const files=Array.from(file.files||[]);file.value='';
  if(!ready()||!files.length)return;
  if(files.some(f=>!f.type.startsWith('audio/')))return report('rsError');
  const list=[];
  try{
   for(const f of files)list.push({src:win.URL.createObjectURL(f),title:f.name,artist:''});
  }catch{releaseFiles(list);return report('rsError');}
  stop();releaseFiles(nasheeds);nasheeds=list;
  index=offset=airSeconds=0;get('progress').value=0;
  describe();report();
 }
 const visibility=()=>{previous=null;refresh();};
 panel.addEventListener('click',click);file.addEventListener('change',choose);
 doc.addEventListener('visibilitychange',visibility);
 refresh();const timer=win.setInterval(refresh,2000);
 return {tab(key){panel.hidden=key!=='air';if(speaker){if(panel.hidden)panel.after(speaker);else get('.rs-file').before(speaker);}visibility();},dispose(){
  closed=true;stop();win.clearInterval(timer);releaseFiles(nasheeds);nasheeds=[];
  doc.removeEventListener('visibilitychange',visibility);panel.removeEventListener('click',click);file.removeEventListener('change',choose);panel.remove();
 }};
}
