import {readingTheme,readingOptions} from '../dist/js/home-theme.js';
import{mountPageCoverage}from '../dist/js/quran-reading-progress.js';
import*as interfaceLanguage from '../dist/js/i18n.js';
import*as quranUi from '../dist/js/quran-ui.js';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import{Window}from '../tests/staff/node_modules/happy-dom/lib/index.js';
import{readingPositions,readReadingPosition,saveReadingPosition,mountReadingProgress,READING_POSITIONS_KEY}from '../dist/js/quran-reading-progress.js';
import{validPosition}from '../dist/js/quran-data.js';
import{RECITERS,reciterInfo}from '../dist/js/quran-reciters.js';
import{createBackup,validateBackup}from '../dist/js/backup.js';
const index=JSON.parse(await fs.readFile(new URL('../dist/data/quran-index.json',import.meta.url),'utf8'));
const stored=new Map([['quran-last-position',{surah:2,ayah:54}]]),store={read:(k,f)=>stored.get(k)??f,write:(k,v)=>{stored.set(k,structuredClone(v));return true;}};
assert.deepEqual(readReadingPosition(index,2,store),{surah:2,ayah:54});assert.equal(readReadingPosition(index,3,store),null);
assert.equal(saveReadingPosition(index,{surah:3,ayah:12},store),true);assert.deepEqual(readReadingPosition(index,2,store),{surah:2,ayah:54});assert.deepEqual(readReadingPosition(index,null,store),{surah:3,ayah:12});
assert.equal(saveReadingPosition(index,{surah:114,ayah:7},store),false);assert.deepEqual(readReadingPosition(index,null,store),{surah:3,ayah:12});
stored.set(READING_POSITIONS_KEY,{'2':54,'3':999,'0':1,'115':1,'01':2,constructor:1});assert.deepEqual(readingPositions(index,store),{'2':54});assert.equal(saveReadingPosition(index,{surah:2,ayah:55},{...store,write:()=>false}),false);
const w=new Window({url:'https://fixture.invalid/#quran'}),doc=w.document,shell=doc.createElement('section');doc.body.append(shell);shell.innerHTML='<div class="quran-reader-top"></div><div class="quran-verses">'+[1,2,3,4].map(n=>'<article class="quran-verse" data-ayah="'+n+'"></article>').join('')+'</div>';
const header=shell.querySelector('.quran-reader-top');header.getBoundingClientRect=()=>({top:0,bottom:66,height:66});const verses=[...shell.querySelectorAll('.quran-verse')];let rectangles=[[0,100],[100,600],[600,1000],[1000,1500]],scrolls=0;for(const [i,v]of verses.entries()){v.getBoundingClientRect=()=>({top:rectangles[i][0],bottom:rectangles[i][1],height:rectangles[i][1]-rectangles[i][0]});v.scrollIntoView=()=>{scrolls++;};}
const events=new w.EventTarget(),frames=new Map();let frameId=0,resizeCallback,disconnects=0,changes=[],flushes=0,canTrack=true;
const win={innerHeight:800,addEventListener:events.addEventListener.bind(events),removeEventListener:events.removeEventListener.bind(events),requestAnimationFrame(fn){frames.set(++frameId,fn);return frameId;},cancelAnimationFrame:id=>frames.delete(id),ResizeObserver:class{constructor(fn){resizeCallback=fn;}observe(){}disconnect(){disconnects++;}}};
const tick=()=>{for(const [id,fn]of [...frames]){frames.delete(id);fn();}};
let progress=mountReadingProgress(shell,{initialAyah:2,onPosition:n=>changes.push(n),onFlush:()=>flushes++,canTrack:()=>canTrack,win,doc});assert.equal(scrolls,1);resizeCallback();assert.equal(scrolls,2,'Font reflow keeps the requested verse anchored before user input');
shell.dispatchEvent(new w.Event('wheel',{bubbles:true}));rectangles=[[-1000,-400],[-400,500],[500,900],[900,1300]];events.dispatchEvent(new w.Event('scroll'));tick();assert.deepEqual(changes,[],'A long verse containing the reading line must not jump to the next verse');
rectangles=[[-1300,-900],[-900,-100],[-100,500],[500,1000]];events.dispatchEvent(new w.Event('scroll'));events.dispatchEvent(new w.Event('pagehide'));assert.deepEqual(changes,[3]);assert.equal(frames.size,0);assert.equal(flushes,1,'Closing flushes the pending frame before the debounce can be lost');
rectangles=[[-2000,-1500],[-1500,-900],[-900,-100],[-100,500]];Object.defineProperty(doc,'hidden',{configurable:true,value:true});doc.dispatchEvent(new w.Event('visibilitychange'));assert.deepEqual(changes,[3,4]);assert.equal(flushes,2);
canTrack=false;rectangles=[[80,300],[300,600],[600,900],[900,1200]];events.dispatchEvent(new w.Event('scroll'));tick();assert.deepEqual(changes,[3,4],'Manual position sampling does not overwrite active audio following');progress.follow(2);canTrack=true;progress.dispose();const after=changes.length;events.dispatchEvent(new w.Event('scroll'));doc.dispatchEvent(new w.Event('visibilitychange'));tick();assert.equal(changes.length,after);assert.equal(frames.size,0);assert.equal(disconnects,1);
Object.defineProperty(doc,'hidden',{configurable:true,value:false});
// Fractional scroll-margin rounding and navigation taps must not turn selected 2:9 into 2:8.
const exact=doc.createElement('section');exact.innerHTML='<div class="quran-reader-top"></div><div class="quran-verses">'+[8,9,10].map(n=>'<article class="quran-verse" data-ayah="'+n+'"></article>').join('')+'</div>';doc.body.append(exact);exact.querySelector('.quran-reader-top').getBoundingClientRect=()=>({top:0,bottom:66,height:66});let exactRects=[[-200,80.6],[80.6,520],[520,900]],exactChanges=[];for(const [i,v]of [...exact.querySelectorAll('.quran-verse')].entries()){v.getBoundingClientRect=()=>({top:exactRects[i][0],bottom:exactRects[i][1],height:exactRects[i][1]-exactRects[i][0]});v.scrollIntoView=()=>{};}
const away=doc.createElement('a');doc.body.append(away);let exactProgress=mountReadingProgress(exact,{initialAyah:9,onPosition:n=>exactChanges.push(n),onFlush(){},win,doc});away.dispatchEvent(new w.Event('pointerdown',{bubbles:true}));exactProgress.dispose();assert.deepEqual(exactChanges,[],'Tapping navigation preserves the explicit ninth ayah');exactProgress=mountReadingProgress(exact,{initialAyah:9,onPosition:n=>exactChanges.push(n),onFlush(){},win,doc});exact.dispatchEvent(new w.Event('wheel',{bubbles:true}));events.dispatchEvent(new w.Event('scroll'));tick();assert.deepEqual(exactChanges,[],'A fractional top of 80.6px still belongs to selected ayah 9');exactRects=[[40,300],[300,600],[600,950]];exact.dispatchEvent(new w.Event('touchmove',{bubbles:true}));events.dispatchEvent(new w.Event('scroll'));tick();assert.deepEqual(exactChanges,[8],'Real backward scrolling can still save the eighth ayah');exactProgress.dispose();exactProgress=mountReadingProgress(exact,{initialAyah:9,onPosition:n=>exactChanges.push(n),onFlush(){},win,doc});const backLink=doc.createElement('a');backLink.href='#quran';exact.querySelector('.quran-reader-top').append(backLink);backLink.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));exactProgress.dispose();assert.deepEqual(exactChanges,[8],'Keyboard activation of Back cannot sample the viewport after focus moved');exact.remove();away.remove();
// Render the real library with both a reading position and an active listening session.
const host=doc.createElement('main');doc.body.append(host);let playback={status:'playing',surah:{number:1}},opened=[],replaced=[];const location={hash:'#quran'},history={state:{kept:true},replaceState(state,_,url){assert.equal(state,this.state);location.hash=url;replaced.push(url);}};
stored.set('quran-last-position',{surah:2,ayah:54});stored.set(READING_POSITIONS_KEY,{'2':54,'3':12});
import {mountMinute} from '../dist/js/quran-minute.js';
import {mountWeek} from '../dist/js/listening-week.js';
const ctx=vm.createContext({mountMinute,mountWeek,...interfaceLanguage,...quranUi,readingTheme,readingOptions,QURAN_TRANSLATION_IDS:["ru.kuliev"],BUNDLED_TRANSLATION_ID:"ru.kuliev",quranTranslations:{list:async()=>[],loadSurah(){throw Error("Bundled reader must not fetch another edition");}},mountQuranTranslationPicker:()=>()=>{},fixtureIndex:index,fixtureHost:host,read:store.read,write:store.write,readingPositions:i=>readingPositions(i,store),readReadingPosition:(i,n)=>readReadingPosition(i,n,store),saveReadingPosition:(i,p)=>saveReadingPosition(i,p,store),validPosition,RECITERS,reciterInfo,normalizeReciterFavorites:()=>[],RECITER_FAVORITES_KEY:'favorites',loadIndex:async()=>index,loadSurah:async n=>({number:n}),applyApprovedReciters:async()=>{},quranPlayback:{get state(){return playback;},subscribe(fn){fn(playback);return()=>{};}},readListeningPosition:()=>({surah:1,ayah:2,index:1}),actionIcon:()=>'',actionLabel:(_,text)=>'<span>'+text+'</span>',esc:s=>String(s),quranSectionTabs:()=>'<button id="quran-open-listening-scanner"></button>',mushafEntry:()=>'',broadcastButton:()=>'',bindQuranBroadcast(){},mountDailyAyah(){},showListeningScanner(){},offlineTextCount:async()=>0,minimizeQuranBroadcast(){},closeDailyAyah(){},matchMedia:()=>({addEventListener(){}}),document:doc,window:w,location,history,URLSearchParams,setTimeout,clearTimeout,captureReader:(data,ayah)=>opened.push([data.number,ayah])});
const source=(await fs.readFile(new URL('../dist/js/quran.js',import.meta.url),'utf8')).replace(/^import.*\n/gm,'').replace(/export /g,'');const api=vm.runInContext(source+';index=fixtureIndex;host=fixtureHost;reader=(data,ayah)=>captureReader(data,ayah);({library,showQuran,stopQuran,verseResult,save:(p)=>{lastPosition=p;savePosition();}});',ctx);
{
 const raw=new Map([['quran-last-position',{surah:1,ayah:6}],[READING_POSITIONS_KEY,{'2':55}],['quran-bookmarks',[{surah:2,ayah:255}]]]);
 let blocked='',full='',calls=0;
 const guarded={
  read:(key,fallback,error=fallback)=>key===blocked?error:raw.get(key)??fallback,
  write:(key,v)=>{calls++;if(key===full)return false;raw.set(key,structuredClone(v));return true}
 };
 const next={surah:3,ayah:20},original=structuredClone(raw);
 for(blocked of ['quran-last-position',READING_POSITIONS_KEY]){
  assert.equal(saveReadingPosition(index,next,guarded),false);assert.equal(calls,0);
 }
 blocked='';full=READING_POSITIONS_KEY;
 assert.equal(saveReadingPosition(index,next,guarded),false);assert.deepEqual(raw,original);
 full='quran-last-position';
 assert.equal(saveReadingPosition(index,next,guarded),false);
 assert.deepEqual(raw.get('quran-last-position'),{surah:1,ayah:6});
 assert.deepEqual(raw.get(READING_POSITIONS_KEY),{'1':6,'2':55,'3':20});
 full='';assert.equal(saveReadingPosition(index,next,guarded),true);
 assert.deepEqual(readReadingPosition(index,null,guarded),next);
 const button=doc.createElement('button'),errors=[],toggle=vm.runInContext('toggleBookmark',ctx);
 const prev={read:ctx.read,write:ctx.write,toast:ctx.toast};
 Object.assign(ctx,guarded,{toast:message=>errors.push(message)});
 button.dataset.bookmarkAyah='2';blocked='quran-bookmarks';calls=0;
 toggle(button,1);assert.equal(calls,0);
 blocked='';full='quran-bookmarks';toggle(button,1);
 assert.equal(errors.length,2);assert.equal(button.hasAttribute('aria-pressed'),false);
 assert.deepEqual(raw.get('quran-bookmarks'),original.get('quran-bookmarks'));
 full='';toggle(button,1);assert.equal(button.getAttribute('aria-pressed'),'true');
 assert.deepEqual(raw.get('quran-bookmarks'),[{surah:1,ayah:2},{surah:2,ayah:255}]);
 toggle(button,1);assert.equal(button.getAttribute('aria-pressed'),'false');
 assert.deepEqual(raw.get('quran-bookmarks'),original.get('quran-bookmarks'));
 Object.assign(ctx,prev);
 console.log('PASS denied reads, legacy position migration under quota, bookmark state and recovery');
}
api.library();const resume=host.querySelector('.quran-reading-resume');assert.ok(resume);assert.match(resume.textContent,/Аль-Бакара · аят 54/);assert.equal(resume.getAttribute('href'),'#quran?surah=2&ayah=54');assert.equal(host.querySelector('.weekly'),null);assert.equal(host.querySelector('#quran-resume-listening').hidden,true);assert.equal(resume.hidden,false,'The audio session cannot hide reading resume');assert.equal(host.querySelector('.quran-surah-row[href="#quran?surah=3&ayah=12"]')?.textContent.includes('с аята 12'),true);assert.match(api.verseResult({surah:2,ayah:1}),/surah=2&ayah=1/,'Explicit search references ignore saved reading positions');
location.hash='#quran?surah=2';await api.showQuran(host);assert.deepEqual(opened.at(-1),[2,54]);location.hash='#quran?surah=2&ayah=1';await api.showQuran(host);assert.deepEqual(opened.at(-1),[2,1],'An explicit deep link must keep its requested ayah');location.hash='#quran?surah=114';await api.showQuran(host);assert.deepEqual(opened.at(-1),[114,1]);
location.hash='#quran?surah=2&ayah=1&reciter=ar.alafasy&offline=1';api.save({surah:2,ayah:55});assert.match(location.hash,/ayah=55/);assert.match(location.hash,/offline=1/);assert.match(location.hash,/reciter=ar.alafasy/);location.hash='#home';api.save({surah:2,ayah:56});assert.equal(location.hash,'#home','An outgoing reader cannot replace a different route');api.stopQuran();
const personal={'quran-last-position':{surah:2,ayah:56},'quran-reading-positions':{'2':56,'3':12}},rows=Object.entries(personal).map(([k,v])=>['salah:'+k,JSON.stringify(v)]),storage={length:rows.length,key:i=>rows[i][0],getItem:k=>rows.find(r=>r[0]===k)?.[1]??null};const backup=createBackup({storage,settings:{},history:{}});assert.deepEqual(validateBackup(backup).backup.personal,personal);for(const invalid of [null,[],{'0':1},{'115':1},{'2':287},{'01':2},{'2':'3'}])assert.throws(()=>validateBackup({...backup,personal:{'quran-reading-positions':invalid}}));
await w.happyDOM.close();console.log('PASS: per-surah reading resume, legacy migration, explicit deep links, independent audio resume, long verses, fast scroll/pagehide/visibility flush, font reflow anchoring, route-safe reload position, listener cleanup and backup round-trip.');

const quranEntrySource=await fs.readFile(new URL('../dist/js/app.js',import.meta.url),'utf8');
const firstLazyLine=quranEntrySource.indexOf('let quranRouteModule=');
const quranEntry=quranEntrySource.slice(firstLazyLine,quranEntrySource.indexOf('function render(',firstLazyLine));
const fakeRoute=()=>{
 const routeWindow=new Window();
 const routeHost=routeWindow.document.createElement('main');
 routeWindow.document.body.append(routeHost);
 let imports=0,stops=0;
 const requests=[],mounts=[];
 const routeLocation={hash:'#home'};
 const routeModule={showQuran(host){mounts.push([host,routeLocation.hash]);host.textContent='reader';},stopQuran(){stops++;}};
 const environment=vm.createContext({uiLeaf:interfaceLanguage.t,currentRoute:'home',location:routeLocation,loadReader:()=>{
  imports++;
  return new Promise((resolve,reject)=>requests.push({resolve:()=>resolve(routeModule),reject}));
 }});
 const routeApi=vm.runInContext(quranEntry.replace("import('./quran.js')",'loadReader()')+';({showQuran,stopQuran});',environment);
 const point=(hash,name='quran')=>{routeLocation.hash=hash;environment.currentRoute=name;};
 const state=()=>({imports,stops,mounts:mounts.map(([,hash])=>hash)});
 return {routeApi,routeHost,point,state,requests,close:()=>routeWindow.happyDOM.close()};
};
const flushRoute=()=>new Promise(r=>setImmediate(r));
const lazy=fakeRoute();
lazy.routeApi.stopQuran();
assert.equal(lazy.state().imports,0,'Home must not fetch the Quran reader');
lazy.point('#quran?surah=2&ayah=54');
lazy.routeApi.showQuran(lazy.routeHost);
lazy.routeApi.showQuran(lazy.routeHost);
assert.equal(lazy.state().imports,1,'Repeated rendering shares one import');
lazy.point('#quran?view=mushaf&page=4');
lazy.routeApi.showQuran(lazy.routeHost);
assert.equal(lazy.state().imports,1,'Changing the Quran destination still shares one import');
lazy.requests[0].resolve();
await flushRoute();
assert.deepEqual(lazy.state().mounts,['#quran?view=mushaf&page=4']);
lazy.point('#home','home');lazy.routeApi.stopQuran();
assert.equal(lazy.state().stops,1,'A mounted reader retains its normal cleanup and position saving');
lazy.point('#quran?surah=2&ayah=54');lazy.routeApi.showQuran(lazy.routeHost);
assert.equal(lazy.state().imports,1,'Reopening uses the already loaded reader');
assert.equal(lazy.state().mounts.at(-1),'#quran?surah=2&ayah=54');
await lazy.close();

const abandonedReader=fakeRoute();
abandonedReader.point('#quran?view=reciters');
abandonedReader.routeApi.showQuran(abandonedReader.routeHost);
abandonedReader.point('#more','more');abandonedReader.routeApi.stopQuran();abandonedReader.routeHost.textContent='menu';
abandonedReader.requests[0].reject(Error('offline'));
await flushRoute();
assert.equal(abandonedReader.routeHost.textContent,'menu','An obsolete import failure cannot overwrite another route');
abandonedReader.point('#quran');abandonedReader.routeApi.showQuran(abandonedReader.routeHost);
abandonedReader.requests[1].reject(Error('offline'));
await flushRoute();
abandonedReader.routeHost.querySelector('[data-quran-retry]').click();
assert.equal(abandonedReader.state().imports,3,'The active route offers a retry after an unavailable module');
abandonedReader.point('#home','home');abandonedReader.routeHost.textContent='home';
abandonedReader.requests[2].resolve();
await flushRoute();
assert.deepEqual(abandonedReader.state().mounts,[]);
assert.equal(abandonedReader.routeHost.textContent,'home','A late success cannot replace Home even before a route cancellation callback');
await abandonedReader.close();
console.log('PASS: deferred Quran reader, current deep link, one pending import, route-safe retry and no stale navigation.');
{
 const w=new Window(),doc=w.document,shell=doc.createElement('main');doc.body.append(shell);
 let tick=null,active=true,hidden=false;
 Object.defineProperty(doc,'hidden',{get:()=>hidden});
 const clock={innerHeight:800,CustomEvent:w.CustomEvent,dispatchEvent:e=>w.dispatchEvent(e),
  addEventListener:(...a)=>w.addEventListener(...a),removeEventListener:(...a)=>w.removeEventListener(...a),
  setInterval(fn,ms){assert.equal(ms,1000);tick=fn;return 1;},clearInterval(){tick=null;}};
 const events=[],step=n=>{for(let i=0;i<n;i++)tick?.();};
 w.addEventListener('salah:reading-checkpoint',e=>events.push(e.detail));
 const options={win:clock,doc,edition:()=>'madani',canTrack:()=>active};
 let y=0;shell.getBoundingClientRect=()=>({top:y,bottom:y+1200,height:1200});
 const stop=mountPageCoverage(shell,{...options,page:2});
 step(14);active=false;step(15);active=true;
 hidden=true;doc.dispatchEvent(new w.Event('visibilitychange'));assert.equal(tick,null);
 step(30);hidden=false;doc.dispatchEvent(new w.Event('visibilitychange'));
 y=-400;assert.equal(events.length,0);step(1);
 assert.deepEqual(events,[{page:2,wholePage:true,edition:'madani'}]);
 step(10);assert.equal(events.length,1);
 w.dispatchEvent(new w.Event('salah:account-context-ready'));
 y=0;step(20);assert.equal(events.length,1,'Partial view of a tall page never completes it');
 y=-400;step(1);assert.equal(events.length,2);
 stop();assert.equal(tick,null);
 shell.innerHTML='<article class="quran-verse" data-ayah="1"></article><article class="quran-verse" data-ayah="2"></article>';
 const surah={number:1,verses:[1,2].map(ayah=>({ayah,page:ayah,arabic:'ا'}))};
 y=0;Array.from(shell.children).forEach((el,i)=>el.getBoundingClientRect=()=>({top:y+i*300,bottom:y+i*300+300,height:300}));
 events.length=0;
 const dispose=mountPageCoverage(shell,{...options,surah});
 step(1);assert.equal(events.length,0);step(1);assert.deepEqual(events,[{page:1,edition:'madani'}]);
 step(2);assert.deepEqual(events.filter(e=>e.coverageOnly).map(e=>e.ayah),[1,2]);
 y=-300;step(2);assert.equal(events.at(-1).page,2);y=0;step(2);assert.equal(events.at(-1).page,1);
 assert.equal(events.filter(e=>e.ayah).length,2);
 dispose();assert.equal(tick,null);await w.happyDOM.close();
 console.log('PASS: foreground coverage, no audio/background credit, account reset, page visibility, rereading and stable reading line.');
}
