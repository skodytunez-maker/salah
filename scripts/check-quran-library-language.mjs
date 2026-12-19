import {readingTheme,readingOptions} from '../dist/js/home-theme.js';
import {mushafSwipe} from '../dist/js/quran-mushaf-core.js';
import {readerOpening,readerLine} from '../dist/js/quran-reader-script.js';
import{reciterIsAvailable,visibleReciters}from '../dist/js/quran-reciters.js';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import{Window}from '../tests/staff/node_modules/happy-dom/lib/index.js';
import*as language from '../dist/js/i18n.js';
import*as labels from '../dist/js/quran-ui.js';
import ru from '../dist/js/i18n/quran/ru.js';
import en from '../dist/js/i18n/quran/en.js';
import{validPosition,searchSurahs,searchTranslation}from '../dist/js/quran-data.js';
import{RECITERS,reciterInfo,reciterHasSurah,reciterOptions}from '../dist/js/quran-reciters.js';
import{esc}from '../dist/js/ui.js';
const sourceIndex=JSON.parse(await fs.readFile(new URL('../dist/data/quran-index.json',import.meta.url),'utf8')),surah=JSON.parse(await fs.readFile(new URL('../dist/data/quran/1.json',import.meta.url),'utf8'));
assert.deepEqual(Object.keys(en).sort(),Object.keys(ru).sort(),'The complete English Quran UI must not be covered up by Russian fallback');
const parameters=value=>new Set(Object.values(typeof value==='string'?{value}:value).flatMap(text=>[...text.matchAll(/\{([a-zA-Z][a-zA-Z0-9]*)\}/g)].map(match=>match[1])));
for(const code of ['en','az','tg','uz','kk','de','ar']){const catalogue=(await import('../dist/js/i18n/quran/'+code+'.js')).default;assert.deepEqual(Object.keys(catalogue).sort(),Object.keys(ru).sort(),code+' must have the complete Quran key set');for(const key of Object.keys(ru))assert.deepEqual([...parameters(catalogue[key])].sort(),[...parameters(ru[key])].sort(),code+' changed parameters for '+key);}
const load=async(name,context)=>{const source=await fs.readFile(new URL('../dist/js/'+name,import.meta.url),'utf8');vm.runInContext(source.replace(/^import[^\n]*\n/gm,'').replace(/export /g,'').replaceAll('import.meta.url',JSON.stringify('https://salah.invalid/js/'+name)),context,{filename:name});};
const turns=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve();};
language.setInterfaceLanguage('ru');

// Use the actual reader and its actual Arabic/Russian data. All audio/content
// loaders are counted stubs; locale updates must leave their state untouched.
const w=new Window({url:'https://salah.invalid/#quran?surah=1&ayah=2'}),doc=w.document,host=doc.createElement('main');doc.body.append(host);
const storage=new Map(),frames=[],listeners=new Set(),actions={audio:0,seek:0,writes:0,loads:0,scriptMounts:0,scriptUpdates:0,scrolls:0,downloads:0,pickerMounts:0};
const arabicMeaningId='quranenc.arabic_mokhtasar';
const foreignId='quranenc.english_saheeh',clipboard=[],sharedCards=[];let chooseMeaning=null;
const foreignMeaning={id:foreignId,number:1,language:'en',author:'Test source author',publisher:'Test publisher',version:'test-version',source:'https://example.invalid/meaning-source',verses:surah.verses.map(verse=>({ayah:verse.ayah,translation:'Meaning fixture '+verse.ayah,footnotes:'Source note '+verse.ayah}))};
const arabicMeaning={...foreignMeaning,edition:arabicMeaningId,language:'ar',direction:'rtl',verses:surah.verses.map(verse=>({ayah:verse.ayah,translation:'النص التجريبي '+verse.ayah,footnotes:'ملاحظة '+verse.ayah}))};
let state={surah:{number:1},meta:sourceIndex.surahs[0],ayah:2,status:'playing',reciter:'ar.alafasy',positionSeconds:20,durationSeconds:300};
const playback={get state(){return state;},subscribe(fn){listeners.add(fn);fn(state);return()=>listeners.delete(fn);},start(){actions.audio++;},stop(){actions.audio++;},toggle(){actions.audio++;},pause(){actions.audio++;},seek(){actions.seek++;}};
import {mountMinute} from '../dist/js/quran-minute.js';
import {mountWeek} from '../dist/js/listening-week.js';
const ctx=vm.createContext({readingTheme,readingOptions,mountMinute,mountWeek,mountPageCoverage:()=>()=>{},mushafSwipe,readerOpening,readerLine,reciterIsAvailable,visibleReciters,...language,...labels,document:doc,window:w,location:w.location,history:w.history,URLSearchParams,Intl,AbortController,read:(key,fallback)=>storage.has(key)?storage.get(key):fallback,write:(key,value)=>{actions.writes++;storage.set(key,value);return true;},
 RECITERS,reciterInfo,reciterHasSurah,reciterOptions,normalizeReciterFavorites:()=>[],RECITER_FAVORITES_KEY:'favorites',esc,toast(){},actionIcon:()=>'<svg aria-hidden="true"></svg>',actionLabel:(_name,text)=>'<svg aria-hidden="true"></svg><span>'+esc(text)+'</span>',
 loadIndex:async()=>{actions.loads++;return sourceIndex;},loadSurah:async()=>{actions.loads++;return surah;},validPosition,applyApprovedReciters:async()=>{},quranPlayback:playback,readingPositions:()=>({}),readReadingPosition:()=>null,saveReadingPosition:()=>true,readListeningPosition:()=>null,readResumeAfterDismiss:()=>null,
 QURAN_TRANSLATION_IDS:['ru.kuliev',foreignId,arabicMeaningId],BUNDLED_TRANSLATION_ID:'ru.kuliev',quranTranslations:{list:async()=>[foreignMeaning],loadSurah(id,number,{signal}={}){assert.ok(id===foreignId||id===arabicMeaningId);assert.equal(number,1);assert.equal(signal?.aborted||false,false);actions.loads++;return Promise.resolve(id===arabicMeaningId?arabicMeaning:foreignMeaning);}},mountQuranTranslationPicker(_button,{onSelect}){actions.pickerMounts++;chooseMeaning=onSelect;return()=>{};},
 navigator:{clipboard:{writeText:async text=>clipboard.push(text)}},showAyahCard:(view,verse,meta)=>sharedCards.push({view,verse,meta}),
 quranSectionTabs:()=>'<button id="quran-open-listening-scanner"></button>',mushafEntry:()=>'',mushafUrl:page=>'#quran?view=mushaf&page='+page,printedPageForPosition:()=>1,broadcastButton:()=>'',bindQuranBroadcast(){},minimizeQuranBroadcast(){},closeDailyAyah(){},mountDailyAyah(){},showListeningScanner(){},quranDownloadsMarkup:()=>'',mountQuranDownloads:()=>()=>{},
 hasOwnTranscription:()=>true,readingTranscription:(_surah,verse)=>verse.transliteration,ownTranscriptionNote:'Original source note',arabicWithHints:verse=>esc(verse.arabic),TAJWEED_RULES:{},readerScriptGuide:()=>'',mountReaderScript:()=>{actions.scriptMounts++;return{update(){actions.scriptUpdates++;},dispose(){}};},mountReaderDownload:()=>({reset(){actions.downloads++;},dispose(){}}),estimatedAudioBytes:()=>1048576,
 createReaderFollow:()=>()=>null,mountReadingProgress:()=>({follow(){},dispose(){}}),matchMedia:()=>({matches:false,addEventListener(){}}),setTimeout:fn=>{frames.push(fn);return frames.length;},clearTimeout(){},requestAnimationFrame:fn=>{frames.push(fn);return frames.length;},mountRecognition(){},mountMushaf(){},mountListeningShare(){},mountReciterLibrary(){},
 console});
await load('quran.js',ctx);
// Same physical direction and threshold as Mushaf. Test actual touch handlers.
const swipeShell=doc.createElement('section');
swipeShell.innerHTML='<div class="quran-verses"><p></p><button></button></div><div class="quran-opening"></div>';
doc.body.append(swipeShell);
const passage=swipeShell.querySelector('p'),startUrl=w.location.hash;
const touchEvent=(node,name,x,y,extra=false)=>{
 const e=new w.Event('touch'+name,{bubbles:true}),finger={identifier:1,clientX:x,clientY:y};
 e.touches=name==='end'?[]:extra?[finger,{identifier:2}]:[finger];e.changedTouches=[finger];node.dispatchEvent(e);
};
const swipe=(node,dx,dy=0)=>{touchEvent(node,'start',160,200);touchEvent(node,'end',160+dx,200+dy);};
for(const n of [1,2,57,113,114]){
 const remove=ctx.bindSurahSwipe(swipeShell,n,(surah,ayah)=>'#quran?surah='+surah+'&ayah='+ayah+'&offline=1',()=>true);
 for(const step of [1,-1]){
  const expected=n+step;
  swipe(passage,100*step);
  assert.equal(w.location.hash,expected>0&&expected<=114?'#quran?surah='+expected+'&ayah=1&offline=1':startUrl);
  w.location.hash=startUrl;
 }
 swipe(passage,24);swipe(passage,110,150);swipe(swipeShell.querySelector('button'),120);
 touchEvent(passage,'start',110,200);touchEvent(passage,'move',112,251);touchEvent(passage,'end',248,206);
 touchEvent(passage,'start',110,200);touchEvent(passage,'move',160,213,true);touchEvent(passage,'end',249,205);
 touchEvent(passage,'start',110,200);touchEvent(passage,'cancel',150,200);touchEvent(passage,'end',250,200);
 assert.equal(w.location.hash,startUrl);remove();swipe(passage,140);assert.equal(w.location.hash,startUrl);
}
swipeShell.remove();
await ctx.showQuran(host);
const shell=host.querySelector('.quran-reader'),arabic=host.querySelector('#quran-ayah-2 .quran-arabic'),translation=host.querySelector('#quran-ayah-2 .quran-translation'),transcription=host.querySelector('#quran-ayah-2 .quran-transliteration'),readerSelect=host.querySelector('[data-quran-option=reciter]'),editionSelect=host.querySelector('[data-quran-option=transcriptionEdition]'),jump=host.querySelector('#quran-verse-number'),options=host.querySelector('.quran-reading-options'),bookmark=host.querySelector('[data-bookmark-ayah="2"]'),more=host.querySelector('#quran-ayah-2 details');
assert.equal(host.querySelectorAll('.quran-meaning-picker-open').length,1,'A surah keeps exactly one existing translation picker');assert.ok(options.querySelector('.quran-meaning-picker-open'),'The picker stays inside Aa → text and authors');
const text={arabic:arabic.textContent,translation:translation.textContent,transcription:transcription.textContent},hash=w.location.hash,saved=JSON.stringify([...storage]),baseline={...actions},frameCount=frames.length;
assert.equal(translation.lang,'ru');assert.equal(translation.dir,'ltr');assert.equal(arabic.lang,'ar');assert.equal(arabic.dir,'rtl');
readerSelect.value='ar.husary';editionSelect.value='source';jump.value='6';jump.focus();options.open=true;more.open=true;shell.scrollTop=83;
for(const code of ['en','az','tg','uz','kk','de','ar','ru']){
 language.setInterfaceLanguage(code);
 assert.equal(host.querySelector('.quran-reader'),shell);assert.equal(host.querySelector('#quran-ayah-2 .quran-arabic'),arabic);assert.equal(arabic.textContent,text.arabic);assert.equal(translation.textContent,text.translation);assert.equal(transcription.textContent,text.transcription);assert.equal(translation.lang,'ru');assert.equal(translation.dir,'ltr');
 assert.equal(host.querySelector('[data-quran-option=reciter]'),readerSelect);assert.equal(readerSelect.value,'ar.husary');assert.equal(editionSelect.value,'source');assert.equal(editionSelect.querySelector('[value=source]').textContent,language.t('quranUi.originalFormat'));assert.equal(editionSelect.querySelector('span'),null,'Native options contain plain labels');
 assert.equal(host.querySelector('#quran-verse-number'),jump);assert.equal(jump.value,'6');assert.equal(doc.activeElement,jump);assert.equal(options.open,true);assert.equal(more.open,true);assert.equal(shell.scrollTop,83);assert.equal(w.location.hash,hash);assert.equal(JSON.stringify([...storage]),saved);assert.deepEqual(actions,baseline);assert.equal(frames.length,frameCount);
 assert.equal(host.querySelector('.quran-reader-top>a>span').textContent,language.t('nav.quran'));assert.equal(host.querySelector('#quran-current-verse').textContent,language.t('quranUi.currentPlayingAyah',{number:2}));assert.equal(bookmark.getAttribute('aria-label'),language.t('quranUi.bookmarkAyah',{number:2}));assert.equal(host.querySelector('.quran-surah-heading h1').textContent,language.t('quranUi.surahName1'));
}
// Explicitly selecting a meaning edition may update its paragraphs and source
// notes. It must retain the original Quran object for audio and Arabic reading.
const audioBeforeSelection=actions.audio,seekBeforeSelection=actions.seek,arabicBeforeSelection=arabic.textContent,notes=host.querySelector('#quran-ayah-2 .quran-translation-notes');
await chooseMeaning(foreignId,{signal:new AbortController().signal});assert.equal(host.querySelector('#quran-ayah-2 .quran-translation'),translation);assert.equal(translation.textContent,foreignMeaning.verses[1].translation);assert.equal(translation.lang,'en');assert.equal(translation.dir,'ltr');assert.equal(notes.hidden,false);assert.equal(notes.querySelector('p').textContent,foreignMeaning.verses[1].footnotes);assert.equal(arabic.textContent,arabicBeforeSelection);assert.equal(host.querySelector('#quran-ayah-2 .quran-arabic'),arabic);assert.equal(jump.value,'6');assert.equal(options.open,true);assert.equal(shell.scrollTop,83);assert.equal(actions.audio,audioBeforeSelection);assert.equal(actions.seek,seekBeforeSelection);assert.equal(w.location.hash,hash);
await chooseMeaning(arabicMeaningId,{signal:new AbortController().signal});
assert.equal(translation.lang,'ar');assert.equal(translation.dir,'rtl');assert.equal(notes.dir,'rtl');assert.equal(translation.textContent,arabicMeaning.verses[1].translation);assert.equal(arabic.textContent,arabicBeforeSelection);assert.equal(actions.audio,audioBeforeSelection);assert.equal(actions.seek,seekBeforeSelection);
await chooseMeaning(foreignId,{signal:new AbortController().signal});assert.equal(translation.dir,'ltr');assert.equal(notes.dir,'ltr');
const foreignState={...actions},foreignSaved=JSON.stringify([...storage]),foreignFrameCount=frames.length;
for(const code of ['en','az','tg','uz','kk','de','ar','ru']){language.setInterfaceLanguage(code);assert.equal(translation.textContent,foreignMeaning.verses[1].translation);assert.equal(translation.lang,'en');assert.equal(notes.querySelector('p').textContent,foreignMeaning.verses[1].footnotes);assert.equal(host.querySelector('#quran-ayah-2 .quran-arabic'),arabic);assert.equal(arabic.textContent,arabicBeforeSelection);assert.deepEqual(actions,foreignState);assert.equal(JSON.stringify([...storage]),foreignSaved);assert.equal(frames.length,foreignFrameCount);}
language.setInterfaceLanguage('en');host.querySelector('[data-copy-ayah="2"]').click();await turns();assert.equal(clipboard.length,1);assert.ok(clipboard[0].includes(surah.verses[1].arabic));assert.ok(clipboard[0].includes(foreignMeaning.verses[1].translation));assert.ok(clipboard[0].includes(foreignMeaning.verses[1].footnotes));assert.ok(clipboard[0].includes(foreignMeaning.author));assert.ok(clipboard[0].includes(foreignMeaning.source));assert.doesNotMatch(clipboard[0],/Kuliyev|Kuliev|Кулиев/,'A selected foreign meaning must not inherit the bundled Russian author credit');
host.querySelector('[data-share-ayah="2"]').click();assert.equal(sharedCards.length,1);assert.notEqual(sharedCards[0].view,surah);assert.equal(sharedCards[0].view.translationInfo,foreignMeaning);assert.equal(sharedCards[0].verse.translation,foreignMeaning.verses[1].translation);assert.equal(sharedCards[0].verse.translationFootnotes,foreignMeaning.verses[1].footnotes);assert.equal(sharedCards[0].verse.arabic,surah.verses[1].arabic);assert.equal(surah.verses[1].translation,text.translation,'The original audio/scripture object is never rewritten');
ctx.stopQuran();const detached=shell.textContent;language.setInterfaceLanguage('ru');assert.equal(shell.textContent,detached);assert.equal(listeners.size,0);
// Reopening a previously selected edition exercises the initial foreign branch.
await ctx.showQuran(host);const foreignParagraph=host.querySelector('#quran-ayah-2 p.quran-translation'),reopenedArabic=host.querySelector('#quran-ayah-2 .quran-arabic');assert.equal(foreignParagraph.textContent,foreignMeaning.verses[1].translation);assert.equal(foreignParagraph.lang,'en');assert.equal(reopenedArabic.textContent,surah.verses[1].arabic);const reopenedState={...actions};language.setInterfaceLanguage('ar');assert.equal(host.querySelector('#quran-ayah-2 p.quran-translation'),foreignParagraph);assert.equal(foreignParagraph.textContent,foreignMeaning.verses[1].translation);assert.deepEqual(actions,reopenedState);ctx.stopQuran();language.setInterfaceLanguage('ru');
// A saved Arabic surah must open before an unavailable separately selected
// meaning responds. Never show the bundled meaning under a foreign selection.
const originalMeaningLoader=ctx.quranTranslations.loadSurah,pendingMeanings=[];
ctx.quranTranslations.loadSurah=(id,number,{signal}={})=>new Promise((resolve,reject)=>pendingMeanings.push({id,number,signal,resolve,reject}));
const savedPreferences=storage.get('quran-preferences');storage.set('quran-preferences',{...savedPreferences,translationEdition:foreignId,arabic:false,translation:true});
await ctx.showQuran(host);const offlineShell=host.querySelector('.quran-reader'),offlineArabic=host.querySelector('#quran-ayah-2 .quran-arabic'),offlineMeaning=host.querySelector('#quran-ayah-2 p.quran-translation');
assert.ok(offlineShell,'The Arabic reader opens while the meaning request is unresolved');assert.equal(offlineArabic.textContent,surah.verses[1].arabic);assert.equal(offlineShell.classList.contains('hide-arabic'),false,'A translation-only preference cannot produce a blank offline reader');assert.equal(offlineMeaning.textContent,'');assert.equal(offlineShell.classList.contains('hide-translation'),true);assert.equal(host.querySelector('[data-reader-meaning-status]').textContent,language.t('quranTranslations.loading'));assert.equal(host.querySelector('[data-share-ayah="2"]').disabled,true);assert.equal(host.querySelector('[data-copy-ayah="2"]').disabled,true);assert.equal(host.querySelector('.quran-translation-credit'),null);
pendingMeanings[0].reject(Error('provider unavailable'));await turns();assert.equal(host.querySelector('.quran-reader'),offlineShell);assert.equal(offlineMeaning.textContent,'');assert.equal(host.querySelector('[data-reader-meaning-status]').textContent,language.t('offlineAudioUi.translationUnavailableOffline'));const meaningRequests=pendingMeanings.length;language.setInterfaceLanguage('ar');assert.equal(pendingMeanings.length,meaningRequests);assert.equal(host.querySelector('#quran-ayah-2 .quran-arabic'),offlineArabic);assert.equal(offlineArabic.textContent,surah.verses[1].arabic);
const audioBeforeOfflineTap=actions.audio;host.querySelector('#quran-play-surah').click();assert.equal(actions.audio,audioBeforeOfflineTap+1,'Missing meaning never disables the existing audio control');
ctx.stopQuran();language.setInterfaceLanguage('ru');await ctx.showQuran(host);const cancelledShell=host.querySelector('.quran-reader');ctx.stopQuran();assert.equal(pendingMeanings[1].signal.aborted,true);const cancelledMarkup=cancelledShell.innerHTML;pendingMeanings[1].resolve(foreignMeaning);await turns();assert.equal(cancelledShell.innerHTML,cancelledMarkup,'A late source response cannot repaint a disposed reader');
storage.set('quran-preferences',savedPreferences);ctx.quranTranslations.loadSurah=originalMeaningLoader;
// The actual library search passes cancellation through to the selected source.
// Late workers are deliberately allowed to resolve after abort in this fixture
// so that stale UI and controller-finally isolation are exercised as well.
const pendingSearches=[],searchMetadataCalls={count:0},canonicalQuran=JSON.stringify(surah),searchAudio=actions.audio;
ctx.AbortController=AbortController;ctx.searchSurahs=searchSurahs;ctx.searchTranslation=searchTranslation;ctx.offlineTextCount=async()=>0;ctx.loadSearch=async()=>[{surah:1,ayah:1,text:'edition bundled result'}];
ctx.quranTranslations.searchRows=(edition,{signal})=>new Promise((resolve,reject)=>pendingSearches.push({edition,signal,resolve,reject}));ctx.quranTranslations.list=async()=>{searchMetadataCalls.count++;return[foreignMeaning];};
const pickerMountsBeforeLibrary=actions.pickerMounts;w.location.hash='#quran';await ctx.showQuran(host);await turns();
for(const code of ['ru','en','az','tg','uz','kk','de','ar']){language.setInterfaceLanguage(code);assert.ok(host.querySelector('.quran-library-tools'));assert.ok(host.querySelector('#quran-results'));assert.equal(host.querySelector('.quran-meaning-picker-open'),null,'The general Quran screen must not duplicate the existing Aa translation control');assert.equal(host.querySelector('#quran-save-texts'),null,'Whole-book text downloads remain inside Mushaf, not on the general screen');assert.equal(host.querySelector('.quran-offline'),null);}assert.equal(actions.pickerMounts,pickerMountsBeforeLibrary,'The general screen does not mount an invisible picker');language.setInterfaceLanguage('ru');

// Every real library row follows the interface language without remounting it.
const stableLibrary=host.querySelector('.quran-library'),stableRows=[...host.querySelectorAll('.quran-surah-row')],stableSearch=host.querySelector('#quran-search'),libraryActions={...actions},librarySource=JSON.stringify(sourceIndex);
assert.equal(stableRows.length,114);host.scrollTop=91;stableSearch.hidden=false;stableSearch.value='retained draft';stableSearch.focus();
for(const code of ['ru','en','az','tg','uz','kk','de','ar']){
 language.setInterfaceLanguage(code);assert.equal(host.querySelector('.quran-library'),stableLibrary);assert.equal(host.querySelector('#quran-search'),stableSearch);assert.equal(doc.activeElement,stableSearch);assert.equal(stableSearch.value,'retained draft');assert.equal(host.scrollTop,91);
 for(const [i,row]of stableRows.entries()){const meta=sourceIndex.surahs[i],name=language.t('quranUi.surahName'+meta.number);assert.equal(host.querySelectorAll('.quran-surah-row')[i],row);assert.equal(row.querySelector('strong').textContent,name);assert.equal(row.querySelector('.quran-surah-arabic').textContent,meta.arabicName);assert.equal(row.querySelector('.quran-surah-number').textContent,String(meta.number));assert.equal(row.getAttribute('href'),'#quran?surah='+meta.number+'&ayah=1');assert.ok(searchSurahs(sourceIndex,name).some(s=>s.number===meta.number),code+' name is searchable: '+meta.number);if(['en','az','uz','de'].includes(code))assert.doesNotMatch(name,/\p{Script=Cyrillic}/u);}
 assert.deepEqual(actions,libraryActions);assert.equal(JSON.stringify(sourceIndex),librarySource);
}
language.setInterfaceLanguage('ru');stableSearch.value='';

const selectMeaningInsideSurah=async id=>{w.location.hash='#quran?surah=1&ayah=2';await ctx.showQuran(host);assert.ok(host.querySelector('.quran-reading-options .quran-meaning-picker-open'));await chooseMeaning(id,{signal:new AbortController().signal});w.location.hash='#quran';await ctx.showQuran(host);await turns();};
const beginQuery=value=>{const input=host.querySelector('#quran-search');if(input.hidden)host.querySelector('#quran-search-open').click();input.value=value;input.dispatchEvent(new w.Event('input',{bubbles:true}));return frames.at(-1)();};
const firstSearch=beginQuery('first');await turns();assert.equal(pendingSearches.length,1);assert.equal(pendingSearches[0].signal.aborted,false);
const searchInput=host.querySelector('#quran-search');searchInput.value='second';searchInput.dispatchEvent(new w.Event('input',{bubbles:true}));assert.equal(pendingSearches[0].signal.aborted,true,'A new keystroke aborts the previous scan before the debounce expires');const secondSearch=frames.at(-1)();await turns();assert.equal(pendingSearches.length,2);const searchStatus=host.querySelector('#quran-results').textContent,metadataBeforeLate=searchMetadataCalls.count;
pendingSearches[0].resolve([{surah:1,ayah:1,text:'first stale result'}]);await firstSearch;assert.equal(host.querySelector('#quran-results').textContent,searchStatus);assert.equal(searchMetadataCalls.count,metadataBeforeLate,'Aborted work does not start a further metadata request');assert.equal(pendingSearches[1].signal.aborted,false,'Old finally cannot clear the new search controller');
language.setInterfaceLanguage('ar');assert.equal(pendingSearches.length,2,'Changing UI language does not start another search');pendingSearches[1].resolve([{surah:1,ayah:2,text:'second result'}]);await secondSearch;assert.equal(host.querySelector('.quran-result p').textContent,'second result');assert.equal(host.querySelector('.quran-result p').lang,'en');assert.ok(host.querySelector('.quran-search-source').textContent.includes(foreignMeaning.author));
const emptyPending=beginQuery('third');await turns();searchInput.value='';searchInput.dispatchEvent(new w.Event('input',{bubbles:true}));assert.equal(pendingSearches[2].signal.aborted,true);await frames.at(-1)();const emptyFirst=host.querySelector('#quran-results').firstElementChild,scansAfterEmpty=pendingSearches.length;pendingSearches[2].reject(new DOMException('Aborted','AbortError'));await emptyPending;assert.equal(host.querySelector('#quran-results').firstElementChild,emptyFirst);assert.equal(pendingSearches.length,scansAfterEmpty,'An empty query renders the existing index without scanning a translation');
await beginQuery('1:2');assert.equal(pendingSearches.length,scansAfterEmpty,'An exact Quran reference never downloads a meaning search corpus');assert.equal(host.querySelector('.quran-result').getAttribute('href'),'#quran?surah=1&ayah=2');
const editionPending=beginQuery('edition');await turns();await selectMeaningInsideSurah('ru.kuliev');assert.equal(pendingSearches[3].signal.aborted,true);assert.equal(host.querySelector('.quran-result p').textContent,'edition bundled result');const bundledResults=host.querySelector('#quran-results').innerHTML;pendingSearches[3].resolve([{surah:1,ayah:1,text:'edition stale foreign result'}]);await editionPending;assert.equal(host.querySelector('#quran-results').innerHTML,bundledResults);
await beginQuery('');const beforeEmptyEdition=pendingSearches.length;await selectMeaningInsideSurah(foreignId);assert.equal(pendingSearches.length,beforeEmptyEdition,'Choosing a source inside a surah with an empty library query does not scan its verses');
const closePending=beginQuery('close');await turns();host.querySelector('#quran-search-close').click();assert.equal(pendingSearches[4].signal.aborted,true);const closedResults=host.querySelector('#quran-results').innerHTML;pendingSearches[4].resolve([{surah:1,ayah:1,text:'close stale result'}]);await closePending;assert.equal(host.querySelector('#quran-results').innerHTML,closedResults);
const tabPending=beginQuery('tab');await turns();host.querySelector('[data-quran-tab=juz]').click();assert.equal(pendingSearches[5].signal.aborted,true);const tabResults=host.querySelector('#quran-results').firstElementChild;pendingSearches[5].resolve([{surah:1,ayah:1,text:'tab stale result'}]);await tabPending;assert.equal(host.querySelector('#quran-results').firstElementChild,tabResults);
const routePending=beginQuery('route');await turns();const routeResults=host.querySelector('#quran-results').innerHTML;ctx.stopQuran();assert.equal(pendingSearches[6].signal.aborted,true);pendingSearches[6].resolve([{surah:1,ayah:1,text:'route stale result'}]);await routePending;assert.equal(host.querySelector('#quran-results').innerHTML,routeResults);assert.equal(JSON.stringify(surah),canonicalQuran);assert.equal(actions.audio,searchAudio);assert.equal(listeners.size,0);

// Text-only Quran navigation must not wait for an unrelated reader catalogue.
host.querySelector('#quran-search-close')?.click();host.querySelector('[data-quran-tab=surahs]')?.click();ctx.stopQuran();
const readinessBefore539={audio:actions.audio,seek:actions.seek,writes:actions.writes,scripture:JSON.stringify(surah)},pendingCatalogue539=[];
const originalApproved539=ctx.applyApprovedReciters,originalIndex539=ctx.loadIndex,originalReciters539=ctx.mountReciterLibrary,originalShare539=ctx.mountListeningShare,originalMushaf539=ctx.mountMushaf,originalRecognition539=ctx.mountRecognition;
ctx.applyApprovedReciters=(_rows,options)=>new Promise(resolve=>pendingCatalogue539.push({options,resolve}));
const readyTurns539=async()=>{for(let n=0;n<5;n++)await new Promise(resolve=>setImmediate(resolve));};
w.location.hash='#quran';let libraryDone539=false;const openLibrary539=ctx.showQuran(host).then(()=>libraryDone539=true);await readyTurns539();
assert.ok(host.querySelector('.quran-library'),'An available surah index must render while the unrelated reader-catalogue request is unresolved');
assert.equal(libraryDone539,true);assert.equal(host.querySelectorAll('.quran-surah-row').length,114);assert.equal(pendingCatalogue539.length,0,'Text-only list navigation does not initiate a reader-catalogue request');await openLibrary539;
{
 const initial=language.getLanguage(),translate=ctx.translateQuranUi;
 let scans=0;
 ctx.translateQuranUi=root=>{scans++;return translate(root);};
 language.setInterfaceLanguage('en');scans=0;
 host.querySelector('[data-quran-tab=surahs]').click();
 assert.equal(scans,0,'Newly generated library labels already have the requested language');
 const row=host.querySelector('.quran-surah-row');
 for(const code of ['en','ar','ru',initial]){
  language.setInterfaceLanguage(code);
  assert.equal(host.querySelector('.quran-surah-row'),row);
  assert.equal(row.querySelector('strong').textContent,language.t('quranUi.surahName1'));
  assert.equal(host.querySelector('[data-quran-tab=juz]').textContent,language.t('quranUi.juz'));
  assert.equal(host.querySelector('#quran-search').placeholder,language.t('quranUi.searchPlaceholder'));
 }
 ctx.translateQuranUi=translate;
}
host.querySelector('[data-quran-tab=juz]').click();assert.equal(host.querySelectorAll('.quran-juz-card').length,30);host.querySelector('[data-quran-tab=bookmarks]').click();assert.ok(host.querySelector('#quran-results'));host.querySelector('[data-quran-tab=surahs]').click();assert.equal(host.querySelectorAll('.quran-surah-row').length,114);
for(const code of ['en','ar','ru']){language.setInterfaceLanguage(code);assert.equal(host.querySelector('.quran-surah-copy>strong').textContent,language.t('quranUi.surahName1'));}assert.equal(pendingCatalogue539.length,0);
for(const hash of ['#quran?view=unknown','#quran?reciter=ar.alafasy']){w.location.hash=hash;await ctx.showQuran(host);assert.equal(host.querySelectorAll('.quran-surah-row').length,114);assert.equal(pendingCatalogue539.length,0);}
let mounts539={reciters:0,share:0,mushaf:0,recognition:0};ctx.mountReciterLibrary=()=>{mounts539.reciters++;return()=>{};};ctx.mountListeningShare=()=>{mounts539.share++;return()=>{};};ctx.mountMushaf=()=>{mounts539.mushaf++;return()=>{};};ctx.mountRecognition=()=>{mounts539.recognition++;return()=>{};};
for(const[hash,key]of [['#quran?view=reciters','reciters'],['#quran?listen=fixture','share']]){
 w.location.hash=hash;const waiting=ctx.showQuran(host);await readyTurns539();assert.equal(mounts539[key],0,'Reader-dependent screens keep their catalogue prerequisite');assert.equal(pendingCatalogue539.length,1);assert.equal(pendingCatalogue539[0].options.updateExisting,false,'An active playback source keeps its protected reader');
 pendingCatalogue539.shift().resolve([]);await waiting;assert.equal(mounts539[key],1);
}
for(const[hash,key]of [['#quran?view=mushaf&page=2','mushaf'],['#quran?view=recognize','recognition']]){w.location.hash=hash;await ctx.showQuran(host);assert.equal(mounts539[key],1);assert.equal(pendingCatalogue539.length,0,'Existing independent Mushaf/recognition routes remain independent');}
// A reader route still waits for approved audio metadata,but leaving it opens
// the text list immediately and an old result cannot replace that newer view.
storage.set('quran-preferences',{...storage.get('quran-preferences'),translationEdition:'ru.kuliev'});
w.location.hash='#quran?surah=1&ayah=2';const staleReader539=ctx.showQuran(host);await readyTurns539();assert.equal(pendingCatalogue539.length,1);assert.equal(host.querySelector('.quran-reader'),null);
w.location.hash='#quran';await ctx.showQuran(host);const stableList539=host.querySelector('.quran-library'),stableSearch539=host.querySelector('#quran-search');assert.ok(stableList539);stableSearch539.hidden=false;stableSearch539.value='kept draft';stableSearch539.focus();
pendingCatalogue539.shift().resolve([]);await staleReader539;assert.equal(host.querySelector('.quran-library'),stableList539);assert.equal(host.querySelector('#quran-search'),stableSearch539);assert.equal(stableSearch539.value,'kept draft');assert.equal(doc.activeElement,stableSearch539);
host.querySelector('#quran-search-close').click();
w.location.hash='#quran?surah=1&ayah=2';const actualReader539=ctx.showQuran(host);await readyTurns539();assert.equal(pendingCatalogue539.length,1);pendingCatalogue539.shift().resolve([]);await actualReader539;assert.ok(host.querySelector('.quran-reader'));assert.equal(host.querySelector('#quran-ayah-2 .quran-arabic').textContent,surah.verses[1].arabic);
w.location.hash='#quran?view=reciters';const detached539=ctx.showQuran(host);await readyTurns539();ctx.stopQuran();w.location.hash='#more';host.innerHTML='<div data-other-route>Menu</div>';const otherRoute539=host.firstElementChild;pendingCatalogue539.shift().resolve([]);await detached539;assert.equal(host.firstElementChild,otherRoute539,'A late catalogue reply cannot paint after navigation away');
// The actual surah index remains necessary; no fabricated index/list is shown.
let releaseIndex539;ctx.loadIndex=()=>new Promise(resolve=>releaseIndex539=resolve);w.location.hash='#quran';const indexWait539=ctx.showQuran(host);await readyTurns539();assert.equal(host.querySelector('.quran-library'),null);assert.equal(pendingCatalogue539.length,0);releaseIndex539(sourceIndex);await indexWait539;assert.equal(host.querySelectorAll('.quran-surah-row').length,114);

// A hash change can precede the app's queued route-disposal event. Resolve and
// error callbacks must still belong to the destination that started them.
for(const outcome539 of ['resolve','reject']){
 let settleIndex539;ctx.loadIndex=()=>new Promise((resolve,reject)=>settleIndex539=outcome539==='resolve'?()=>resolve(sourceIndex):()=>reject(Error('offline')));
 w.location.hash='#quran';const abandonedIndex539=ctx.showQuran(host);await readyTurns539();w.location.hash='#more';host.innerHTML='<div data-new-destination>Menu</div>';const keptDestination539=host.firstElementChild;
 settleIndex539();await abandonedIndex539;assert.equal(host.firstElementChild,keptDestination539,'A delayed index '+outcome539+' cannot paint into a newer hash before disposal');
}
ctx.loadIndex=originalIndex539;
w.location.hash='#quran?view=reciters';const beforeDisposal539=ctx.showQuran(host);await readyTurns539();const mountsBeforeDisposal539=mounts539.reciters;w.location.hash='#more';host.innerHTML='<div data-new-destination>Menu</div>';const keptBeforeDisposal539=host.firstElementChild;pendingCatalogue539.shift().resolve([]);await beforeDisposal539;assert.equal(host.firstElementChild,keptBeforeDisposal539);assert.equal(mounts539.reciters,mountsBeforeDisposal539);
const originalSurah539=ctx.loadSurah;let releaseSurah539;ctx.loadSurah=()=>new Promise(resolve=>releaseSurah539=resolve);
w.location.hash='#quran?surah=1&ayah=2';const lateSurah539=ctx.showQuran(host);await readyTurns539();pendingCatalogue539.shift().resolve([]);await readyTurns539();w.location.hash='#more';host.innerHTML='<div data-new-destination>Menu</div>';const keptAfterSurah539=host.firstElementChild;releaseSurah539(surah);await lateSurah539;assert.equal(host.firstElementChild,keptAfterSurah539);ctx.loadSurah=originalSurah539;

assert.equal(actions.audio,readinessBefore539.audio);assert.equal(actions.seek,readinessBefore539.seek);assert.equal(JSON.stringify(surah),readinessBefore539.scripture);assert.equal(actions.writes,readinessBefore539.writes,'Opening destinations does not change saved preferences or reading data');
ctx.stopQuran();ctx.applyApprovedReciters=originalApproved539;ctx.loadIndex=originalIndex539;ctx.mountReciterLibrary=originalReciters539;ctx.mountListeningShare=originalShare539;ctx.mountMushaf=originalMushaf539;ctx.mountRecognition=originalRecognition539;
console.log('PASS: real114-surah list/juz/bookmarks open independently of optional reader refresh;dependent audio routes,late-navigation fences,index readiness,language,search draft,scripture and active playback retained. Controlled DOM,not phone latency.');

language.setInterfaceLanguage('ru');await w.happyDOM.close();

// A language change during microphone permission / recording must keep the same
// capture session, timer, source list and result surface. No voice is uploaded.
const rw=new Window({url:'https://salah.invalid/#quran?view=recognize'}),rdoc=rw.document,rhost=rdoc.createElement('main');rdoc.body.append(rhost);
const recordActions={permission:0,pause:0,start:0,stop:0,trackStop:0,fetch:0,focus:0},timers=new Map();let timerId=0,grant,recorder;
const stream={getTracks:()=>[{stop(){recordActions.trackStop++;}}]};
class Recorder{static isTypeSupported(){return true;}constructor(input){assert.equal(input,stream);this.state='inactive';recorder=this;}start(){this.state='recording';recordActions.start++;}stop(){this.state='inactive';recordActions.stop++;}}
const recordCtx=vm.createContext({reciterIsAvailable,visibleReciters,...language,...labels,document:rdoc,window:rw,location:rw.location,esc,reciterInfo,reciterImageUrl:path=>path,RECITERS,
 quranPlayback:{pause(){recordActions.pause++;}},validRecognitionCatalog:()=>true,resampleRecognition:()=>null,setForegroundAudio(){recordActions.focus++;},
 navigator:{mediaDevices:{getUserMedia:()=>{recordActions.permission++;return new Promise(resolve=>{grant=resolve;});}}},MediaRecorder:Recorder,AbortController,URL,Blob,fetch:()=>{recordActions.fetch++;return new Promise(()=>{});},loadRecognitionData:()=>new Promise(()=>{}),
 setTimeout:fn=>{timers.set(++timerId,fn);return timerId;},clearTimeout:id=>timers.delete(id),setInterval:fn=>{timers.set(++timerId,fn);return timerId;},clearInterval:id=>timers.delete(id),console});
await load('quran-recognition.js',recordCtx);const stopRecognition=recordCtx.mountRecognition(rhost,sourceIndex),recordButton=rhost.querySelector('#recognition-record'),status=rhost.querySelector('#recognition-status'),result=rhost.querySelector('#recognition-result');
recordButton.click();await turns();assert.equal(recordActions.permission,1);const permissionState={...recordActions};
language.setInterfaceLanguage('en');assert.equal(rhost.querySelector('#recognition-record'),recordButton);assert.equal(rhost.querySelector('#recognition-result'),result);assert.equal(status.textContent,language.t('quranUi.recognitionAllowMicrophone'));assert.deepEqual(recordActions,permissionState);
grant(stream);await turns();assert.equal(recorder.state,'recording');assert.equal(recordActions.start,1);const recordingState={...recordActions},timerCount=timers.size;
for(const code of ['ru','en','az','tg','uz','kk','de','ar']){language.setInterfaceLanguage(code);assert.equal(recorder.state,'recording');assert.equal(recordButton.getAttribute('aria-label'),language.t('quranUi.recognitionStopLabel'));assert.equal(recordButton.querySelector('strong').textContent,language.t('quranUi.recognitionStop'));assert.equal(status.textContent,language.t('quranUi.recognitionListening',{count:8}));assert.equal(timers.size,timerCount);assert.deepEqual(recordActions,recordingState);}
rhost.querySelector('#recognition-cancel').click();assert.equal(recordActions.stop,1);assert.equal(recordActions.trackStop,1);const afterCancel={...recordActions};stopRecognition();const afterDispose={...recordActions};language.setInterfaceLanguage('ru');assert.deepEqual(recordActions,afterDispose);assert.equal(timers.size,0);assert.equal(afterCancel.start,1);await rw.happyDOM.close();
console.log('PASS: real Quran reader and recognition UI switch all 8 interface languages without changing scripture, Russian content direction, native options, drafts/focus/bookmarks/scroll, position/storage, audio, fonts, microphone capture, worker preparation or timers; complete Quran namespace and identical parameter sets. Fake DOM, no browser/device claim.');

