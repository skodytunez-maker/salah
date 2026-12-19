import{UI_LANGUAGES,resolveInterfaceLanguage}from './interface-languages.js';
import{t,getLanguage,getDirection,selectedOnly,languageReady,prepareLanguage,setInterfaceLanguage,subscribeLanguage,translateUi}from './i18n.js';
import{read,updateSettings}from './storage.js';
import{esc,toast}from './ui.js';
const mountedDocuments=new WeakMap();
const languageFlags=Object.freeze({ru:'🇷🇺',en:'🇬🇧',az:'🇦🇿',tg:'🇹🇯',uz:'🇺🇿',kk:'🇰🇿',de:'🇩🇪',ar:'🇸🇦'});
const preference=()=>{const value=read('settings',null)?.uiLanguage;return value==='auto'||UI_LANGUAGES.some(item=>item.code===value)?value:'auto';};
const preferred=win=>resolveInterfaceLanguage(preference(),win.navigator.languages||[win.navigator.language]);
// Start with the requested language when possible. A missing offline file must
// never prevent entry or reset the saved preference. sync() handles late loads.
if(selectedOnly){
 const code=preferred(window);
 if(!languageReady(code)){
  let limit;
  try{await Promise.race([prepareLanguage(code),new Promise(resolve=>{limit=setTimeout(resolve,2000);})]);}
  catch{}finally{clearTimeout(limit);}
 }
}
export function initializeInterfaceLanguage({doc=document,win=window}={}){
 if(mountedDocuments.has(doc))return mountedDocuments.get(doc);
 let disposed=false;
 const paint=()=>{if(disposed)return;doc.documentElement.lang=getLanguage();doc.documentElement.dir=getDirection();translateUi(doc);};
 let serial=0;
 const sync=()=>{
  if(disposed)return;
  const code=preferred(win),ticket=++serial;
  if(languageReady(code)){setInterfaceLanguage(code);paint();return;}
  paint();
  void prepareLanguage(code).then(()=>{
   if(!disposed&&ticket===serial&&code===preferred(win))setInterfaceLanguage(code);
  },()=>{}); // Keep the current UI until a retry or the next choice.
 };
 const off=subscribeLanguage(()=>{paint();win.dispatchEvent(new win.CustomEvent('salah:interface-language-changed',{detail:{language:getLanguage()}}));});
 const storage=event=>{if(event.key===null||event.key==='salah:settings')sync();};
 win.addEventListener('storage',storage);win.addEventListener('salah:settings-changed',sync);win.addEventListener('languagechange',sync);win.addEventListener('online',sync);sync();
 const dispose=()=>{if(disposed)return;disposed=true;off();win.removeEventListener('storage',storage);win.removeEventListener('salah:settings-changed',sync);win.removeEventListener('languagechange',sync);win.removeEventListener('online',sync);mountedDocuments.delete(doc);};
 mountedDocuments.set(doc,dispose);return dispose;
}
export function languageSettingsMarkup(){return '<label class="interface-language-setting"><span data-i18n="language.interface">'+esc(t('language.interface'))+'</span><select data-interface-language aria-label="'+esc(t('language.interface'))+'" data-i18n-aria-label="language.interface">'+UI_LANGUAGES.map(item=>'<option value="'+item.code+'" lang="'+item.code+'" dir="'+item.direction+'" aria-label="'+esc(item.name)+'">'+languageFlags[item.code]+' '+esc(item.name)+'</option>').join('')+'</select></label>';}
export function mountLanguageSettings(host){
 const select=host.querySelector('[data-interface-language]');if(!select)return()=>{};
 let disposed=false;const paint=()=>{if(disposed)return;select.value=getLanguage();translateUi(host);};
 let serial=0;
 const change=async()=>{
  const ticket=++serial,prior=preference(),selected=select.value;
  select.removeAttribute('aria-busy');
  if(!UI_LANGUAGES.some(item=>item.code===selected)){paint();return;}
  if(!languageReady(selected)){
   select.setAttribute('aria-busy','true');
   try{await prepareLanguage(selected);}
   catch{if(!disposed&&ticket===serial){paint();toast(t('language.saveFailed'));}return;}
   finally{if(!disposed&&ticket===serial)select.removeAttribute('aria-busy');}
   if(disposed||ticket!==serial)return;
   if(preference()!==prior){paint();return;}
  }
  const saved=updateSettings({uiLanguage:selected});paint();toast(t(saved?'language.saved':'language.saveFailed'));
 };
 select.addEventListener('change',change);const off=subscribeLanguage(paint);paint();
 return()=>{if(disposed)return;disposed=true;select.removeEventListener('change',change);off();};
}
