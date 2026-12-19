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
// Exercise a real 114-row profile with simulated playback/queue notifications.
{
 const {quranPlayback:play}=await load('quran-session'),{quranDownloadQueue:queue}=await load('quran-downloads');
 const reciter=RECITERS.find(r=>!r.variantOf&&!r.availableSurahs&&r.offline!==false).id;
 const tracks=[Object.freeze({reciter,number:2})];
 const playing={reciter,surah:{number:2},status:'playing'};
 const downloading={reciter,completed:[],pending:tracks,surah:2,bytes:0,currentBytes:0,status:'downloading'};
 let sync,update,closed=0;
 const originals=[play,queue].map(o=>Object.getOwnPropertyDescriptors(o));
 try{
  play.subscribe=fn=>{sync=fn;fn(playing);return ()=>closed++;};
  queue.subscribe=fn=>{update=fn;fn(downloading);return ()=>closed++;};
  Object.defineProperty(queue,'busy',{get:()=>true});
  Object.defineProperty(queue,'state',{get:()=>downloading});
  Object.defineProperty(play,'state',{get:()=>playing});
  const cleanup=mountReciterLibrary(app,index,reciter,null);
  assert.equal(app.querySelectorAll('[data-reciter-play]').length,114);
  const control=n=>app.querySelector('[data-reciter-play="'+n+'"]');
  const pressed=n=>control(n).getAttribute('aria-pressed');
  assert.equal(pressed(2),'true');
  assert.equal(app.querySelector('[data-reciter-download="2"]').disabled,true);
  const query=app.querySelectorAll;
  let scans=0;
  app.querySelectorAll=function(selector){
   if(['[data-reciter-play]','[data-reciter-download]'].includes(selector))scans++;
   return query.call(this,selector);
  };
  try{
   for(let n=1;n<=10;n++){
    sync({...playing,positionSeconds:n});
    update({...downloading,currentBytes:n*1024,pending:tracks.slice()});
   }
   assert.equal(scans,0,'Progress alone must not rescan 114 rows');
   assert.ok(app.querySelector('#reciter-download-status').textContent.includes('10'));
   sync({...playing,status:'paused'});assert.equal(pressed(2),'false');
   sync({...playing,surah:{number:3}});assert.equal(pressed(3),'true');
   update({...downloading,pending:[],completed:tracks,status:'complete'});
   assert.ok(app.querySelector('[data-reciter-download="2"]').textContent.includes(i.t('reciterUi.saved')));
   i.setInterfaceLanguage('en');
   assert.ok(control(2).textContent.includes(i.t('player.pause')));
   app.querySelector('[data-reciter-favorite]').click();
   assert.equal(pressed(2),'true','A rebuilt list needs fresh controls');
  }finally{delete app.querySelectorAll;cleanup();}
  assert.equal(closed,2);
 }finally{
  [play,queue].forEach((o,n)=>Object.defineProperties(o,originals[n]));
 }
}


await w.happyDOM.close();
console.log('PASS mint tabs, scanner, voice recognition, real favorites, classic fallback and top links');

