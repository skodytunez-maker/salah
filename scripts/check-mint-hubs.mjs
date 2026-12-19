import fs from 'node:fs';
import {Window}from '../tests/staff/node_modules/happy-dom/lib/index.js';
import assert from 'node:assert/strict';
const w=new Window({url:'https://fixture.invalid/#home',width:390,height:844}),doc=w.document;
Object.assign(globalThis,{window:w,document:doc,localStorage:w.localStorage,sessionStorage:w.sessionStorage,location:w.location,Event:w.Event,CustomEvent:w.CustomEvent,matchMedia:()=>({matches:false}),requestAnimationFrame:w.requestAnimationFrame.bind(w),cancelAnimationFrame:w.cancelAnimationFrame.bind(w),HTMLElement:w.HTMLElement,Image:w.Image,MutationObserver:w.MutationObserver});
globalThis.fetch=async()=>{throw Error('offline')};
doc.body.innerHTML='<div class="workspace"><main id="app"></main></div><dialog id="modal"><div id="modal-content"></div></dialog>';
const app=doc.getElementById('app'),get=f=>fs.readFileSync('dist/'+f,'utf8'),load=f=>import('../dist/js/'+f+'.js');
const i=await load('i18n'),{quranSectionTabs,mountReciterLibrary}=await load('quran-reciter-library'),{RECITERS}=await load('quran-reciters'),{RECITER_FAVORITES_KEY}=await load('quran-reciter-favorites');
const demo=RECITERS.filter(r=>!r.variantOf&&r.portrait&&fs.existsSync('dist/'+r.portrait)).slice(0,4);
i.setInterfaceLanguage('ru');

const index=JSON.parse(get('data/quran-index.json'));
const css=get('style.css').split('/* Feature paths */')[1];
assert.ok(css&&css.split('{').length===css.split('}').length);
for(const [,file]of css.matchAll(/url\('(.+?)'\)/g))assert.ok(fs.existsSync('dist/'+file),file);
for(const code of ['ru','en','ar','de','uz','az','kk','tg']){
 i.setInterfaceLanguage(code);
 doc.documentElement.removeAttribute('data-home-mint');
 assert.ok(!quranSectionTabs('read').includes('mint-section'));
 doc.documentElement.setAttribute('data-home-mint','');
 for(const active of ['read','catalog']){
  app.innerHTML=quranSectionTabs(active);
  assert.equal(app.querySelector('.mint-tabs [aria-current=page]').getAttribute('href'),active==='read'?'#quran':'#quran?view=reciters');
  assert.equal(app.querySelectorAll('#quran-open-listening-scanner').length,1);
  assert.ok(app.querySelector('a[href="#quran?view=recognize"]'));
  assert.doesNotMatch(app.textContent,/Ui\.|undefined/);
 }
 assert.ok(!quranSectionTabs('reciters').includes('mint-tabs'));
}
i.setInterfaceLanguage('ru');
location.hash='quran?view=reciters';
const favoriteKey='salah:'+RECITER_FAVORITES_KEY;
for(const mint of [false,true])for(const saved of [[],demo.map(r=>r.id)]){
 doc.documentElement.toggleAttribute('data-home-mint',mint);
 localStorage.setItem(favoriteKey,JSON.stringify(saved));
 const cleanup=mountReciterLibrary(app,index,null,null);
 assert.equal(!!app.querySelector('.mint-section'),mint);
 assert.equal(app.querySelectorAll('.mint-favorites a').length,mint?saved.length:0);
 assert.equal(app.querySelectorAll('.reciter-top-tab').length,2);
 assert.equal(app.querySelector('.reciter-top-personal small').textContent.trim(),mint?'Чтецы':'Часы и любимые голоса');
 assert.equal(app.querySelector('.reciter-top-global small').textContent.trim(),'Слушатели');
 for(const [kind,key] of [['personal','my-top'],['global','salah-top']])assert.equal(app.querySelector('.reciter-top-'+kind).getAttribute('href'),'#quran?view=reciters&filter='+key);
 assert.equal(localStorage.getItem(favoriteKey),JSON.stringify(saved));
 assert.equal(app.querySelector('audio'),null);
 cleanup?.();
}
await w.happyDOM.close();
console.log('PASS mint tabs, scanner, voice recognition, real favorites, classic fallback and top links');

