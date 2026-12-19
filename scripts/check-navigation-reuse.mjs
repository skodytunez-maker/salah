import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {setInterfaceLanguage,t,translateUi} from '../dist/js/i18n.js';
import {esc} from '../dist/js/ui.js';

const w=new Window(),document=w.document,settings={city:null};
document.body.innerHTML='<header><button id="location-button"></button></header><nav id="desktop-nav"></nav><div id="app-bottom-dock"><audio></audio><nav id="mobile-nav"></nav></div>';
const src=readFileSync(new URL('../dist/js/app.js',import.meta.url),'utf8');
const env=vm.createContext({document,settings,t,esc,currentRoute:'home'});
const nav=vm.runInContext(src.match(/^const routes=.*$/m)[0]+'\n'+src.slice(src.indexOf('function nav(){'),src.indexOf('const hijriMonthKeys='))+';nav',env);
const links=()=>Array.from(document.querySelectorAll('nav a'));
nav();
const original=links(),images=original.map(a=>a.querySelector('img')),audio=document.querySelector('audio');
assert.equal(original.length,10);
const focus=document.querySelector('#mobile-nav a[href="#quran"]');focus.focus();
const steps=[['home','home'],['radio',null],['more','more'],['settings','more'],['knowledge','knowledge'],['learning','knowledge'],['quran','quran'],['adhkar','adhkar'],['support','more'],['home','home']];
let replaced=0;
const elapsed=[];
for(let pass=0;pass<12;pass++)for(const [route,selected] of steps){
 const old=links();env.currentRoute=route;
 const start=performance.now();nav();elapsed.push(performance.now()-start);
 const current=links();assert.equal(current.length,10);
 for(const [i,link] of current.entries()){
  if(link!==old[i])replaced++;
  const active=selected!==null&&link.getAttribute('href')==='#'+selected;
  assert.equal(link.classList.contains('active'),active,route);
  assert.equal(link.getAttribute('aria-current'),active?'page':null);
 }
}
elapsed.sort((a,b)=>a-b);
console.log(JSON.stringify({transitions:elapsed.length,replaced,medianMs:elapsed[60],p95Ms:elapsed[113]}));
assert.equal(replaced,0);
assert.equal(document.activeElement,focus);
settings.city={name:'Тюмень'};nav();
for(const lang of ['ar','en','ru']){
 setInterfaceLanguage(lang);translateUi(document);nav();
 for(const [i,a] of links().entries()){
  assert.equal(a,original[i]);assert.equal(a.querySelector('img'),images[i]);
  assert.equal(a.textContent,t(a.querySelector('[data-i18n]').dataset.i18n));
 }
 assert.equal(document.getElementById('location-button').textContent,'Тюмень');
}
settings.city=null;nav();assert.equal(document.getElementById('location-button').textContent,t('home.chooseCity'));
assert.equal(audio,document.querySelector('audio'));
await w.happyDOM.close();
console.log('PASS stable links and icons, focus, active pages, language changes and city selection.');
