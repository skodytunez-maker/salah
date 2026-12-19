import{settings,read,updateSettings}from './storage.js';
import{t}from './i18n.js';
import{esc}from './ui.js';

function paint(doc){
 const root=doc.documentElement;
 const mint=settings.homeTheme==='mint';
 if(mint!==root.hasAttribute('data-home-mint'))root.toggleAttribute('data-home-mint',mint);
 for(const input of doc.querySelectorAll('#home-theme-setting input[name="homeTheme"]')){
  input.checked=settings.homeTheme===input.value;
 }
}

export function initHomeTheme({doc=document,win=window}={}){
 const sync=()=>paint(doc);
 const reload=()=>{
  const latest=read('settings',{},null);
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
 host.onchange=event=>{
  const input=event.target;
  if(!input.matches('input[name="homeTheme"]:checked')||!['classic','mint'].includes(input.value))return;
  const previous=settings.homeTheme;
  if(previous===input.value)return;
  if(!updateSettings({homeTheme:input.value})){
   settings.homeTheme=previous;
   notify?.(t('settingsExtra.saveChoiceFailed'));
  }
  paint(host.ownerDocument);
 };
}
