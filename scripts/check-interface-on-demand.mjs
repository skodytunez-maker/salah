import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import * as modules from 'node:module';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {UI_LANGUAGE_CODES} from '../dist/js/interface-languages.js';

const start=process.argv[2];
if(!start){
 for(const mode of ['ru','ar','auto',...(modules.registerHooks?['missing']:[])]){
  execFileSync(process.execPath,[...process.execArgv,fileURLToPath(import.meta.url),mode],{stdio:'inherit'});
 }
 process.exit(0);
}
const w=new Window({url:'https://fixture.invalid/#settings'}),doc=w.document;
Object.assign(globalThis,{window:w,document:doc,localStorage:w.localStorage,Event:w.Event});
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
assert.match(html,/<html [^>]*data-catalogues="selected"/);
doc.documentElement.dataset.catalogues='selected';
Object.defineProperty(w.navigator,'languages',{configurable:true,value:['de-DE']});
const city={name:'Тюмень',country:'Россия',latitude:57.1522,longitude:65.5272,timezone:'Asia/Yekaterinburg'};
const save=uiLanguage=>localStorage.setItem('salah:settings',JSON.stringify({city,uiLanguage,method:3,school:0,onboarded:true}));
const saved=()=>JSON.parse(localStorage.getItem('salah:settings'));
const tick=()=>new Promise(resolve=>setImmediate(resolve));
let missing=start==='missing';
const pref=missing?'ar':start,initial=missing?'ru':start==='auto'?'de':start;
save(pref);
const loaded=new Set();
const hooks=modules.registerHooks?.({load(url,ctx,next){
 const match=/\/i18n-runtime\/([a-z]+)\.js(?:\?|$)/.exec(url);
 if(match){
  if(missing&&match[1]==='ar')throw Error('offline test');
  loaded.add(match[1]);
 }
 return next(url,ctx);
}});
const {initializeInterfaceLanguage,languageSettingsMarkup,mountLanguageSettings}=await import('../dist/js/language-settings.js');
const {getLanguage,prepareLanguage,languageReady,t}=await import('../dist/js/i18n.js');
doc.body.innerHTML='<main id="app"><input value="Черновик"><audio></audio><span data-i18n="nav.home"></span>'+languageSettingsMarkup()+'</main><div id="toast" hidden></div>';
const dispose=initializeInterfaceLanguage(),off=mountLanguageSettings(doc.querySelector('main'));
const audio=doc.querySelector('audio'),select=doc.querySelector('select');
audio.currentTime=41;
const check=code=>{
 assert.equal(getLanguage(),code);
 assert.equal(doc.documentElement.lang,code);
 assert.equal(doc.documentElement.dir,code==='ar'?'rtl':'ltr');
 assert.equal(select.value,code);
 assert.equal(doc.querySelector('span').textContent,t('nav.home'));
 assert.equal(select.hasAttribute('aria-busy'),false);
 assert.equal(doc.querySelector('audio'),audio);
 assert.equal(audio.currentTime,41);
 assert.equal(doc.querySelector('input').value,'Черновик');
 assert.equal(saved().city.name,city.name);
};
const choose=code=>{select.value=code;select.dispatchEvent(new w.Event('change'));};
check(initial);
assert.equal(saved().uiLanguage,pref);
assert.deepEqual(new Set(UI_LANGUAGE_CODES.filter(languageReady)),new Set(['ru',initial]));
if(hooks)assert.deepEqual(loaded,new Set(['ru',initial]));
await assert.rejects(prepareLanguage('../app'),/invalid_language/);
if(missing){
 await prepareLanguage('ar').catch(()=>{});await tick();
 choose('ar');await assert.rejects(prepareLanguage('ar'));await tick();
 check('ru');assert.equal(saved().uiLanguage,'ar');
 missing=false;w.dispatchEvent(new w.Event('online'));await prepareLanguage('ar');await tick();
 check('ar');
}
choose('az');assert.equal(select.getAttribute('aria-busy'),'true');
assert.equal(prepareLanguage('az'),prepareLanguage('az'));
choose('ru');await prepareLanguage('az');await tick();check('ru');
assert.equal(saved().uiLanguage,'ru');
save('kk');w.dispatchEvent(new w.StorageEvent('storage',{key:'salah:settings'}));
await prepareLanguage('kk');await tick();check('kk');
for(const code of UI_LANGUAGE_CODES){
 choose(code);await prepareLanguage(code);await tick();check(code);
 assert.equal(saved().uiLanguage,code);
}
off();dispose();hooks?.deregister();clearTimeout(w.toastTimer);await w.happyDOM.close();
console.log('PASS: startup '+start+', all languages, shared loads, fast switches, RTL, settings, draft and audio node.');
