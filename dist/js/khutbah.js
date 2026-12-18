import {getLanguage,getLocale} from './i18n.js';
import {words,names} from './khutbah-labels.js';
import {archive} from './khutbah-archive.js';
import {portals,sermonDate,fridayWindow} from './khutbah-time.js';
import {OWNER_PROJECT_URL,OWNER_PUBLIC_KEY} from './owner-auth.js';

const valid=row=>row&&Object.hasOwn(names,row.lang)&&/^14\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|30)$/.test(row.date)&&/^[A-Za-z0-9_-]{11}$/.test(row.video);
export async function fetchSermons(mosque,signal){
 const response=await fetch(OWNER_PROJECT_URL+'/functions/v1/haramain-khutbah?mosque='+mosque,{
  headers:{apikey:OWNER_PUBLIC_KEY},signal,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'
 });
 if(!response.ok)throw Error('portal unavailable');
 const data=await response.json();
 if(data.mosque!==mosque||!Array.isArray(data.rows)||!data.rows.length||!data.rows.every(valid))throw Error('bad catalogue');
 return data.rows;
}

export function mountKhutbah({section,screen,doc,mosque,load=fetchSermons,now=Date.now,onPlay,previousLanguage,remember,original}){
 const container=section.querySelector('[data-kh-panel]');
 container.innerHTML='<div class="kh-date"><span></span><bdi></bdi></div><label class="kh-select"><span></span><select dir="auto"></select></label><p class="kh-message" role="status"></p><button class="kh-start" type="button"></button><div class="kh-links"><button type="button"></button><a target="_blank" rel="noopener noreferrer"></a></div>';
 const find=s=>container.querySelector(s),select=find('select'),start=find('.kh-start'),info=find('.kh-message'),refresh=find('.kh-links button'),source=find('a');
 let rows=[],manual=previousLanguage,failed=false,playing=null,busy=false,closed=false,controller,update,timer,serial=0;
 source.href=portals[mosque];screen.hidden=true;
 const chosen=()=>rows.find(row=>row.lang===(manual||getLanguage()));
 function paint(){
  const l=words(getLanguage()),item=playing||chosen(),pending=!rows.length&&busy;
  const arabic=!item&&!manual&&getLanguage()==='ar'&&!pending;
  const date=item?sermonDate(item.date,now(),getLocale()):null;
  const period=failed?(rows===archive[mosque]?-1:null):date?.period;
  find('.kh-date span').textContent=!item?l[0]:period===-1?l[4]:period===0?l[5]:period===1?l[13]:l[0];
  find('.kh-date bdi').textContent=date?.text||'';
  find('.kh-select span').textContent=l[1];
  select.replaceChildren();
  if(!item&&!arabic){const placeholder=doc.createElement('option');placeholder.value='';placeholder.textContent=l[12];placeholder.disabled=true;select.append(placeholder);}
  for(const row of rows){
   const opt=doc.createElement('option');opt.value=row.lang;opt.lang=row.lang;opt.textContent=names[row.lang];select.append(opt);
  }
  if(!pending&&!rows.some(row=>row.lang==='ar')){
   const opt=doc.createElement('option');opt.value='original';opt.textContent=l[16];select.append(opt);
  }
  select.value=item?.lang||(arabic?'original':'');select.disabled=pending;
  const message=playing?l[15]:pending?l[8]:arabic?'':!item?l[9]:failed?l[11]:period===-1?(fridayWindow(now())?l[18]:''):l[14];
  info.textContent=message;info.hidden=!message;
  start.textContent=arabic?l[16]:period===-1?l[3]:l[2];
  start.disabled=(!item&&!arabic)||busy;start.hidden=!!playing||pending;
  refresh.textContent=busy?l[8]:l[10];refresh.disabled=busy;refresh.hidden=!!playing;
  source.textContent=l[7]+' ↗';
  if(playing){
   const frame=screen.querySelector('iframe');
   if(frame)frame.title=l[0]+' · '+names[playing.lang];
   source.href='https://www.youtube.com/watch?v='+playing.video;
  }else source.href=portals[mosque];
  container.classList.toggle('kh-playing',!!playing);
 }
 function reset(){
  if(playing){screen.replaceChildren();screen.hidden=true;playing=null;onPlay(false);}
 }
 function schedule(){
  clearTimeout(update);
  if(closed||playing)return;
  update=setTimeout(()=>{
   if(!doc.hidden&&fridayWindow(now()))void reload(true);
   else schedule();
  },60000);
 }
 async function reload(silent=false){
  if(closed||playing||busy)return;
  clearTimeout(timer);controller?.abort();const ticket=++serial;
  controller=new AbortController();
  timer=setTimeout(()=>controller.abort(),9000);
  if(!silent){busy=true;paint();}
  try{
   const next=await load(mosque,controller.signal);
   if(closed||ticket!==serial||playing)return;
   if(!next.length||!next.every(valid))throw Error('empty');
   rows=next;failed=false;
  }catch{
   if(closed||ticket!==serial||playing)return;
   // A failed refresh must not replace this mosque's last successful
   // translation links with the older bundled recordings.
   if(!rows.length)rows=archive[mosque];
   failed=true;
  }finally{
   if(!closed&&ticket===serial){
    clearTimeout(timer);busy=false;
    if(!playing){paint();schedule();}
   }
  }
 }
 select.onchange=()=>{if(select.value==='original'){original();return;}reset();manual=select.value;remember(manual);paint();schedule();};
 refresh.onclick=()=>void reload();
 start.onclick=()=>{
  if(select.value==='original'){original();return;}
  const item=chosen();if(!item||closed||busy||playing)return;
  serial++;clearTimeout(update);clearTimeout(timer);controller?.abort();
  playing=item;onPlay(true);
  const frame=doc.createElement('iframe');
  frame.title=words(getLanguage())[0]+' · '+names[item.lang];
  frame.src='https://www.youtube-nocookie.com/embed/'+item.video+'?autoplay=1&playsinline=1&rel=0&hl='+getLanguage()+'&cc_load_policy=1&cc_lang_pref='+item.lang;
  frame.referrerPolicy='strict-origin-when-cross-origin';frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;
  frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
  screen.hidden=false;screen.replaceChildren(frame);paint();frame.focus();
 };
 function visible(){if(!doc.hidden&&!playing&&!closed&&fridayWindow(now()))void reload(true);}
 doc.addEventListener('visibilitychange',visible);
 void reload();
 return {paint,stop(){
  closed=true;serial++;clearTimeout(timer);clearTimeout(update);controller?.abort();
  doc.removeEventListener('visibilitychange',visible);reset();screen.hidden=false;container.replaceChildren();
 }};
}
