import{settings,readStartupSettings,updateSettings}from './storage.js';
import{t}from './i18n.js';
import{esc}from './ui.js';

function paint(doc){
 const root=doc.documentElement;
 const mint=settings.homeTheme==='mint';
 if(mint!==root.hasAttribute('data-home-mint'))root.toggleAttribute('data-home-mint',mint);
 const notice=doc.querySelector('[data-home-choice]');
 if(notice)notice.dataset.choice=settings.homeTheme;
 for(const input of doc.querySelectorAll('#home-theme-setting input[name="homeTheme"],[data-home-choice] input[name="announcementTheme"]')){
  input.checked=settings.homeTheme===input.value;
 }
}

export function initHomeTheme({doc=document,win=window}={}){
 const sync=()=>paint(doc);
 const reload=()=>{
  const latest=readStartupSettings();
  if(!latest)return;
  settings.homeTheme=latest.homeTheme==='mint'?'mint':'classic';
  sync();
 };
 const external=event=>{if(event.key===null||event.key==='salah:settings')reload();};
 win.addEventListener('salah:settings-changed',sync);
 win.addEventListener('storage',external);
 win.addEventListener('pageshow',reload);
 sync();
 return ()=>{
  win.removeEventListener('salah:settings-changed',sync);
  win.removeEventListener('storage',external);
  win.removeEventListener('pageshow',reload);
 };
}

export function mountHomeTheme(host,notify){
 if(!host)return;
 const text=key=>'<span data-i18n="settingsExtra.'+key+'">'+esc(t('settingsExtra.'+key))+'</span>';
 const choice=(value,key)=>'<label class="home-theme-choice"><input type="radio" name="homeTheme" value="'+value+'">'+
  '<span class="home-theme-sample" aria-hidden="true"><b>SALAH</b><i></i><i></i><i></i></span>'+text(key)+'</label>';
 host.innerHTML='<fieldset aria-describedby="home-theme-hint"><legend>'+text('homeTheme')+'</legend><div class="home-theme-options">'+
  choice('classic','standardTheme')+choice('mint','lightTheme')+'</div><p id="home-theme-hint" class="muted">'+text('lightThemeHint')+'</p></fieldset>';
 paint(host.ownerDocument);
 bindChoice(host,notify);
}

function bindChoice(host,notify){
 host.onchange=event=>{
  const input=event.target;
  if(!input.matches('input[type="radio"]:checked')||!['classic','mint'].includes(input.value))return;
  const previous=settings.homeTheme;
  if(previous===input.value)return;
  if(!updateSettings({homeTheme:input.value})){
   settings.homeTheme=previous;
   notify?.(t('settingsExtra.saveChoiceFailed'));
  }
  paint(host.ownerDocument);
 };
}

export function mountHomeThemeNews(host,available=false){
 if(!host||available)return;
 const choice=(value,key)=>'<label class="home-theme-choice"><input type="radio" name="announcementTheme" value="'+value+'"><span data-i18n="settingsExtra.'+key+'">'+esc(t('settingsExtra.'+key))+'</span></label>';
 host.innerHTML='<div class="home-theme-options" role="radiogroup" aria-labelledby="theme-news-heading">'+choice('classic','standardTheme')+choice('mint','lightTheme')+'</div><small role="status"></small>';
 paint(host.ownerDocument);
 const note=host.querySelector('small');
 bindChoice(host,message=>{note.textContent=message;});
 host.addEventListener('change',()=>{note.textContent='';},true);
 // A native radio pair keeps keyboard, voice input and tap activation. Drag
 // horizontally within this same control without owning vertical page scroll.
 const track=host.querySelector('.home-theme-options');
 let drag=null;
 const fraction=e=>{
  const raw=(e.clientX-drag.left)/drag.width;
  return drag.rtl?1-raw:raw;
 };
 const clear=()=>{drag=null;track.style.removeProperty('--slide');track.classList.remove('dragging');};
 track.onpointerdown=e=>{
  if(e.button!==0||e.isPrimary===false||drag)return;
  const box=track.getBoundingClientRect();
  if(!box.width)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:box.left,width:box.width,rtl:host.ownerDocument.documentElement.dir==='rtl'};
 };
 track.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(!drag.started){
   const dx=Math.abs(e.clientX-drag.x),dy=Math.abs(e.clientY-drag.y);
   if(dy>dx&&dy>6){clear();return;}
   if(dx<7)return;
   drag.started=true;
   if(track.hasPointerCapture?.(e.pointerId)===false)try{track.setPointerCapture(e.pointerId);}catch{clear();return;}
   track.classList.add('dragging');
  }
  track.style.setProperty('--slide',Math.min(1,Math.max(0,2*fraction(e)-.5))*100+'%');
 };
 track.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const choice=drag.started?(fraction(e)>.5?'mint':'classic'):null;
  clear();
  if(choice)track.querySelector('[value="'+choice+'"]').click();
 };
 track.onpointercancel=clear;
 track.onlostpointercapture=e=>{if(e.target===track)clear();};
 track.onpointerleave=e=>{if(drag&&!drag.started&&drag.id===e.pointerId)clear();};
}


// The two reader backgrounds are independent of the app's classic preferences.
// Preserve the other appearance when saving a reciter, size, edition or theme.
export function readingTheme(saved, lightDefault){
 return settings.homeTheme==='mint' ? saved?.mintTheme ?? lightDefault : saved?.theme;
}
export function readingOptions(saved,next){
 if(settings.homeTheme==='mint'){
  const {theme,...other}=next;
  return {...other,theme:saved?.theme,mintTheme:theme};
 }
 return saved?.mintTheme==null ? next : {...next,mintTheme:saved.mintTheme};
}
