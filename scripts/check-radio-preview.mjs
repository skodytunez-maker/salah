import{claimPlayback}from '../dist/js/media-playback-focus.js';
import{setForegroundAudio,foregroundAudioBusy}from '../dist/js/audio-focus.js';
import{mountRadioStation}from '../dist/js/radio-station.js';
import{mountRadioHost}from '../dist/js/radio-host.js';
import{reciterIsAvailable,visibleReciters}from '../dist/js/quran-reciters.js';
import*as teamUi from '../dist/js/team-ui.js';
import{subscribeLanguage,translateUi}from '../dist/js/i18n.js';
import{uiLeaf,setUiMessage}from '../dist/js/ui.js';
import{RADIO_VOICES,radioCandidateBatch,measureRadioTrack,continuousDay,planRadioDay,radioOrder,radioDayNumber,radioVerseLengths,scheduledRadioUrl}from '../dist/js/radio-candidates.js';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {selectRadioProgram,shuffleRadio,measureRadioCandidates,probeRadioDuration} from '../dist/js/radio-program-core.js';
import {radioQuizQuestions,initialRadioQuiz,stepRadioQuiz} from '../dist/js/radio-quiz-core.js';
import {RECITERS,reciterInfo,reciterHasSurah,configureReciterRollout} from '../dist/js/quran-reciters.js';
import {audioUrl,loadIndex} from '../dist/js/quran-data.js';
import {reciterRecording} from '../dist/js/quran-reciter-recording.js';
const index=JSON.parse(await fs.readFile(new URL('../dist/data/quran-index.json',import.meta.url),'utf8'));
const originalFetch=globalThis.fetch;globalThis.fetch=async()=>Response.json(index);await loadIndex();globalThis.fetch=originalFetch;
const ids=['ar.yasseraldossaricontinuous','ar.idrisabkar','ar.alafasycontinuous','ar.mahermuaiqlycontinuous'];
for(const id of ids){assert.equal(reciterInfo(id).format,'surah');for(const s of index.surahs.slice(77))if(reciterHasSurah(id,s.number))assert.ok(audioUrl(reciterRecording(index,s.number).verses[0].number,id,s.number).startsWith('https:'));}
let seed=42;const random=()=>((seed=(seed*1664525+1013904223)>>>0)/2**32);
const fixtures=Array.from({length:140},(_,i)=>({reciter:ids[i%4],surah:78+Math.floor(i/4),duration:31+i%220,url:'https://example.test/'+i}));
for(let i=0;i<12;i++){const plan=selectRadioProgram(fixtures.concat(fixtures.slice(0,8)),{random});assert.ok(plan.complete);assert.ok(plan.duration<=3600);assert.ok(plan.duration>=3510);assert.equal(new Set(plan.tracks.map(t=>t.reciter+':'+t.surah)).size,plan.tracks.length);assert.ok(new Set(plan.tracks.map(t=>t.reciter)).size>1);assert.equal(plan.duration,plan.tracks.reduce((sum,t)=>sum+t.duration,0));}
assert.notDeepEqual(selectRadioProgram(fixtures,{random}).tracks,selectRadioProgram(fixtures,{random}).tracks);
assert.equal(selectRadioProgram([{reciter:'a',surah:114,duration:40},{reciter:'a',surah:114,duration:40},{reciter:'a',surah:2,duration:50},{reciter:'a',surah:113,duration:Infinity}]).duration,40);
assert.equal(selectRadioProgram([]).complete,false);assert.equal(fixtures.length,140);
const copy=fixtures.slice();shuffleRadio(fixtures,random);assert.deepEqual(fixtures,copy);
let concurrent=0,peak=0,done=0;const measured=await measureRadioCandidates(fixtures.slice(0,9),{probe:async()=>{peak=Math.max(peak,++concurrent);await new Promise(resolve=>setTimeout(resolve,1));concurrent--;return ++done===2?null:60;},onProgress:(n,total)=>{assert.ok(n<=total);}});assert.equal(peak,3);assert.equal(measured.length,8);
const abort=new AbortController();await assert.rejects(measureRadioCandidates(fixtures,{signal:abort.signal,probe:async()=>{abort.abort();return 60;}}),{name:'AbortError'});
let audio,plays=0,released=0;
const probe=probeRadioDuration('https://example.test/file',{aborted:false,addEventListener(){},removeEventListener(){}},{createAudio:()=>audio={duration:73.5,play(){plays++},pause(){},removeAttribute(){released++},load(){if(this.src)queueMicrotask(()=>this.onloadedmetadata?.());}}});
assert.equal(await probe,73.5);assert.equal(plays,0);assert.equal(released,1);
assert.equal(await probeRadioDuration('x',null,{createAudio:()=>({pause(){},removeAttribute(){},load(){}}),timeout:1}),null);
const qs=radioQuizQuestions(index);assert.equal(qs.length,5);assert.equal(qs[0].answer,'114');assert.equal(qs[4].answer,'3');
assert.throws(()=>radioQuizQuestions({surahs:[]}));
let state=initialRadioQuiz();
assert.equal(stepRadioQuiz(state,{type:'buzz',player:0}),state);
for(let i=0;i<5;i++){state=stepRadioQuiz(state,{type:'show'});state=stepRadioQuiz(state,{type:'open'});state=stepRadioQuiz(state,{type:'buzz',player:i%2});const locked=state;assert.equal(stepRadioQuiz(state,{type:'buzz',player:1-i%2}),locked);state=stepRadioQuiz(state,{type:'reveal'});state=stepRadioQuiz(state,{type:'judge',correct:true});const scored=state;assert.equal(stepRadioQuiz(state,{type:'judge',correct:true}),scored);state=stepRadioQuiz(state,{type:'next'});}
assert.equal(state.phase,'finished');assert.deepEqual(state.scores,[3,2]);
const source=await fs.readFile(new URL('../dist/js/radio-preview.js',import.meta.url),'utf8');
const win=new Window(),host=win.document.createElement('main');win.document.body.append(host);
let unavailable=false,owner=false,radioHint=false,listener=null,loads=0,played=0;const timers=new Set();
let preloads=0;
const context=vm.createContext({prepareRadioState:()=>{preloads++;return null;},watchRadioHome:()=>()=>{},mountBroadcast:()=>({dispose(){}}),mountRadioStation,mountRadioHost,reciterIsAvailable,visibleReciters,...teamUi,subscribeLanguage,translateUi,uiLeaf,setUiMessage,console,URLSearchParams,AbortController,Set,Map,Math,Number,String,Array,Promise,
 ownerVerified:()=>owner,teamPreviewUnavailable:()=>unavailable,teamPreviewRadioHint:()=>radioHint,verifyOwner:async()=>owner,onOwnerChange:fn=>{listener=fn;return()=>{if(listener===fn)listener=null;}},
 loadIndex:async()=>{loads++;return index;},audioUrl,reciterInfo,reciterHasSurah,reciterRecording,
 quranPlayback:{start:async()=>{played++;}},reciterImageUrl:p=>'./'+p,
 esc:s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
 RADIO_VOICES,radioCandidateBatch,measureRadioTrack,continuousDay,planRadioDay,radioOrder,radioDayNumber,radioVerseLengths,scheduledRadioUrl,shuffleRadio,selectRadioProgram,measureRadioCandidates,probeRadioDuration,radioQuizQuestions,initialRadioQuiz,stepRadioQuiz,
 setInterval:fn=>{timers.add(fn);return fn;},clearInterval:fn=>timers.delete(fn)});
vm.runInContext(source.replace(/^import[^\n]*\n/gm,'').replace(/export /g,''),context);
// Public playback must preserve every slot even while the library is rolling out.
{
 const at=Date.parse('2026-12-17T17:24:00Z');
 configureReciterRollout({now:()=>at});
 const plan=continuousDay(at,'Asia/Yekaterinburg',{at,sequence:0,mixed:true,curated:true});
 const staged=plan.tracks.find(t=>!reciterIsAvailable(t.reciter));
 assert.ok(staged);
 const restored=context.restoreRadioTracks(index,plan.tracks);
 assert.deepEqual(JSON.parse(JSON.stringify(restored.map(({reciter,surah,duration})=>({reciter,surah,duration})))),plan.tracks.map(({reciter,surah,duration})=>({reciter,surah,duration})));
 assert.equal(reciterIsAvailable(staged.reciter),false);
 assert.throws(()=>audioUrl(1,staged.reciter,staged.surah));
 assert.equal(context.restoreRadioTracks(index,[{...staged,duration:staged.duration+1}]).length,0);
 assert.equal(context.restoreRadioTracks(index,[{...staged,reciter:'not-a-reader'}]).length,0);
 configureReciterRollout({isOwner:()=>true,now:()=>at});
 const studio=context.restoreRadioTracks(index,plan.tracks);
 assert.deepEqual(restored.map(t=>t.src),studio.map(t=>t.src));
 configureReciterRollout({firstPublicAt:0});
}
const oldStarter=JSON.parse(source.match(/const starter=(\[.*\]);/)[1]).map(([surah,_,duration])=>({surah,duration,reciter:surah%2?'ar.mahermuaiqlycontinuous':'ar.alafasycontinuous'}));
assert.equal(context.restoreProgramme(oldStarter).find(t=>t.surah===95).duration,75.233);
oldStarter[0].duration=130;
assert.equal(context.restoreProgramme(oldStarter),oldStarter,'Never change a custom plan');
const entryHost=win.document.createElement('span');win.document.body.append(entryHost);
const stopEntry=context.mountHomeRadioEntry(entryHost);assert.equal(entryHost.hidden,true);
owner=true;radioHint=true;listener();const radioEntry=entryHost.querySelector('.home-radio-beacon');assert.equal(radioEntry.getAttribute('href'),'#radio');
owner=false;listener();assert.equal(entryHost.hidden,false);assert.equal(entryHost.firstElementChild,radioEntry);assert.equal(radioEntry.getAttribute('href'),null);assert.equal(radioEntry.getAttribute('aria-disabled'),'true');
owner=true;listener();assert.equal(radioEntry.getAttribute('href'),'#radio');assert.equal(radioEntry.hasAttribute('aria-disabled'),false);
owner=false;radioHint=false;listener();assert.equal(entryHost.hidden,true);assert.equal(entryHost.firstElementChild,null);stopEntry();
const publicPane=win.document.createElement('main');win.document.body.append(publicPane);
const listen=await context.showRadioListener(publicPane,{allowed:()=>true,load:async()=>{assert.equal(preloads,1);return index;},readClock:()=>({})});
assert.ok(publicPane.querySelector('[data-track="stream"]'));
assert.ok(publicPane.querySelector('a[href="#radio?quiz=live"]'));
assert.ok(publicPane.querySelector('.rs-stream').hidden,'No local playlist before a live programme is confirmed');
assert.ok(publicPane.querySelector('[data-track="stream"]').disabled);
assert.equal(publicPane.querySelector('[data-skip],[data-upcoming],[data-auto],[data-muezzin],.rs-file,.rs-dial,.radio-host,[data-build],[data-judge],[data-quiz],[data-start]'),null);
const airSummary=root=>['title','artist','upcoming','index'].map(key=>root.querySelector('[data-'+key+']').textContent);
owner=true;listener();assert.ok(publicPane.querySelector('a[href="#radio"]'));
owner=false;listener();assert.equal(publicPane.querySelector('a[href="#radio"]'),null);
listen();publicPane.remove();
radioHint=true;
const known=context.mountHomeRadioEntry(entryHost,{publicQuiz:true});
assert.equal(entryHost.querySelector('a').getAttribute('href'),'#radio','A known team account must be rechecked before entering the desk');
known();radioHint=false;
const stopPublic=context.mountHomeRadioEntry(entryHost,{publicQuiz:true});
assert.equal(entryHost.querySelector('a').getAttribute('href'),'#radio?listen=1');assert.match(entryHost.textContent,/Радио/);assert.doesNotMatch(entryHost.textContent,/Викторина/);
owner=true;listener();assert.equal(entryHost.querySelector('a').getAttribute('href'),'#radio');
owner=false;listener();assert.equal(entryHost.querySelector('a').getAttribute('href'),'#radio?listen=1');stopPublic();
await context.showRadioPreview(host);assert.ok(host.querySelector('a[href="#staff"]'));assert.equal(loads,0);assert.equal(host.querySelector('.radio-preview'),null);
owner=true;await context.showRadioPreview(host);assert.ok(host.querySelector('.radio-preview'));assert.equal(played,0);assert.doesNotMatch(host.textContent,/макет|предпросмотр|закрытый просмотр/i);
assert.ok(airSummary(host).every(Boolean));assert.equal(host.querySelectorAll('[data-muezzin]').length,5);
const stableHeader=host.querySelector('.radio-header'),stableTabs=[...host.querySelectorAll('[data-radio-tab]')];
host.querySelector('[data-radio-tab="program"]').click();
assert.equal(host.querySelectorAll('[name="radio-voice"]').length,RADIO_VOICES.length);host.querySelector('[data-voice-search]').value='Джанхонгир';host.querySelector('[data-voice-search]').dispatchEvent(new win.Event('input',{bubbles:true}));assert.equal(host.querySelectorAll('.radio-voice:not([hidden])').length,1);host.querySelector('[data-voice-search]').value='';host.querySelector('[data-voice-search]').dispatchEvent(new win.Event('input',{bubbles:true}));
const retainedVoice=host.querySelector('[name="radio-voice"]');retainedVoice.click();assert.equal(retainedVoice.checked,false);
host.querySelector('[data-radio-tab="air"]').click();
host.querySelector('[data-radio-tab="program"]').click();assert.equal(host.querySelector('[name="radio-voice"]'),retainedVoice);assert.equal(retainedVoice.checked,false);
host.querySelector('[data-radio-tab="air"]').click();
host.querySelector('[data-open-quiz]').click();host.querySelector('[data-quiz="show"]').click();assert.ok(host.textContent.includes('Сколько сур'));assert.equal(host.querySelector('[data-buzz]'),null);host.querySelector('[data-quiz="open"]').click();host.querySelector('[data-buzz="0"]').click();assert.equal(host.querySelector('[data-buzz]'),null);host.querySelector('[data-quiz="reveal"]').click();assert.ok(host.textContent.includes('114'));host.querySelector('[data-judge="yes"]').click();assert.ok(host.querySelector('[data-quiz="next"]'));
const retainedQuiz=host.querySelector('.radio-quiz-card');
for(let loop=0;loop<5;loop++){host.querySelector('[data-radio-tab="program"]').click();assert.equal(host.querySelector('[name="radio-voice"]'),retainedVoice);host.querySelector('[data-radio-tab="quiz"]').click();assert.equal(host.querySelector('.radio-quiz-card'),retainedQuiz);}
assert.equal(host.querySelector('.radio-header'),stableHeader);
for(let i=0;i<stableTabs.length;i++)assert.equal(host.querySelectorAll('[data-radio-tab]')[i],stableTabs[i]);
stableTabs[2].dispatchEvent(new win.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}));assert.equal(stableTabs[1].getAttribute('aria-selected'),'true');assert.equal(win.document.activeElement,stableTabs[1]);
stableTabs[1].dispatchEvent(new win.KeyboardEvent('keydown',{key:'End',bubbles:true}));assert.equal(stableTabs[2].getAttribute('aria-selected'),'true');assert.ok(host.querySelector('[data-quiz="next"]'));
assert.equal(host.querySelectorAll('.radio-host').length,1);
assert.ok(host.querySelector('.radio-station .rs-voice-setting .radio-host'));
assert.equal(host.querySelector('.rs-voice-setting').open,false);
for(const tab of ['program','quiz','air']){
 host.querySelector('[data-radio-tab="'+tab+'"]').click();
 assert.equal(host.querySelector('.radio-host').closest('.radio-station').hidden,tab!=='air');
 assert.equal(host.querySelectorAll('[data-host-play]').length,1);
 assert.equal(!!host.querySelector('[data-host-play]').closest('.radio-station'),tab!=='quiz');
}
unavailable=true;owner=false;radioHint=true;listener();
assert.equal(host.querySelector('.radio-preview,a[href="#staff"]'),null);
assert.ok(host.querySelector('a[href="#radio?listen=1"]'));
unavailable=false;owner=true;radioHint=false;
host.querySelector('[data-radio-check]').click();
await new Promise(resolve=>setTimeout(resolve,0));
assert.ok(host.querySelector('.radio-preview'));
owner=false;radioHint=true;let checks=0;
context.verifyOwner=async()=>{checks++;owner=true;return true;};
[...timers][0]();
assert.equal(host.querySelector('.radio-preview'),null);
await new Promise(resolve=>setTimeout(resolve,0));
assert.equal(checks,1);
assert.ok(host.querySelector('.radio-preview'));
context.verifyOwner=async()=>owner;radioHint=false;
// The router tears down the old controls before the access subscriber runs.
context.stopRadioPreview();
assert.equal(host.querySelector('.radio-preview'),null,'no orphaned programme/quiz shell');
await context.showRadioPreview(host);
assert.ok(host.querySelector('.radio-station'));
assert.equal(host.querySelectorAll('.radio-preview').length,1);
owner=false;listener();assert.equal(host.querySelector('.radio-preview'),null);assert.equal(timers.size,0);
owner=true;let resolveLoad;const opening=context.showRadioPreview(host,{verify:async()=>true,isOwner:()=>owner,subscribe:()=>()=>{},load:()=>new Promise(resolve=>{resolveLoad=resolve;})});await new Promise(resolve=>setTimeout(resolve,0));context.stopRadioPreview();host.innerHTML='<p>Главная</p>';resolveLoad(index);await opening;assert.equal(host.textContent,'Главная');
owner=true;let holdProbes=true,probeCalls=0;
await context.showRadioPreview(host,{probe:async(_url,signal)=>{probeCalls++;if(!holdProbes)return 60;return new Promise(resolve=>signal.addEventListener('abort',()=>resolve(null),{once:true}));}});
const operationTabs=[...host.querySelectorAll('[data-radio-tab]')];
host.querySelector('[data-radio-tab="program"]').click();
assert.equal(host.querySelectorAll('[data-programme] li').length,48);
assert.match(host.querySelector('.radio-draw').textContent,/(?:53|54) из 80$/);
const firstPage=host.querySelector('[data-programme] ol').textContent;
assert.match(firstPage,/\d\d:\d\d:\d\d/);
host.querySelector('[data-page="1"]').click();
assert.notEqual(host.querySelector('[data-programme] ol').textContent,firstPage);
host.querySelector('[data-page="-1"]').click();
assert.equal(host.querySelector('[data-programme] ol').textContent,firstPage);
assert.equal(host.querySelector('[data-programme] [aria-current]'),null);
host.querySelector('[data-build]').click();
const busyButton=host.querySelector('[data-build]');assert.equal(busyButton.disabled,true);assert.equal(busyButton.getAttribute('aria-busy'),'true');assert.ok(busyButton.textContent.includes('Подбираем'));assert.ok(host.querySelector('[data-radio-progress]'));const startedCalls=probeCalls;busyButton.click();assert.equal(probeCalls,startedCalls,'A repeated tap cannot start another metadata scan');
const pendingPane=host.querySelector('#radio-pane-program');
host.querySelector('[data-radio-tab="quiz"]').click();host.querySelector('[data-radio-tab="program"]').click();assert.equal(host.querySelector('#radio-pane-program'),pendingPane);assert.equal(host.querySelector('[data-build]'),busyButton,'In-flight work does not rebuild the active controls on a tab switch');
host.querySelector('[data-cancel]').click();await new Promise(resolve=>setImmediate(resolve));assert.equal(host.querySelector('[data-build]').disabled,false);assert.ok(host.querySelector('.radio-progress').textContent.includes('отменён'));
holdProbes=false;host.querySelector('[data-build]').click();await new Promise(resolve=>setTimeout(resolve,50));assert.ok(host.querySelector('.radio-program-summary'));
const times=Array.from(host.querySelectorAll('.radio-tracks li > span[dir=ltr]'),node=>node.textContent);
assert.ok(times.length>0);
assert.equal(times.length,host.querySelector('.radio-program .radio-tracks').children.length);
// The fixture is one minute per file. Verse-based reciters have multiple files per surah.
assert.ok(times.every(time=>/^[1-4]:00$/.test(time)));
assert.equal(host.querySelector('.radio-program-summary strong').textContent,times.reduce((sum,time)=>sum+parseInt(time,10),0)+':00');
assert.equal(played,0);for(let i=0;i<operationTabs.length;i++)assert.equal(host.querySelectorAll('[data-radio-tab]')[i],operationTabs[i]);host.querySelector('[data-audition]').click();await Promise.resolve();assert.equal(played,1);
context.stopRadioPreview();assert.equal(timers.size,0);
owner=true;await context.showRadioPreview(host);
host.querySelector('[data-radio-tab="quiz"]').click();
owner=false;host.querySelector('[data-quiz="show"]').click();
assert.equal(host.querySelector('.radio-preview'),null,'stale team access cannot start a quiz');
assert.equal(timers.size,0);
// The presenter shares audio focus but never starts a reciter or earns listening time.
const clips=[],fakeAudio=()=>{const a={pause(){this.paused=true;},removeAttribute(){},load(){},play(){clips.push(this);return Promise.resolve()}};return a;};
context.mountRadioHost=(root,opts)=>mountRadioHost(root,{...opts,createAudio:fakeAudio});
const radioClick=sel=>{const target=host.querySelector(sel);assert.ok(target,sel);target.click();};
const voice=id=>radioClick('[data-host-voice="'+id+'"]');
const latest=()=>clips.at(-1),expectClip=name=>assert.equal(latest().src,'./assets/radio-host/'+name+'.mp3');
const playedBefore=played;
owner=true;
await context.showRadioPreview(host);
assert.equal(host.querySelector('[data-host-voice="clear"]').getAttribute('aria-pressed'),'true');
assert.equal(clips.length,0);
radioClick('[data-host-play]');expectClip('clear-intro');
const stale=latest().onended;
voice('warm');expectClip('warm-intro');
voice('clear');expectClip('clear-intro');
assert.ok(clips[0].paused);stale();assert.ok(!latest().paused);
const beforeQuiz=clips.length;
radioClick('[data-radio-tab="quiz"]');assert.ok(latest().paused);
assert.equal(clips.length,beforeQuiz,'opening a quiz must not start it');
radioClick('[data-radio-tab="program"]');radioClick('[data-quiz="show"]');
assert.equal(clips.length,beforeQuiz);assert.ok(host.querySelector('[data-quiz="show"]'));
radioClick('[data-radio-tab="quiz"]');
for(let n=1;n<=5;n++){
 radioClick('[data-quiz="show"]');expectClip('clear-q'+n);
 const count=clips.length;
 radioClick('[data-quiz="open"]');assert.ok(latest().paused);
 radioClick('[data-buzz="0"]');assert.equal(clips.length,count);
 radioClick('[data-host-play]');expectClip('clear-q'+n);
 radioClick('[data-quiz="reveal"]');expectClip('clear-a'+n);
 radioClick('[data-judge="yes"]');assert.ok(latest().paused);
 radioClick('[data-quiz="next"]');
}
context.stopRadioPreview();
await context.showRadioPreview(host);assert.equal(host.querySelector('[data-host-voice="clear"]').getAttribute('aria-pressed'),'true');
const blocked=clips.length,other={};setForegroundAudio(other,true);
radioClick('[data-host-play]');assert.equal(clips.length,blocked);setForegroundAudio(other,false);
radioClick('[data-host-play]');expectClip('clear-intro');assert.ok(foregroundAudioBusy());
claimPlayback(other);assert.ok(latest().paused);assert.equal(foregroundAudioBusy(),false);
voice('warm');setForegroundAudio(other,true);assert.ok(latest().paused);setForegroundAudio(other,false);
radioClick('[data-host-play]');latest().onerror();assert.equal(foregroundAudioBusy(),false);
radioClick('[data-host-play]');voice('off');assert.ok(latest().paused);
voice('warm');owner=false;listener();assert.ok(latest().paused);assert.equal(host.querySelector('.radio-host'),null);
assert.equal(played,playedBefore);
context.stopRadioPreview();owner=true;
await context.showRadioPreview(host);
assert.equal(host.querySelector('[data-host-voice="warm"]').getAttribute('aria-pressed'),'true');
voice('off');context.stopRadioPreview();
await context.showRadioPreview(host);
assert.equal(host.querySelector('[data-host-voice="off"]').getAttribute('aria-pressed'),'true');
context.stopRadioPreview();
assert.deepEqual(radioQuizQuestions(index).map(q=>q.answer),['114','30','Аль-Фатиха','Ан-Нас','3']);
for(const kind of ['warm','clear'])for(const clip of ['intro','q1','q2','q3','q4','q5','a1','a2','a3','a4','a5']){
 const audio=await fs.readFile(new URL('../dist/assets/radio-host/'+kind+'-'+clip+'.mp3',import.meta.url));
 assert.ok(audio.length>3000&&audio.length<90000);
}
console.log('PASS: two selectable presenters, persistence, no autoplay, quiz order, reveal, retry, focus, access revocation and 22 local clips.');
await context.showRadioPreview(host,{verify:async()=>{throw Error('offline');}});assert.equal(host.querySelector('.radio-preview'),null);
context.stopRadioPreview();
// Run the route lifecycle with the real station and broadcast, fake clock and transport.
{
 win.document.documentElement.lang='ru';
 const dockCSS=await fs.readFile(new URL('../dist/css/radio-preview.css',import.meta.url),'utf8');
 const motion=dockCSS.match(/@keyframes radio-dock-wave\s*\{from\{transform:translateX\((-?\d+)px\)\}to\{transform:translateX\((-?\d+)(?:px)?\)\}/);
 assert.ok(motion,'The dock waveform travels horizontally');
 assert.equal(Number(motion[2])-Number(motion[1]),32,'One cycle advances one period to the right');
 assert.ok(dockCSS.includes('.is-playing .radio-dock-wave g{animation:radio-dock-wave'));
 const {mountBroadcast}=await import('../dist/js/radio-broadcast.js');
 const origStation=context.mountRadioStation,origBroadcast=context.mountBroadcast;
 const nativeSet=win.setInterval,nativeClear=win.clearInterval;
 const intervals=new Map(),plays=[],requests=[];
 win.setInterval=(fn,ms)=>{intervals.set(fn,ms);return fn;};
 win.clearInterval=fn=>intervals.delete(fn);
 const tick=async ms=>{for(const [fn,n] of intervals)if(ms===n)await fn();};
 const at=Date.parse('2026-12-16T17:59:00+05:00');
 let now,open,story,element,parked;
 const clock=()=>({date:'2026-12-16',city:'Тюмень',times:{Isha:at},format:String,
  reminders:{enabled:true,prayers:{Isha:{adhan:true}}}});
 const options={load:async()=>index,allowed:()=>open,allowBackground:()=>true,readClock:clock};
 const testAudio=()=>({paused:true,currentTime:0,pause(){this.paused=true;},removeAttribute(){},load(){this.currentTime=0;},
  play(){
   this.duration=this.src.endsWith('opening.mp3')?4.833:this.src.includes('Muhammad_Ramadan')?142:60;
   this.paused=false;element=this;plays.push(this.src);this.onloadedmetadata?.();this.onplaying();return Promise.resolve();
  }});
 const atPosition=expected=>assert.ok(Math.abs(element.currentTime-expected)<0.001,`Expected ${expected}s, got ${element.currentTime}s`);
 context.mountRadioStation=(root,opts)=>origStation(root,{...opts,now:()=>now,createAudio:testAudio});
 context.mountBroadcast=(root,opts)=>mountBroadcast(root,{...opts,studioFactory:()=>({setParked:value=>{parked=value;},dispose(){}}),
  request:async ({action})=>{requests.push(action);return {live:story,now};}});
 for(const outcome of ['stop','end','new-player','access-revoked']){
  const staff=outcome==='end'||outcome==='access-revoked';
  owner=staff;open=true;now=at-45000;win.localStorage.clear();win.sessionStorage.clear();
  story={id:'test-'+staff,startedAt:now,endsAt:now+3600000,vocals:[],hours:3,tracks:[{surah:79,reciter:ids[0],duration:60}]};
  let pauses=0;
  context.quranPlayback.state={status:'playing'};
  context.quranPlayback.pause=()=>{pauses++;context.quranPlayback.state.status='paused';};
  const show=()=>staff?context.showRadioPreview(host,options):context.showRadioListener(host,options);
  await show();await Promise.resolve();
  const launch=host.querySelector('[data-track=stream]');
  assert.ok(!launch.disabled);
  assert.equal(pauses,0,'Opening the radio page alone must not interrupt a surah');
  launch.click();assert.equal(pauses,1,'An explicit Listen action pauses the personal player once');
  assert.ok(element.src.endsWith('opening.mp3'));
  now+=4833;element.currentTime=element.duration;element.onended();
  const song=element.src,original=element,n=plays.length;
  now+=12500;element.currentTime=12.5;element.ontimeupdate();
  if(staff){
   host.querySelector('[data-radio-tab="program"]').click();
   assert.equal(host.querySelectorAll('[data-programme] li').length,1);
   const liveRow=host.querySelector('[data-programme] [aria-current=true]');
   assert.ok(liveRow.textContent.includes(index.surahs[78].name));
   assert.ok(liveRow.textContent.includes('1:00'));
   host.querySelector('[data-radio-tab="air"]').click();
   assert.equal(plays.length,n);assert.equal(element.paused,false);
  }else assert.equal(host.querySelector('[data-programme]'),null);
  open=false;context.stopRadioPreview({keepLive:true});host.textContent='home';
  assert.equal(element.paused,false,'Leaving radio while listening must retain the playing element');
  assert.equal(parked,true);assert.equal(host.querySelector('.radio-preview'),null);
  context.stopRadioPreview({keepLive:true});
  const revoke=listener;
  // The ranking shortcut must return to the same live player, including a
  // verified team's session. It must not choose the desk for public audio.
  const path=context.radioReturnHref();
  assert.equal(path,staff?'#radio':'#radio?listen=1');
  if(staff){owner=false;assert.equal(context.radioReturnHref(),'#radio?listen=1');owner=true;}
  else{owner=true;assert.equal(context.radioReturnHref(),'#radio?listen=1');owner=false;}
  open=true;
  if(path==='#radio')await context.showRadioPreview(host,options);
  else await context.showRadioListener(host,options);
  assert.equal(parked,false);assert.equal(element,original);assert.equal(plays.length,n);assert.equal(element.paused,false);
  open=false;context.stopRadioPreview({keepLive:true});host.textContent='home';
  if(outcome==='stop'){
   // Exercise the real support route while the radio is parked. Only identity and data are fixtures.
   let checked=false;
   const support=vm.createContext({location:{hash:'#support'},URLSearchParams,uiLeaf,t:key=>key,title:()=>'<h1></h1>',
    ownerVerified:()=>false,ownerNeedsMfa:()=>false,
    verifyOwner:async()=>{if(!checked){checked=true;throw Error('offline');}return false;},
    accountAuthClient:()=>({auth:{}}),createSupportRpc:()=>()=>{},APP_VERSION:628,prepareSupportPhoto:()=>{},
    mountSupportPanel:node=>{node.textContent='connected';return ()=>{};}
   });
   const binding=await fs.readFile(new URL('../dist/js/support.js',import.meta.url),'utf8');
   vm.runInContext(binding.replace(/^import.*$/gm,'').replace(/^export /gm,''),support);
   await support.showSupport(host);
   assert.ok(host.querySelector('#support-retry'));
   assert.equal(original.paused,false);
   win.dispatchEvent(new win.Event('online'));await new Promise(r=>setImmediate(r));
   assert.equal(host.querySelector('#support-root').textContent,'connected');
   assert.equal(original.paused,false);assert.equal(plays.length,n);
   support.stopSupport();
  }
  for(let turn=0;turn<5;turn++){
   const offHome=context.mountHomeRadioEntry(entryHost,{publicQuiz:true});
   assert.equal(win.document.querySelectorAll('#radio-home-player').length,1);
   offHome();
   assert.equal(win.document.querySelectorAll('#radio-home-player').length,0);
   for(const page of ['more','knowledge','quran','adhkar','prayer','support','account','qibla','radio?quiz=live','more','home']){
    context.stopRadioPreview({keepLive:true});host.textContent=page;
    await Promise.resolve();
    assert.equal(element,original);assert.equal(element.paused,false,page);assert.equal(plays.length,n);
   }
   open=true;await show();assert.equal(host.querySelectorAll('.radio-preview').length,1);
   assert.equal(parked,false);assert.equal(element,original);assert.equal(plays.length,n);
   open=false;win.document.dispatchEvent(new win.Event('visibilitychange'));
   assert.equal(original.paused,false,'Hash changed before the radio teardown');
   context.stopRadioPreview({keepLive:true});host.textContent='home';
  }

  const leaveForAir=context.mountHomeRadioEntry(entryHost,{publicQuiz:true});
  const card=win.document.getElementById('radio-home-player');
  assert.ok(card?.classList.contains('is-playing'));
  assert.equal(card.querySelectorAll('a').length,1,'One link opens the radio from the dock');
  assert.equal(card.querySelector('.radio-dock-title svg').getAttribute('aria-hidden'),'true');
  assert.equal(card.querySelectorAll('.radio-dock-actions button').length,2);
  const wave=card.querySelector('.radio-dock-open > .radio-dock-wave');
  assert.equal(wave?.getAttribute('aria-hidden'),'true');
  const lines=Array.from(wave.querySelectorAll('g > path'),line=>line.getAttribute('d'));
  assert.equal(lines.length,2);
  assert.match(lines[0],/^M1 20c4 0 6 8/);
  assert.match(lines[1],/^M1 20c5 0 7 -10/);
  for(const line of lines){
   const parts=line.split('c');
   assert.equal(parts.length,3);
   assert.equal(parts[1],parts[2],'The two halves of each curve meet without a jump');
  }
  assert.equal(wave.getAttribute('viewBox'),'0 0 34 40');
  assert.equal(card.querySelector('.rs-meter'),null);
  const signal=card.querySelector('.radio-dock-brand svg');
  assert.equal(signal?.getAttribute('aria-hidden'),'true');
  assert.equal(signal.outerHTML,entryHost.querySelector('.home-radio-beacon svg').outerHTML,'The mini-player uses the same signal as the home entry');
  assert.equal(card.querySelector('strong').textContent,index.surahs[78].name);
  await tick(30000);assert.equal(requests.at(-1),'headline');
  now=at-1000;element.currentTime=39.167;await tick(2000);now=at+300;await tick(2000);
  assert.match(element.src,/Muhammad_Ramadan/);assert.equal(plays.length,n+1);
  assert.match(card.querySelector('strong').textContent,/Азан · Иша/);
  assert.equal(card.querySelector('.radio-dock-wave'),wave,'The transition to the adhan keeps the same waveform');
  assert.equal(card.querySelector('small').textContent,'Мухаммад Рамадан Саад');
  assert.ok(context.radioAdhan({key:'Isha',at}));
  now+=142000;element.currentTime=element.duration;element.onended();
  // The local call spans three track boundaries. The programme continued on air.
  atPosition(2.467);assert.equal(element.src,song);assert.equal(element,original);
  assert.equal(card.querySelector('strong').textContent,index.surahs[78].name);
  leaveForAir();assert.equal(win.document.getElementById('radio-home-player'),null);
  open=true;
  if(staff){
   owner=false;radioHint=true;
   assert.equal(context.radioReturnHref(),'#radio');
   unavailable=true;
   await context.showRadioPreview(host,{...options,verify:async()=>false});
   assert.ok(host.querySelector('[data-radio-check]'));
   assert.equal(host.querySelector('[data-radio-tab]'),null);
   assert.equal(original.paused,false);assert.equal(plays.length,n+2);
   unavailable=false;
   await context.showRadioPreview(host,{...options,verify:async()=>{owner=true;return true;}});
   radioHint=false;
   assert.equal(element,original);assert.equal(element.paused,false);
  }else await show();
  assert.equal(parked,false);assert.equal(plays.length,n+2);
  assert.equal(host.querySelector('[data-track=stream]'),launch);
  assert.equal(launch.getAttribute('aria-pressed'),'true');
  open=false;context.stopRadioPreview({keepLive:true});host.textContent='home';
  if(outcome==='end'){
   story=null;await tick(30000);
  }else if(outcome==='access-revoked'){
   owner=false;radioHint=false;revoke();
   assert.equal(host.querySelector('.radio-private'),null,'Revoking access cannot replace Home');
  }else if(outcome==='new-player'){
   claimPlayback({});
  }else{
   const leaveHome=context.mountHomeRadioEntry(entryHost,{publicQuiz:true});
   const stop=win.document.querySelector('#radio-home-player [data-stop-radio]');
   const toggle=win.document.querySelector('#radio-home-player [data-toggle-radio]');
   assert.ok(toggle);toggle.click();assert.equal(element.paused,true);
   assert.equal(toggle.dataset.mode,'play');atPosition(2.467);
   assert.ok(!toggle.closest('#radio-home-player').classList.contains('is-playing'),'Paused radio has a quiet signal');
   now+=7000;await tick(2000);assert.equal(element.paused,true);atPosition(2.467);
   toggle.click();assert.equal(element.paused,false);atPosition(9.467);
   assert.ok(toggle.closest('#radio-home-player').classList.contains('is-playing'),'The signal follows actual playback');
   assert.ok(stop);stop.click();assert.equal(win.document.getElementById('radio-home-player'),null);
   leaveHome();
  }
  await Promise.resolve();
  assert.ok(element.paused);assert.equal(host.textContent,'home');assert.equal(intervals.size,0);
 }
 // Listener on a build where the library is still rolling out to ordinary accounts.
 {
  const {radioTimeline}=await import('../dist/js/radio-rotation.js');
  const start=Date.parse('2026-12-17T17:24:00Z'),zone='Asia/Yekaterinburg';
  open=true;owner=false;now=start;win.localStorage.clear();win.sessionStorage.clear();
  configureReciterRollout({now:()=>now});
  const first=continuousDay(start,zone,{at:start,sequence:0,curated:true,mixed:true});
  const next=continuousDay(start,zone,first.next);
  const position=(plan,origin)=>{
   const locate=radioTimeline(plan.tracks,plan.until-origin);
   for(let ms=0;ms<plan.until-origin;){
    const point=locate(ms/1000);
    if(point.key==='stream'&&!reciterIsAvailable(plan.tracks[point.index].reciter)){
     const item=plan.tracks[point.index];
     return {at:origin+point.from+4000,url:scheduledRadioUrl(item.reciter,item.surah,item.duration)};
    }
    ms=point.until;
   }
   throw Error('Fixture must include a scheduled pre-release recording');
  };
  const slot=position(first,start),tomorrow=position(next,first.until);
  story={id:'rolling',continuous:true,originAt:start,startedAt:start,zone,dayUntil:first.until,
   endsAt:first.until+300000,nextCursor:first.next,vocals:[],hours:24,tracks:first.tracks};
  now=slot.at;
  const opts={...options,readClock:()=>({times:{},zone,format:String}),load:async()=>index};
  const before=plays.length;
  let loads=0;
  const retryOptions={...opts,load:async()=>{if(++loads===1)throw Error('catalog unavailable');return index;}};
  const disposeAfterRetry=await context.showRadioListener(host,retryOptions);
  const retry=host.querySelector('[data-retry-radio-index]');
  assert.ok(retry,'A failed catalogue load must offer a new attempt on this page');
  retry.click();retry.click();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(loads,2);assert.equal(plays.length,before);
  assert.ok(host.querySelector('.rs-broadcast.on-air'));
  disposeAfterRetry();
  assert.equal(intervals.size,0);
  await context.showRadioListener(host,opts);await Promise.resolve();
  assert.equal(plays.length,before);
  assert.ok(host.querySelector('.rs-broadcast.on-air'));
  host.querySelector('[data-track=stream]').click();
  assert.equal(element.src,slot.url);atPosition(4);
  const original=element;
  open=false;context.stopRadioPreview({keepLive:true});host.textContent='home';
  open=true;await context.showRadioListener(host,opts);await Promise.resolve();
  assert.equal(element,original);assert.equal(plays.length,before+1);
  now=tomorrow.at;element.currentTime=element.duration;element.onended();
  assert.equal(element.src,tomorrow.url);atPosition(4);
  context.stopRadioPreview();
  assert.equal(intervals.size,0);
  configureReciterRollout({firstPublicAt:0});
  console.log('PASS: public radio opening, scheduled source + offset, retained player and next-day rollover.');
 }
 context.mountRadioStation=origStation;context.mountBroadcast=origBroadcast;
 win.setInterval=nativeSet;win.clearInterval=nativeClear;
 console.log('PASS continuing live radio on Home, local Isha and resumption, re-entry, stop and server end for listener and team');
}
win.happyDOM.abort();
const app=await fs.readFile(new URL('../dist/js/app.js',import.meta.url),'utf8');
assert.ok(app.includes('if(!teamPreviewVerified())stopRadioPreview();render();}teamPreviewNews.refresh();'),'Successful verification must not destroy the parked player');
assert.match(app,/competition-radio-link.*radioReturnHref\(\)/);
const auth=await fs.readFile(new URL('../dist/js/owner-auth.js',import.meta.url),'utf8');
assert.ok(app.includes("else if(currentRoute==='radio')"));assert.ok(auth.includes("'#radio'"));assert.ok(app.includes("if(currentRoute!=='radio'||radioQuizRoute)stopRadioPreview({keepLive:personalDataAllowed()})"));
console.log('PASS: verified team radio gates and revocation; stable tab/header/pane identity, retained reciter/quiz state, keyboard navigation, visible busy state, one scan, tab changes during work, cancellation/retry, measured programme and audition.');
