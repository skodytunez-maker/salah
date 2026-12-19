import{reciterIsAvailable,visibleReciters}from '../dist/js/quran-reciters.js';
import{createImagePresenter,watchDecodedImages}from '../dist/js/image-presentation.js';
import*as interfaceLanguage from '../dist/js/i18n.js';
import*as quranUi from '../dist/js/quran-ui.js';
import{mountReciterAudience}from '../dist/js/quran-reciter-audience.js';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {RECITERS,reciterInfo,reciterHasSurah} from '../dist/js/quran-reciters.js';
import {normalizeReciterFavorites,toggleReciterFavorite,RECITER_FAVORITES_KEY} from '../dist/js/quran-reciter-favorites.js';
import {RECITER_ADDED_AT,RECITER_PROMOTION_MS,RECITER_RECENT_MS,reciterIsPromoted,recentReciters,orderReciterCatalog,reciterFilterTabs} from '../dist/js/quran-reciter-discovery.js';
assert.equal(RECITER_PROMOTION_MS,7*86400000);assert.equal(RECITER_RECENT_MS,RECITER_PROMOTION_MS);
const catalogCount=RECITERS.filter(r=>!r.variantOf).length;
const now=Date.parse('2026-10-18T12:00:00Z'),ids=Object.keys(RECITER_ADDED_AT),lastAdded=Math.max(...Object.values(RECITER_ADDED_AT).map(Date.parse));
assert.equal(ids.length,25);assert.equal(recentReciters(RECITERS,now).length,13);
const r=reciterInfo('ar.ahmadalnufais'),start=Date.parse(RECITER_ADDED_AT[r.id]);
assert.equal(reciterIsPromoted(r,start-1),false);assert.equal(reciterIsPromoted(r,start),true);assert.equal(reciterIsPromoted(r,start+RECITER_PROMOTION_MS-1),true);assert.equal(reciterIsPromoted(r,start+RECITER_PROMOTION_MS),false);
assert.equal(recentReciters([r],start+RECITER_RECENT_MS-1).length,1);assert.equal(recentReciters([r],start+RECITER_RECENT_MS).length,0);
assert.equal(reciterIsPromoted({id:'fixture',addedAt:'2026-02-30T00:00:00.000Z'},now),false);assert.equal(reciterIsPromoted({id:'fixture',addedAt:'invalid'},now),false);assert.equal(reciterIsPromoted({id:'fixture',addedAt:now},now),false);
const historicalLast=Date.parse('2026-10-17T12:25:43.953Z');
const before=RECITERS.map(r=>r.id),saved=['ar.husary','ar.islamsobhi'],ordered=orderReciterCatalog(RECITERS,saved,now);
assert.deepEqual(ordered.slice(0,2).map(r=>r.id),saved);assert.equal(ordered[2].id,'ar.ahmadalnufais');assert.equal(new Set(ordered.map(r=>r.id)).size,catalogCount);assert.equal(ordered.length,catalogCount);assert.deepEqual(RECITERS.map(r=>r.id),before);
assert.deepEqual(orderReciterCatalog(RECITERS,[],lastAdded+RECITER_PROMOTION_MS).map(r=>r.id),RECITERS.filter(r=>!r.variantOf).map(r=>r.id));
assert.ok(!recentReciters([{...r,variantOf:'other'}],now).length);
const w=new Window({url:'https://fixture.invalid/#quran?view=reciters'}),doc=w.document,host=doc.createElement('div');doc.body.append(host);Object.defineProperty(doc,'hidden',{value:false,configurable:true});
let clock=now;class Clock extends Date{static now(){return clock;}};
const store=new Map([[RECITER_FAVORITES_KEY,saved]]),timers=new Map();let timerId=0;
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const playback={state:{status:'stopped'},subscribe(fn){fn(this.state);return()=>{};}},queue={state:{completed:[],pending:[]},subscribe(){return()=>{};}};
import {reciterProfile} from '../dist/js/quran-reciter-profiles.js';
const ctx=vm.createContext({reciterProfile,reciterIsAvailable,visibleReciters,createImagePresenter,watchDecodedImages,...interfaceLanguage,...quranUi,mountReciterAudience,RECITERS,reciterInfo,reciterHasSurah,RECITER_FAVORITES_KEY,normalizeReciterFavorites,toggleReciterFavorite,reciterIsPromoted,recentReciters,orderReciterCatalog,reciterFilterTabs,reciterImageUrl:p=>'./'+p,
read:(k,f)=>store.get(k)??f,write:(k,v)=>{store.set(k,v);return true;},esc,toast(){},recognitionEntry:()=>'<a href="#quran?view=recognize" aria-label="Распознать чтение"></a>',actionIcon:()=>'',actionLabel:(_,label)=>label,ruqyahFor:()=>[],ruqyahMarkup:()=>'',bindRuqyah:()=>()=>{},bindPopularConsent(){},showListeningScanner(){},quranPlayback:playback,quranDownloadQueue:queue,offlineAudioStore:{listRecordings:async()=>[]},listeningDayKey:t=>new Date(t).toISOString().slice(0,10),window:w,document:doc,Event:w.Event,Date:Clock,Intl,Set,Map,
setInterval:fn=>{const id=++timerId;timers.set(id,fn);return id;},clearInterval:id=>timers.delete(id)});
const source=await fs.readFile(new URL('../dist/js/quran-reciter-library.js',import.meta.url),'utf8');const api=vm.runInContext(source.replace(/^import.*\n/gm,'').replace(/export /g,'')+';({mountReciterLibrary});',ctx);
const cards=()=>[...host.querySelectorAll('.reciter-card')],cardId=c=>new URL(c.querySelector('a').href).hash.split('reciter=')[1];
let cleanup=api.mountReciterLibrary(host,{surahs:[]},null,null);
const trigger=host.querySelector('#reciter-search-toggle'),panel=host.querySelector('#reciter-search-panel'),entry=host.querySelector('#reciter-search');
assert.ok(panel.hidden);assert.equal(trigger.getAttribute('aria-expanded'),'false');
assert.ok(panel.contains(host.querySelector('.reciter-audience')));
assert.ok(!host.querySelector('.quran-section-title .muted'));
trigger.click();assert.equal(doc.activeElement,entry);assert.ok(!panel.hidden);
entry.value='no matches 731';entry.oninput();assert.ok(cards().every(c=>c.hidden));
entry.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
assert.ok(panel.hidden);assert.equal(doc.activeElement,trigger);assert.equal(entry.value,'');
assert.ok(cards().every(c=>!c.hidden));
trigger.click();
const badgeFor=id=>cards().find(c=>cardId(c)===id)?.querySelector('[data-imam]');
assert.match(badgeFor('ar.mahermuaiqly').getAttribute('aria-label'),/Мекка/);
assert.equal(badgeFor('ar.saudalshuraim'),null);
assert.equal(host.querySelector('.reciter-audience details summary').textContent,interfaceLanguage.t('reciterAudience.options'));
assert.equal(host.querySelector('[aria-labelledby="women-reciter-title"]').hidden,true);
for(const query of ['Курафи','Абдуллах аль Карафи','عبدالله القرافي','Abdullah Al-Qarafi']){
 const box=host.querySelector('#reciter-search');box.value=query;box.oninput();
 assert.deepEqual(cards().filter(c=>!c.hidden).map(cardId),['ar.abdullahalqarafi']);
 box.value='';box.oninput();
}
for(const [query,id] of [["عبدالعزيز الزهراني","ar.abdulazizalzahrani"],["عادل الكلباني","ar.adelalkalbani"],["مصطفى رعد العزاوي","ar.mustafaraadalazzawi"],["أيمن رشدي سويد","ar.aymanrushdisuwaid"],["عمر القزابري","ar.omaralqazabri"]]){
 const box=host.querySelector('#reciter-search');box.value=query;box.oninput();
 assert.deepEqual(cards().filter(c=>!c.hidden).map(cardId),[id]);
 box.value='';box.oninput();
}
for(const [query,id] of [["Салман Убайд аль-Мутайри","ar.salmanalmutairi"],["Халиль ас-Сагир","ar.khalilalsaghir"],["Абдуррахман ас-Сувайид","ar.abdulrahmanalsuwayid"],["Аль-Валид аш-Шамсан","ar.alwaleedalshamsan"],["Джабир аль-Кайтан","ar.jaberalqaytan"]]){
 const box=host.querySelector('#reciter-search');box.value=query;box.oninput();
 assert.deepEqual(cards().filter(c=>!c.hidden).map(cardId),[id]);
 box.value='';box.oninput();
}
const omar=cards().find(card=>cardId(card)==='ar.omaribndiyaaldin');
assert.match(omar.textContent,/Омар ибн Дия ад-Дин/);
assert.equal(host.querySelector('a[href*="UCtU4a32r3E1-RLHI72u_JbA"]'),null);
assert.equal(cards().length,catalogCount);assert.deepEqual(cards().slice(0,3).map(cardId),['ar.husary','ar.islamsobhi','ar.ahmadalnufais']);assert.equal(host.querySelectorAll('.reciter-new-badge').length,13);assert.equal(host.querySelectorAll('.reciter-filter-tabs a').length,4);assert.match(host.querySelector('a[href$="filter=new"]').textContent,/Новые 13/);
const firstCard=cards()[0],firstPortrait=firstCard.querySelector('img'),sameSearch=host.querySelector('#reciter-search'),samePortrait=firstPortrait.getAttribute('src'),sameTimers=timers.size;sameSearch.value='draft';sameSearch.focus();for(const language of ['en','ru']){interfaceLanguage.setInterfaceLanguage(language);assert.equal(cards()[0],firstCard);assert.equal(host.querySelector('#reciter-search'),sameSearch);assert.equal(sameSearch.value,'draft');assert.equal(doc.activeElement,sameSearch);assert.equal(firstCard.querySelector('img'),firstPortrait);assert.equal(firstPortrait.getAttribute('src'),samePortrait);assert.equal(timers.size,sameTimers);assert.equal(host.querySelector('a[href$=\"filter=new\"]').textContent,interfaceLanguage.t('reciterUi.newCount',{count:13}));}sameSearch.blur();
const input=host.querySelector('#reciter-search');input.value='Нуфайс';input.oninput();assert.equal(cards().filter(c=>!c.hidden).length,1);cleanup();assert.equal(timers.size,0);
cleanup=api.mountReciterLibrary(host,{surahs:[]},null,'new');assert.equal(cards().length,13);assert.ok(cards().every(c=>ids.includes(cardId(c))));assert.equal(host.querySelector('.reciter-filter-tabs a[aria-current="page"]').getAttribute('href'),'#quran?view=reciters&filter=new');
host.querySelector('#reciter-search').focus();clock=historicalLast+RECITER_PROMOTION_MS;for(const fn of [...timers.values()])fn();assert.equal(host.querySelectorAll('.reciter-new-badge').length,13,'Focused search defers catalog remount');host.querySelector('#reciter-search').blur();for(const fn of [...timers.values()])fn();assert.equal(host.querySelectorAll('.reciter-new-badge').length,0);assert.equal(cards().length,catalogCount);assert.equal(host.querySelector('a[href$="filter=new"]'),null);assert.equal(host.querySelectorAll('.reciter-filter-tabs a').length,3);assert.equal(host.querySelector('.reciter-filter-tabs').dataset.hasNew,'false');assert.equal(host.querySelector('a[aria-current="page"]').getAttribute('href'),'#quran?view=reciters');
clock=Date.parse('2026-10-29T00:00:00.000Z');for(const fn of [...timers.values()])fn();assert.match(host.querySelector('a[href$="filter=new"]').textContent,/Новые 8/);assert.equal(cards().length,catalogCount,'A future batch restores the tab without stealing the current All view');
clock=lastAdded+RECITER_RECENT_MS;for(const fn of [...timers.values()])fn();assert.equal(cards().length,catalogCount);assert.equal(host.querySelector('a[href$="filter=new"]'),null);assert.ok(!host.textContent.includes('Новые 0'));cleanup();assert.equal(timers.size,0);
cleanup=api.mountReciterLibrary(host,{surahs:[]},null,'new');assert.equal(cards().length,catalogCount,'An expired bookmarked New link falls back to All');assert.equal(host.querySelectorAll('.reciter-filter-tabs a').length,3);cleanup();
cleanup=api.mountReciterLibrary(host,{surahs:[]},null,'favorites');assert.deepEqual(cards().map(cardId),saved);cleanup();
const omarInfo=reciterInfo('ar.omaribndiyaaldin'),omarPublicAt=Date.parse(omarInfo.addedAt);
assert.equal(reciterIsPromoted(omarInfo,omarPublicAt-1),false);
assert.equal(reciterIsPromoted(omarInfo,omarPublicAt),true);
assert.equal(reciterIsPromoted(omarInfo,omarPublicAt+RECITER_PROMOTION_MS),false);
clock=omarPublicAt;
cleanup=api.mountReciterLibrary(host,{surahs:[]},null,'new');
const newOmar=cards().find(c=>cardId(c)===omarInfo.id);
assert.ok(newOmar.querySelector('.reciter-new-badge'));
assert.equal(newOmar.querySelector('img').getAttribute('src'),'./assets/reciters/omaribndiyaaldin.jpg');
cleanup();
clock=omarPublicAt+RECITER_PROMOTION_MS;
cleanup=api.mountReciterLibrary(host,{surahs:[]},null,'new');
assert.equal(cards().find(c=>cardId(c)===omarInfo.id).querySelector('.reciter-new-badge'),null);
cleanup();

clock=Date.parse(reciterInfo('ar.sherifmostafa').addedAt);
cleanup=api.mountReciterLibrary(host,{surahs:[]},null,'new');
const sherif=cards().find(c=>cardId(c)==='ar.sherifmostafa');
assert.equal(sherif.querySelector('img').getAttribute('src'),'./assets/reciters/sherifmostafa.jpg');
const qarafi=cards().find(c=>cardId(c)==='ar.abdullahalqarafi');
assert.ok(qarafi.querySelector('.reciter-new-badge'));
assert.equal(qarafi.querySelector('img').getAttribute('src'),'./assets/reciters/abdullahalqarafi.webp');
cleanup();
clock=Date.parse(reciterInfo('ar.abdulazizalzahrani').addedAt);
cleanup=api.mountReciterLibrary(host,{surahs:[]},null,'new');
for(const id of ["ar.abdulazizalzahrani","ar.adelalkalbani","ar.mustafaraadalazzawi","ar.aymanrushdisuwaid","ar.omaralqazabri","ar.abdullahalqarafi"]){
 const c=cards().find(item=>cardId(item)===id);
 assert.ok(c?.querySelector('.reciter-new-badge'),id);
 assert.equal(c.querySelector('img').getAttribute('src'),'./'+reciterInfo(id).portrait);
}
cleanup();
clock=Date.parse(reciterInfo('ar.jaberalqaytan').addedAt);
cleanup=api.mountReciterLibrary(host,{surahs:[]},null,'new');
for(const id of ["ar.salmanalmutairi","ar.khalilalsaghir","ar.abdulrahmanalsuwayid","ar.alwaleedalshamsan","ar.jaberalqaytan"]){
 const c=cards().find(item=>cardId(item)===id);
 assert.ok(c?.querySelector('.reciter-new-badge'),id);
 assert.equal(c.querySelector('img').getAttribute('src'),'./'+reciterInfo(id).portrait);
}
cleanup();
for(const [id,place] of [['ar.nabilalrifai','Джидда'],['ar.salahalbudair','Медина'],['ar.saudalshuraim',null]]){
 interfaceLanguage.setInterfaceLanguage('ru');
 const unmount=api.mountReciterLibrary(host,{surahs:[{number:1,name:'Аль-Фатиха',ayahs:7}]},id,null);
 assert.equal(host.querySelector('.reciter-back-catalog').getAttribute('href'),'#quran?view=reciters');
 assert.equal(host.querySelectorAll('.reciter-topnav [data-reciter-favorite]').length,1);
 assert.ok(host.querySelector('[data-reciter-play="1"]'));
 assert.ok(host.querySelector('.reciter-about p').textContent);
 const appointment=()=>host.querySelector('.reciter-appointment');
 if(place)assert.ok(appointment().textContent.includes(place));
 else assert.equal(appointment(),null);
 const fav=()=>host.querySelector('[data-reciter-favorite]');
 const before=fav().getAttribute('aria-pressed');
 fav().click();
 assert.notEqual(fav().getAttribute('aria-pressed'),before);
 const play=host.querySelector('[data-reciter-play="1"]');
 const star=fav();
 for(const lang of ['en','de','uz','kk','tg','az','ar','ru']){
  interfaceLanguage.setInterfaceLanguage(lang);
  const info=reciterProfile(reciterInfo(id),lang);
  const text=host.querySelector('.reciter-about p');
  assert.equal(text.lang,lang);
  assert.equal(text.textContent,info.bio);
  if(place)assert.ok(appointment().textContent.includes(info.imam.location));
  else assert.equal(appointment(),null);
  assert.equal(host.querySelector('[data-reciter-play="1"]'),play);
  assert.equal(fav(),star);
 }
 unmount();
}
assert.equal(reciterInfo('ar.raadalkurdi').portrait,'assets/reciters/raadalkurdi-v349.png');
console.log('PASS: seven-day promotion and filter, UTC boundaries, favorites priority, stable old order, actual catalog DOM, search, expiry fallback, hidden empty tab, future batch return and cleanup.');await w.happyDOM.abort();
