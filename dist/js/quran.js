import{readingTheme,readingOptions}from './home-theme.js';
import{quickAccess}from './quick-access.js';
import{t,getLanguage,getLocale,subscribeLanguage}from './i18n.js';
import{uiLeaf,uiTextAttributes,uiAttribute,setUiLabel,setUiAttribute,clearUiLabel,translateQuranUi,translateReciterGroups,quranModal,downloadErrorKey}from './quran-ui.js';
import{readingPositions,readReadingPosition,saveReadingPosition,mountReadingProgress,mountPageCoverage}from './quran-reading-progress.js';
import{mountRecognition}from './quran-recognition.js';
import{mountMushaf,mushafEntry}from './quran-mushaf.js';
import{mountReaderScript,readerScriptGuide,readerOpening,readerLine}from './quran-reader-script.js';
import{mountReaderDownload}from './quran-reader-download.js';
import{mushafUrl,mushafSwipe}from './quran-mushaf-core.js';
import{printedPageForPosition}from './quran-mushaf-print.js';
import{applyApprovedReciters}from './approved-catalog.js';
import{readListeningPosition,readResumeAfterDismiss}from './quran-listening-progress.js';
import{mountDailyAyah,showAyahCard,closeDailyAyah}from './quran-ayah-card.js';
import{actionIcon,actionLabel}from './action-icons.js';
import{createReaderFollow}from './quran-reader-follow.js';
import{mountListeningShare,showListeningScanner}from './quran-listen-share.js';
import{mountReciterLibrary,saveReciterFavorite,quranSectionTabs}from './quran-reciter-library.js';
import{RECITER_FAVORITES_KEY,normalizeReciterFavorites}from './quran-reciter-favorites.js';
import{broadcastButton,bindQuranBroadcast,minimizeQuranBroadcast}from './quran-broadcast.js';
import{hasOwnTranscription,readingTranscription,ownTranscriptionNote}from './quran-transcription.js';
import{arabicWithHints,TAJWEED_RULES}from './tajweed.js';
import{RECITERS,reciterInfo,reciterHasSurah,reciterOptions,reciterIsAvailable}from './quran-reciters.js';
import{read,write}from './storage.js';
import{esc,toast,modal}from './ui.js';
import{loadIndex,loadSurah,loadSearch,validPosition,searchSurahs,searchTranslation,estimatedAudioBytes}from './quran-data.js';
import{quranPlayback}from './quran-session.js';
import{quranDownloadsMarkup,mountQuranDownloads}from './quran-downloads.js';
import{quranTranslations,QURAN_TRANSLATION_IDS,BUNDLED_TRANSLATION_ID}from './quran-translations.js';
import{mountQuranTranslationPicker}from './quran-translation-picker.js';
let stopPageCoverage=null,stopReaderSwipe=null,activeMeaning=null,unmountTranslationPicker=null,readerMeaningController=null;
let unmountRecognition=null,unmountDownloads=null,unmountReciters=null,unmountListeningShare=null,unmountMushaf=null,readerScript=null;
const reciterFavorites=()=>normalizeReciterFavorites(read(RECITER_FAVORITES_KEY,[]),RECITERS);
let activeSurah=null,host=null,index=null,generation=0,libraryTab='surahs',query='',searchTimer=null,searchGeneration=0,searchController=null,readingProgress=null,saveTimer=null,lastPosition=null,unsubscribePlayback=null,readerDownload=null,unmountUi=null,repaintReaderLabels=null;
const defaults={transcriptionEdition:'salah-preview',translationEdition:'ru.kuliev',arabicEdition:'quran-uthmani',hints:true,arabic:true,translation:true,transliteration:false,numbers:true,arabicSize:34,textSize:20,theme:'dark',reciter:'ar.alafasy'};
function saveReader(next){
 return write('quran-preferences',readingOptions(read('quran-preferences',{}),next));
}
function preferences(){
 const saved=read('quran-preferences',{}),p={...defaults};
 for(const key of ['arabic','translation','transliteration','numbers','hints'])if(typeof saved?.[key]==='boolean')p[key]=saved[key];
 if(!p.arabic&&!p.translation&&!p.transliteration)p.translation=true;
 if([28,34,40,48].includes(saved?.arabicSize))p.arabicSize=saved.arabicSize;
 if([18,20,24,28].includes(saved?.textSize))p.textSize=saved.textSize;
 const theme=readingTheme(saved,'light');
 if(['light','dark','system'].includes(theme))p.theme=theme;
 if(RECITERS.some(r=>r.id===saved?.reciter)&&reciterIsAvailable(saved.reciter))p.reciter=saved.reciter;
 if(QURAN_TRANSLATION_IDS.includes(saved?.translationEdition))p.translationEdition=saved.translationEdition;if(saved?.arabicEdition==='quran-uthmani')p.arabicEdition=saved.arabicEdition;
 if(['source','salah-preview'].includes(saved?.transcriptionEdition))p.transcriptionEdition=saved.transcriptionEdition;
 return p
}
function positionUrl(surah,ayah=1){return '#quran?surah='+surah+'&ayah='+ayah}
function bookmarks(unreadable=[]){const saved=read('quran-bookmarks',[],null);return Array.isArray(saved)?saved.filter(v=>validPosition(index,v)):unreadable}
function toggleBookmark(b,surah){
 const n=Number(b.dataset.bookmarkAyah),saved=bookmarks(null);
 if(!saved){toast(t('quranUi.bookmarkFailed'));return}
 const marked=saved.some(v=>v.surah===surah&&v.ayah===n);
 const next=marked?saved.filter(v=>v.surah!==surah||v.ayah!==n):[{surah,ayah:n},...saved];
 if(!write('quran-bookmarks',next)){toast(t('quranUi.bookmarkFailed'));return}
 b.setAttribute('aria-pressed',String(!marked));b.textContent=marked?'☆':'★'
}
function savePosition(){clearTimeout(saveTimer);if(lastPosition&&index&&validPosition(index,lastPosition)){if(!saveReadingPosition(index,lastPosition))toast(t('quranUi.positionFailed'));const params=new URLSearchParams(location.hash.split('?')[1]||'');if(!params.has('view')&&Number(params.get('surah'))===lastPosition.surah){params.set('ayah',String(lastPosition.ayah));history.replaceState(history.state,'','#quran?'+params.toString());}}lastPosition=null}
function cancelTranslationSearch(){searchController?.abort();searchController=null;}
export function stopQuran(){stopPageCoverage?.();stopPageCoverage=null;stopReaderSwipe?.();stopReaderSwipe=null;readerMeaningController?.abort();readerMeaningController=null;cancelTranslationSearch();unmountTranslationPicker?.();unmountTranslationPicker=null;activeMeaning=null;unmountUi?.();unmountUi=null;repaintReaderLabels=null;minimizeQuranBroadcast();readingProgress?.dispose();readingProgress=null;unmountRecognition?.();unmountRecognition=null;readerScript?.dispose();readerScript=null;unmountMushaf?.();unmountMushaf=null;closeDailyAyah();unmountListeningShare?.();unmountListeningShare=null;unmountReciters?.();unmountReciters=null;unmountDownloads?.();unmountDownloads=null;generation++;searchGeneration++;clearTimeout(searchTimer);savePosition();unsubscribePlayback?.();unsubscribePlayback=null;readerDownload?.dispose();readerDownload=null;document.body.classList.remove('quran-focus')}
export async function showQuran(container){
 const destination=new URLSearchParams(location.hash.split('?')[1]||'');
 if(container===host&&destination.get('view')==='mushaf'&&!destination.has('listen')&&unmountMushaf?.navigateTo?.(destination.get('page')))return;
 stopQuran();host=container;unmountUi=subscribeLanguage(paintQuranLabels);const token=generation,requestedHash=location.hash;
 host.innerHTML="<section class=\"panel section\"><h2>"+(uiLeaf('nav.quran'))+"</h2><p class=\"muted\">"+(uiLeaf('quranUi.libraryOpening'))+"</p></section>";
 try{
  // The text index does not depend on remote reader metadata.
  const needsReciters=!['mushaf','recognize'].includes(destination.get('view'))&&(destination.has('surah')||destination.has('listen')||destination.get('view')==='reciters');
  const results=await Promise.all([loadIndex(),needsReciters?applyApprovedReciters(RECITERS,{updateExisting:!['playing','loading'].includes(quranPlayback.state.status)}):Promise.resolve()]);if(token!==generation||location.hash!==requestedHash)return;index=results[0];
  const params=new URLSearchParams(requestedHash.split('?')[1]||''),surah=Number(params.get('surah')),ayah=params.has('ayah')?Number(params.get('ayah')):readReadingPosition(index,surah)?.ayah||1;
  if(params.has('listen')){unmountListeningShare=mountListeningShare(host,index,location.hash);return;}
  if(params.get('view')==='recognize'){unmountRecognition=mountRecognition(host,index);return;}
  if(params.get('view')==='mushaf'){unmountMushaf=mountMushaf(host,index,params.get('page'));return;}
  if(params.has('surah')){
   if(!validPosition(index,{surah,ayah})){host.innerHTML="<section class=\"panel section\"><h2>"+(uiLeaf('quranUi.invalidAyah'))+"</h2><a class=\"button\" href=\"#quran\">"+(uiLeaf('quranUi.backSurahs'))+"</a></section>";return}
   const data=await loadSurah(surah);if(token!==generation||location.hash!==requestedHash)return;const chosen=params.get('reciter');if(RECITERS.some(r=>r.id===chosen)&&reciterHasSurah(chosen,surah))saveReader({...preferences(),reciter:chosen});const edition=preferences().translationEdition;
   if(edition===BUNDLED_TRANSLATION_ID)reader(data,ayah,token,params.get('offline')==='1');
   else{
    const controller=new AbortController();readerMeaningController=controller;
    const opened=reader(data,ayah,token,params.get('offline')==='1',{unavailable:true,pending:true,edition,verses:[]});
    // Arabic and saved audio never wait for a separately selected meaning.
    void quranTranslations.loadSurah(edition,surah,{signal:controller.signal}).then(meaning=>{
     if(!controller.signal.aborted&&token===generation&&preferences().translationEdition===edition)opened.setMeaning(meaning);
    }).catch(()=>{if(!controller.signal.aborted&&token===generation&&preferences().translationEdition===edition)opened.setMeaning({unavailable:true,edition,verses:[]});});
   }
  }else if(params.get('view')==='reciters'){unmountReciters=mountReciterLibrary(host,index,params.get('reciter'),params.get('filter'));}else library()
 }catch{if(token!==generation||location.hash!==requestedHash)return;host.innerHTML="<section class=\"panel section\"><h2>"+(uiLeaf('quranUi.textUnavailable'))+"</h2><p class=\"muted\">"+(uiLeaf('quranUi.offlineTextHint'))+"</p><button class=\"button\" id=\"quran-retry\">"+(uiLeaf('common.retry'))+"</button><a class=\"text-button\" href=\"#quran\">"+(uiLeaf('quranUi.backSurahs'))+"</a></section>";host.querySelector('#quran-retry').onclick=()=>showQuran(host)}
}
function surahCards(rows){
 // Read once per render. Reopening the list must pick up newly saved positions.
 const saved=readingPositions(index),last=readReadingPosition(index);
 return rows.map(s=>surahCard(s,saved[s.number]||(last?.surah===s.number?last.ayah:1))).join('');
}
function surahCard(s,ayah){return '<a class="quran-surah-row" href="'+positionUrl(s.number,ayah)+'"><span class="quran-surah-number">'+s.number+'</span><span class="quran-surah-copy"><strong>'+uiLeaf('quranUi.surahName'+s.number)+'</strong><small>'+uiLeaf('quranUi.ayahsCount',{count:s.ayahs})+' · '+(ayah>1?uiLeaf('quranUi.fromAyah',{number:ayah}):uiLeaf(s.revelation==='Meccan'?'quranUi.meccan':'quranUi.medinan'))+'</small></span><span class="quran-surah-arabic" dir="rtl" lang="ar">'+esc(s.arabicName)+'</span></a>'}
function readingResume(position){return position?'<a class="quran-reading-resume" href="'+positionUrl(position.surah,position.ayah)+'">'+actionIcon('book')+'<span><strong>'+uiLeaf('quranUi.resumeReading')+'</strong><small>'+uiLeaf('quranUi.positionDetail',{name:t('quranUi.surahName'+position.surah),number:position.ayah})+'</small></span>'+actionIcon('next')+'</a>':''}

function verseResult(v){const s=index.surahs[v.surah-1];return '<a class="quran-result" href="'+positionUrl(v.surah,v.ayah)+'"><strong>'+uiLeaf('quranUi.surahName'+s.number)+' · '+v.ayah+'</strong>'+(v.text?'<p lang="'+(v.language||'ru')+'" dir="'+(v.direction||'ltr')+'">'+esc(v.text.slice(0,220))+(v.text.length>220?'…':'')+'</p>':'')+'</a>'}
function regularResults(){
 if(libraryTab==='juz')return '<div class="quran-juz-grid">'+index.juz.map(j=>'<a class="quran-juz-card" href="'+positionUrl(j.start.surah,j.start.ayah)+"\"><strong>"+(uiLeaf('quranUi.juzPrefix'))+""+j.number+'</strong><span>'+uiLeaf('quranUi.surahName'+j.start.surah)+' · '+j.start.ayah+"</span><small>"+(uiLeaf('quranUi.untilPrefix'))+""+uiLeaf('quranUi.surahName'+j.end.surah)+' · '+j.end.ayah+'</small></a>').join('')+'</div>';
 if(libraryTab==='bookmarks'){const saved=bookmarks();return saved.length?saved.map(verseResult).join(''):"<p class=\"quran-empty\">"+(uiLeaf('quranUi.bookmarksEmpty'))+"</p>"}
 return surahCards(index.surahs)
}
function paintReciterNote(p){if(!activeSurah)return;const r=reciterInfo(p.reciter),note=host.querySelector('#quran-reciter-note');if(!note)return;
 if(!reciterHasSurah(p.reciter,activeSurah.number)){setUiLabel(note,'quranUi.recordUnavailable',{name:r.name});return;}
 clearUiLabel(note);if(r.format!=='surah')return;
 note.append(document.createTextNode(r.name+' · '+(r.riwaya?r.riwaya+' · ':'')));
 const append=(key,params)=>{const span=document.createElement('span');setUiLabel(span,key,params);note.append(span);};
 if(r.offline===false)append('quranUi.onlineOnlyPrefix');if(r.availableSurahs)append('quranUi.surahCountSuffix',{count:r.availableSurahs.length});append(r.timingRead?'quranUi.timedHighlight':'quranUi.wholeRecording');
}
function paintQuranLabels(){
 if(!host)return;translateQuranUi(host);const reading=host.querySelector('.quran-reading-resume')&&index&&readReadingPosition(index);if(reading&&index?.surahs[reading.surah-1])setUiLabel(host.querySelector('.quran-reading-resume small'),'quranUi.positionDetail',{name:t('quranUi.surahName'+reading.surah),number:reading.ayah});for(const select of host.querySelectorAll('select'))translateReciterGroups(select);
 for(const button of host.querySelectorAll('[data-quran-tab]'))setUiLabel(button,{surahs:'quranUi.surahs',juz:'quranUi.juz',bookmarks:'quranUi.bookmarks'}[button.dataset.quranTab]);
 const resume=host.querySelector('#quran-resume-listening');if(resume){setUiLabel(resume.querySelector(':scope>span'),'quranUi.resumeAudio');const heard=readListeningPosition();if(heard&&index?.surahs[heard.surah-1])setUiLabel(resume.querySelector('small'),'quranUi.positionDetail',{name:t('quranUi.surahName'+heard.surah),number:heard.ayah||1});}
 const shell=host.querySelector('.quran-reader');if(!shell||!activeSurah)return;setUiLabel(shell.querySelector('.quran-reader-top>a>span'),'nav.quran');for(const option of shell.querySelectorAll('[data-quran-option=transcriptionEdition] option'))setUiLabel(option,option.value==='source'?'quranUi.originalFormat':'quranUi.salahFormat');const meta=index.surahs[activeSurah.number-1];
 setUiLabel(shell.querySelector('.quran-surah-heading>.eyebrow'),'quranUi.surahHeader',{number:activeSurah.number,verses:t('quranUi.ayahsCount',{count:meta.ayahs}).toLocaleUpperCase(getLocale())});
 for(const input of shell.querySelectorAll('input[data-quran-option]')){const key={arabic:'quranUi.arabicText',translation:'quranUi.translation',transliteration:'quranUi.cyrillicTranscription',numbers:'quranUi.verseNumbers',hints:'quranUi.arabicHints'}[input.dataset.quranOption];if(key)setUiLabel(input.closest('label')?.querySelector('span'),key);}
 for(const option of shell.querySelectorAll('[data-quran-option=theme] option'))setUiLabel(option,'quranUi.'+({system:'system',dark:'dark',light:'light'}[option.value]));
 for(const verse of shell.querySelectorAll('.quran-verse')){const number=Number(verse.dataset.ayah);setUiAttribute(verse,'aria-label','quranUi.ayahName',{name:t('quranUi.surahName'+meta.number),number});setUiAttribute(verse.querySelector('[data-play-ayah]'),'aria-label','quranUi.listenAyah',{number});setUiAttribute(verse.querySelector('[data-bookmark-ayah]'),'aria-label','quranUi.bookmarkAyah',{number});setUiAttribute(verse.querySelector('.quran-verse-more summary'),'aria-label','quranUi.ayahActions',{number});}
 const favorite=shell.querySelector('#quran-reciter-favorite');if(favorite)setUiLabel(favorite,favorite.getAttribute('aria-pressed')==='true'?'quranUi.removeFavorite':'quranUi.favorite');
 paintReciterNote(preferences());repaintReaderLabels?.();
}

function library(){
 document.body.classList.remove('quran-focus');const last=readReadingPosition(index);const heard=readListeningPosition(),listened=heard&&index.surahs[heard.surah-1]&&heard.index<index.surahs[heard.surah-1].ayahs?heard:null;
 host.innerHTML='<section class="quran-library quran-library-compact">'+quranSectionTabs('read')+quickAccess(getLanguage())+(globalThis.document?.documentElement?.hasAttribute?.('data-home-mint')?readingResume(last):'')+mushafEntry()+'<div class="quran-top-actions">'+broadcastButton(true)+"<section class=\"ayah-day\" id=\"quran-daily-ayah\" "+(uiAttribute('quranUi.dailyAyah',{},'aria-label'))+"><span class=\"eyebrow\">"+(uiLeaf('quranUi.dailyAyah'))+"</span></section>"+(listened?'<button type="button" class="quran-continue" id="quran-resume-listening">'+actionLabel('resume',t('quranUi.resumeAudio'))+'<small>'+uiLeaf('quranUi.positionDetail',{name:t('quranUi.surahName'+listened.surah),number:listened.ayah||1})+'</small></button>':'')+'</div>'+(globalThis.document?.documentElement?.hasAttribute?.('data-home-mint')?'':readingResume(last))+"<div class=\"quran-search-field\"><label class=\"quran-search-label\" for=\"quran-search\">"+(uiLeaf('quranUi.searchLabel'))+"</label><input type=\"search\" id=\"quran-search\" "+(uiAttribute('quranUi.searchPlaceholder',{},'placeholder'))+" value=\""+esc(query)+'" autocomplete="off"'+(query?'':' hidden')+"><button type=\"button\" id=\"quran-search-close\" class=\"quran-search-close\" "+(uiAttribute('quranUi.closeSearch',{},'aria-label'))+""+(query?'':' hidden')+'>'+actionIcon('close')+"</button></div><div class=\"quran-library-tools\"><div class=\"quran-tabs\" role=\"group\" "+(uiAttribute('quranUi.libraryLabel',{},'aria-label'))+">"+[['surahs',t('quranUi.surahs')],['juz',t('quranUi.juz')],['bookmarks',t('quranUi.bookmarks')]].map(([key,label])=>'<button data-quran-tab="'+key+'" aria-pressed="'+(key===libraryTab)+'">'+label+'</button>').join('')+"</div><button type=\"button\" id=\"quran-search-open\" class=\"quran-search-open\" "+(uiAttribute('quranUi.searchLabel',{},'aria-label'))+" aria-controls=\"quran-search\" aria-expanded=\""+!!query+'">'+actionIcon('search')+'</button></div>'+'<div id="quran-results">'+regularResults()+'</div>'+sourceDetails()+'</section>';
 const resume=host.querySelector('#quran-resume-listening');if(resume)resume.onclick=async()=>{resume.disabled=true;try{const target=readListeningPosition()||listened;const data=await loadSurah(target.surah);await quranPlayback.start(data,target.reciter,target.index,true,target.offlineOnly,target.seconds,false);location.hash=positionUrl(target.surah,target.ayah||1)+'&reciter='+encodeURIComponent(target.reciter)+(target.offlineOnly?'&offline=1':'');}catch{resume.disabled=false;toast(t('quranUi.resumeListeningFailed'));}};
 mountDailyAyah(host.querySelector('#quran-daily-ayah'),index,(surah,ayah)=>quranPlayback.start(surah,preferences().reciter,ayah-1,true),{compact:true});
 unsubscribePlayback?.();unsubscribePlayback=quranPlayback.subscribe(state=>{const resume=host.querySelector('#quran-resume-listening');if(resume)resume.hidden=!!state.surah;});
 bindQuranBroadcast(host);unmountDownloads?.();unmountDownloads=null;
 host.querySelectorAll('[data-quran-tab]').forEach(b=>b.onclick=()=>{cancelTranslationSearch();searchGeneration++;clearTimeout(searchTimer);libraryTab=b.dataset.quranTab;query='';library()});
 host.querySelector('#quran-open-listening-scanner').onclick=showListeningScanner;
 const searchInput=host.querySelector('#quran-search'),searchButton=host.querySelector('#quran-search-open'),searchClose=host.querySelector('#quran-search-close');const setSearchOpen=open=>{searchInput.hidden=!open;searchClose.hidden=!open;searchButton.setAttribute('aria-expanded',String(open));if(open)searchInput.focus();else{cancelTranslationSearch();query='';searchInput.value='';searchGeneration++;clearTimeout(searchTimer);host.querySelector('#quran-results').innerHTML=regularResults();searchButton.focus();}};searchButton.onclick=()=>setSearchOpen(searchInput.hidden);searchClose.onclick=()=>setSearchOpen(false);searchInput.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();setSearchOpen(false);}};
 host.querySelector('#quran-search').oninput=e=>{cancelTranslationSearch();query=e.target.value;clearTimeout(searchTimer);const token=++searchGeneration;searchTimer=setTimeout(()=>searchResults(token),250)};
 // Library markup already uses the active language. Repaint on language changes only.
 if(query)searchResults(++searchGeneration)
}
async function searchResults(token){
 const results=host.querySelector('#quran-results');if(!results||token!==searchGeneration)return;cancelTranslationSearch();const q=query.trim();if(!q){results.innerHTML=regularResults();return}
 const ref=q.match(/^(\d{1,3})\s*[:.]\s*(\d{1,3})$/);
 if(ref){const value={surah:Number(ref[1]),ayah:Number(ref[2])};results.innerHTML=validPosition(index,value)?verseResult(value):"<p class=\"quran-empty\">"+(uiLeaf('quranUi.invalidAyahSentence'))+"</p>";return}
 const found=searchSurahs(index,q);
 const surahResults=found.length?surahCards(found):'';
 if(found.length&&/^\d+$/.test(q)){results.innerHTML=surahResults;return}
 if(/^\d+$/.test(q)){const ayah=Number(q),matches=index.surahs.filter(s=>ayah>0&&s.ayahs>=ayah);results.innerHTML=matches.length?matches.map(s=>verseResult({surah:s.number,ayah})).join(''):"<p class=\"quran-empty\">"+(uiLeaf('quranUi.nothingFound'))+"</p>";return}
 results.innerHTML=surahResults+"<p class=\"quran-empty\">"+(uiLeaf('quranUi.searchingTranslation'))+"</p>";
 const controller=new AbortController();searchController=controller;
 try{
  const edition=preferences().translationEdition;
  const rows=edition===BUNDLED_TRANSLATION_ID?await loadSearch():await quranTranslations.searchRows(edition,{signal:controller.signal});
  if(controller.signal.aborted||token!==searchGeneration||!results.isConnected||preferences().translationEdition!==edition)return;
  const info=edition===BUNDLED_TRANSLATION_ID?null:(await quranTranslations.list()).find(row=>row.id===edition);
  if(controller.signal.aborted||token!==searchGeneration||!results.isConnected||preferences().translationEdition!==edition)return;
  const matches=searchTranslation(rows,q).map(row=>({...row,language:info?.language||'ru',direction:info?.direction||'ltr'}));results.innerHTML=surahResults+'<p class="quran-search-source">'+(info?uiLeaf('quranTranslations.searchSource',{author:info.author}):uiLeaf('quranUi.searchSource'))+(matches.length===50?uiLeaf('quranUi.firstMatches'):'')+'</p>'+(matches.length?matches.map(verseResult).join(''):surahResults?'':'<p class="quran-empty">'+uiLeaf('quranUi.searchNoMatch')+'</p>');translateQuranUi(results);
 }catch{if(!controller.signal.aborted&&token===searchGeneration&&results.isConnected){results.innerHTML=surahResults+'<p class="quran-empty">'+uiLeaf('quranUi.searchUnavailable')+'</p>';translateQuranUi(results);}}
 finally{if(searchController===controller)searchController=null;}
}
function mountMeaningPicker(anchor,onSelect){
 unmountTranslationPicker?.();unmountTranslationPicker=null;if(!anchor)return;
 const button=document.createElement('button');button.type='button';button.className='button secondary quran-meaning-picker-open';setUiLabel(button,'quranTranslations.choose');
 if(anchor.matches('select'))anchor.replaceWith(button);else anchor.before(button);
 unmountTranslationPicker=mountQuranTranslationPicker(button,{getSelected:()=>preferences().translationEdition,onSelect});
}
function sourceDetails(note='',own=false){return "<details class=\"quran-sources\"><summary>"+(uiLeaf('quranUi.sources'))+"</summary>"+(note?(own?'<p>'+uiLeaf('quranUi.ownTranscriptionNote')+'</p>':'<p lang="ru" dir="ltr">'+esc(note)+'</p>'):'')+"<p>"+(activeMeaning?uiLeaf('quranTranslations.arabicSource'):uiLeaf('quranUi.sourceDescription'))+""+(own?uiLeaf('quranUi.ownTranscriptionSource'):uiLeaf('quranUi.originalTranscriptionSource'))+"</p><a href=\"https://alquran.cloud/tajweed-guide\" target=\"_blank\" rel=\"noopener\">"+(uiLeaf('quranUi.sourceTajweed'))+"</a><a href=\"https://tanzil.net\" target=\"_blank\" rel=\"noopener\">"+(uiLeaf('quranUi.sourceTanzil'))+"</a><a href=\"https://alquran.cloud/api\" target=\"_blank\" rel=\"noopener\">"+(uiLeaf('quranUi.sourceStructure'))+"</a>"+(own?"<a href=\"https://github.com/obadx/quran-transcript\" target=\"_blank\" rel=\"noopener\">"+(uiLeaf('quranUi.sourcePhonetic'))+"</a>":"<a href=\"https://www.islam.global/verouchenie/koran/\" target=\"_blank\" rel=\"noopener\">"+(uiLeaf('quranUi.sourceTranscription'))+"</a>")+"<a href=\"https://alquran.cloud/cdn\" target=\"_blank\" rel=\"noopener\">"+(uiLeaf('quranUi.sourceAudio'))+"</a><a href=\"https://everyayah.com/data/\" target=\"_blank\" rel=\"noopener\">"+(uiLeaf('quranUi.sourceOffline'))+"</a><a href=\"https://surahquran.com/quran-mp3-qari-23.html\" target=\"_blank\" rel=\"noopener\">"+(uiLeaf('quranUi.sourceTariq'))+"</a><a href=\"https://www.mp3quran.net/ru/timing-api\" target=\"_blank\" rel=\"noopener\">"+(uiLeaf('quranUi.sourceTiming'))+"</a><a href=\"https://www.mp3quran.net/ar/reciters\" target=\"_blank\" rel=\"noopener\">"+(uiLeaf('quranUi.sourceImams'))+"</a><a href=\"https://umma.ru/perevod-korana\" target=\"_blank\" rel=\"noopener\">"+(uiLeaf('quranUi.sourceRussianNames'))+"</a><a href=\"https://api.quran.com/api/v4/chapters?language=ru\" target=\"_blank\" rel=\"noopener\">"+(uiLeaf('quranUi.sourceNameMeanings'))+"</a></details>"}
function options(values,current){return values.map(n=>'<option value="'+n+'" '+(n===current?'selected':'')+'>'+n+' px</option>').join('')}
function applyPreferences(p){
 const shell=host.querySelector('.quran-reader');if(!shell)return;
 const light=p.theme==='light'||p.theme==='system'&&matchMedia('(prefers-color-scheme: light)').matches;shell.classList.toggle('quran-light',light);
 shell.style.setProperty('--quran-arabic-size',p.arabicSize+'px');shell.style.setProperty('--quran-text-size',p.textSize+'px');
 for(const key of ['arabic','translation','transliteration','numbers'])shell.classList.toggle('hide-'+key,key==='arabic'&&activeMeaning?.unavailable?false:key==='translation'&&activeMeaning?.unavailable?true:!p[key]);shell.classList.toggle('quran-whole-audio',reciterInfo(p.reciter).format==='surah');const guide=host.querySelector('.quran-hint-guide');if(guide)guide.hidden=!p.hints||!p.arabic;if(activeSurah&&shell.dataset.hints!==String(p.hints)){for(const v of activeSurah.verses){const paragraph=shell.querySelector('#quran-ayah-'+v.ayah+' .quran-arabic');if(paragraph)paragraph.innerHTML=p.hints?arabicWithHints(v):esc(v.arabic)}shell.dataset.hints=String(p.hints)}readerScript?.update(p);
 if(activeSurah&&shell.dataset.transcriptionEdition!==p.transcriptionEdition){for(const v of activeSurah.verses){const paragraph=shell.querySelector('#quran-ayah-'+v.ayah+' .quran-transliteration');const line=readerLine(activeSurah.number,v,readingTranscription(activeSurah,v,p.transcriptionEdition));
  if(paragraph)paragraph.textContent=line.text;
  if(v.ayah===1){const intro=shell.querySelector('.quran-opening .quran-transliteration');if(intro){intro.textContent=line.intro;intro.hidden=!line.intro;}}}shell.dataset.transcriptionEdition=p.transcriptionEdition;}
 const own=hasOwnTranscription(activeSurah)&&p.transcriptionEdition==='salah-preview';const origin=host.querySelector('#quran-transcription-origin');if(origin){origin.hidden=!own||!p.transliteration;setUiLabel(origin,'quranUi.transcriptionSalah');}const sources=host.querySelector('#quran-reader-sources');if(sources)sources.innerHTML=(activeMeaning&&!activeMeaning.unavailable?'<p class="quran-translation-credit">'+uiLeaf('quranTranslations.credit',{author:activeMeaning.author,publisher:activeMeaning.publisher,version:activeMeaning.version})+' <a href="'+esc(activeMeaning.source)+'" target="_blank" rel="noopener noreferrer">'+uiLeaf('quranTranslations.source')+'</a></p>':'')+sourceDetails(own?ownTranscriptionNote:activeSurah?.transliterationNote,own);
 const meaningStatus=host.querySelector('[data-reader-meaning-status]');if(meaningStatus){meaningStatus.hidden=!activeMeaning?.unavailable;if(activeMeaning?.unavailable)setUiLabel(meaningStatus,activeMeaning.pending?'quranTranslations.loading':'offlineAudioUi.translationUnavailableOffline');else clearUiLabel(meaningStatus);}
 for(const button of shell.querySelectorAll('[data-copy-ayah],[data-share-ayah]'))button.disabled=!!activeMeaning?.unavailable;
 const r=reciterInfo(p.reciter),available=reciterHasSurah(p.reciter,activeSurah.number);paintReciterNote(p);const listen=host.querySelector('#quran-play-surah'),download=host.querySelector('#quran-download-audio');if(listen)listen.disabled=!available;if(download)download.disabled=!available||r.offline===false;
 const catalog=host.querySelector('#quran-reciter-catalog');if(catalog){const limited=Array.isArray(r.availableSurahs)&&r.availableSurahs.length<114;catalog.hidden=!limited;if(catalog.dataset.reciter!==r.id){catalog.open=false;catalog.dataset.reciter=r.id;if(limited)setUiLabel(catalog.querySelector('summary'),'quranUi.availableSurahs',{count:r.availableSurahs.length});else clearUiLabel(catalog.querySelector('summary'));catalog.querySelector('.quran-reciter-surahs').innerHTML=limited?r.availableSurahs.map(n=>{const s=index.surahs[n-1];return '<a href="'+positionUrl(n)+'" '+(n===activeSurah.number?'aria-current="page"':'')+'><span>'+n+'</span>'+uiLeaf('quranUi.surahName'+s.number)+'</a>'}).join(''):''}}
}
function bindSurahSwipe(shell,number,positionUrl,isCurrent){
 let start=null;
 const blocked=()=>!isCurrent()||!shell.isConnected||window.getSelection?.()?.isCollapsed===false||
  shell.querySelector('details[open]')||document.querySelector('dialog[open]');
 const cancel=()=>{start=null;};
 const begin=e=>{
  cancel();
  if(e.touches.length!==1||e.defaultPrevented||!e.target.closest('.quran-verses,.quran-opening')||
   e.target.closest('button,a,input,select,textarea,details,summary,[contenteditable=true],[data-no-swipe]')||blocked())return;
  const t=e.touches[0];start={id:t.identifier,x:t.clientX,y:t.clientY};
 };
 const move=e=>{
  if(!start)return;
  const t=e.touches[0];
  if(e.touches.length!==1||t.identifier!==start.id||
   (Math.abs(t.clientY-start.y)>12&&Math.abs(t.clientY-start.y)>=Math.abs(t.clientX-start.x)))cancel();
 };
 const end=e=>{
  const origin=start;cancel();
  if(!origin||e.defaultPrevented||e.touches.length||e.changedTouches.length!==1||blocked())return;
  const t=e.changedTouches[0];if(t.identifier!==origin.id)return;
  const step=mushafSwipe(origin,{x:t.clientX,y:t.clientY}),next=number+step;
  if(step&&next>=1&&next<=114)location.hash=positionUrl(next,1);
 };
 const events={touchstart:begin,touchmove:move,touchend:end,touchcancel:cancel};
 for(const [name,fn]of Object.entries(events))shell.addEventListener(name,fn,{passive:true});
 return ()=>{cancel();for(const [name,fn]of Object.entries(events))shell.removeEventListener(name,fn);};
}
function openingMarkup(surah){
 const opening=readerOpening(surah.number,surah.verses[0]);
 return opening?'<div class="quran-opening"><p class="quran-arabic" dir="rtl" lang="ar">'+esc(opening)+'</p><p class="quran-transliteration" lang="ru" dir="ltr"></p></div>':'';
}
function reader(surah,ayah,token,offlineOnly=false,initialMeaning=null){
 let meaning=initialMeaning;activeMeaning=meaning;
 const readerPositionUrl=(number,verse=1)=>positionUrl(number,verse)+(offlineOnly?'&offline=1':'');
 activeSurah=surah;
 document.body.classList.add('quran-focus');const meta=index.surahs[surah.number-1],p=preferences(),saved=bookmarks();
 host.innerHTML='<section class="quran-reader"><div class="quran-reader-top"><a class="text-button" href="#quran">'+actionLabel('back',t('nav.quran'))+'</a><span class="quran-reader-title">'+uiLeaf('quranUi.surahName'+meta.number)+"<small id=\"quran-current-verse\" hidden></small></span><details class=\"quran-reading-options\"><summary "+(uiAttribute('quranUi.readingSettings',{},'aria-label'))+">Aa</summary><div class=\"quran-options-body\"><h2>"+(uiLeaf('quranUi.displayOptions'))+"</h2>"+[['arabic',t('quranUi.arabicText')],['translation',t('quranUi.translation')],['transliteration',t('quranUi.cyrillicTranscription')],['numbers',t('quranUi.verseNumbers')],['hints',t('quranUi.arabicHints')]].map(([key,label])=>'<label class="switch-row"><span>'+label+'</span><input type="checkbox" data-quran-option="'+key+'" '+(p[key]?'checked':'')+'></label>').join('')+"<h2>"+(uiLeaf('quranUi.textAuthors'))+"</h2><label class=\"field\">"+(uiLeaf('quranUi.quranText'))+"<select data-quran-option=\"arabicEdition\"><option value=\"quran-uthmani\" "+(uiTextAttributes('quranUi.uthmaniText'))+">"+(esc(t('quranUi.uthmaniText')))+"</option></select></label><label class=\"field\">"+(uiLeaf('quranUi.translationAuthor'))+"<select data-quran-option=\"translationEdition\"><option value=\"ru.kuliev\" "+(uiTextAttributes('quranUi.kuliyevEdition'))+">"+(esc(t('quranUi.kuliyevEdition')))+"</option></select></label>"+(hasOwnTranscription(surah)?"<label class=\"field\">"+(uiLeaf('quranUi.transcriptionAuthor'))+"<select data-quran-option=\"transcriptionEdition\"><option value=\"salah-preview\" "+(p.transcriptionEdition==='salah-preview'?'selected':'')+">"+(esc(t('quranUi.salahFormat')))+"</option><option value=\"source\" "+(p.transcriptionEdition==='source'?'selected':'')+">"+(esc(t('quranUi.originalFormat')))+"</option></select></label>":"<p class=\"quran-option-note\">"+(uiLeaf('quranUi.originalTranscription'))+"</p>")+"<label class=\"field\">"+(uiLeaf('quranUi.arabicSize'))+"<select data-quran-option=\"arabicSize\">"+options([28,34,40,48],p.arabicSize)+"</select></label><label class=\"field\">"+(uiLeaf('quranUi.translationSize'))+"<select data-quran-option=\"textSize\">"+options([18,20,24,28],p.textSize)+"</select></label><label class=\"field\">"+(uiLeaf('quranUi.theme'))+"<select data-quran-option=\"theme\">"+[['dark',t('quranUi.dark')],['light',t('quranUi.light')],['system',t('quranUi.system')]].map(([key,label])=>'<option value="'+key+'" '+(p.theme===key?'selected':'')+'>'+label+'</option>').join('')+"</select></label><label class=\"field\">"+(uiLeaf('player.reciter'))+"<select data-quran-option=\"reciter\">"+reciterOptions(p.reciter,reciterFavorites())+"</select></label><button type=\"button\" class=\"button secondary\" id=\"quran-reciter-favorite\">"+(uiLeaf('quranUi.favorite'))+"</button><button class=\"button secondary\" id=\"quran-download-audio\">"+uiLeaf('quranUi.audioEstimate',{size:t('downloadUi.megabytes',{value:new Intl.NumberFormat(getLocale(),{minimumFractionDigits:1,maximumFractionDigits:1}).format(estimatedAudioBytes(surah)/1048576)})})+"</button><p class=\"quran-option-note\">"+(uiLeaf('quranUi.audioEstimateNote'))+"</p><p id=\"quran-audio-download-status\" role=\"status\"></p></div></details></div><div class=\"quran-surah-heading\"><span class=\"eyebrow\">"+uiLeaf('quranUi.surahHeader',{number:surah.number,verses:t('quranUi.ayahsCount',{count:meta.ayahs}).toLocaleUpperCase(getLocale())})+'</span><h1>'+uiLeaf('quranUi.surahName'+meta.number)+'</h1><p class="quran-heading-arabic" dir="rtl" lang="ar">'+esc(meta.arabicName)+"</p><div class=\"quran-listening-actions\"><button class=\"button secondary\" id=\"quran-play-surah\"><svg class=\"quran-listen-icon\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m10 8 6 4-6 4z\" fill=\"currentColor\" stroke=\"none\"/></svg><span>"+(uiLeaf('quranUi.listenSurah'))+"</span></button>"+broadcastButton(true)+'</div><a class="text-button quran-mushaf-inline" href="'+mushafUrl(printedPageForPosition(surah.number,ayah,read('quran-mushaf-preferences',{}).edition))+"\">"+(uiLeaf('quranUi.readMushaf'))+"</a><p class=\"quran-option-note\" id=\"quran-reciter-note\"></p><details class=\"quran-reciter-catalog\" id=\"quran-reciter-catalog\" hidden><summary></summary><div class=\"quran-reciter-surahs\"></div></details><form id=\"quran-verse-jump\"><label for=\"quran-verse-number\">"+(uiLeaf('quranUi.ayahLabel'))+"</label><input id=\"quran-verse-number\" type=\"number\" min=\"1\" max=\""+meta.ayahs+'" step="1" value="'+ayah+"\" required><button class=\"text-button\">"+(uiLeaf('quranUi.go'))+"</button></form>"+readerScriptGuide()+'<p class="quran-option-note" id="quran-transcription-origin" hidden></p></div><p class="quran-option-note" data-reader-meaning-status role="status" hidden></p>'+openingMarkup(surah)+'<div class="quran-verses">'+surah.verses.map(v=>{const line=readerLine(surah.number,v,readingTranscription(surah,v,p.transcriptionEdition)),marked=saved.some(b=>b.surah===surah.number&&b.ayah===v.ayah);return '<article class="quran-verse" id="quran-ayah-'+v.ayah+'" data-ayah="'+v.ayah+'" aria-label="'+esc(t('quranUi.ayahName',{name:t('quranUi.surahName'+meta.number),number:v.ayah}))+'"><div class="quran-verse-meta"><span class="quran-ayah-number">'+surah.number+':'+v.ayah+"</span><span>"+(uiLeaf('quranUi.juzPrefix'))+""+v.juz+'</span><span class="quran-verse-playing" hidden></span></div><p class="quran-arabic" dir="rtl" lang="ar">'+esc(line.arabic)+'</p><p class="quran-transliteration" lang="ru" dir="ltr">'+esc(line.text)+'</p><p class="quran-translation" lang="'+(meaning?.language||'ru')+'" dir="'+(meaning?.direction||'ltr')+'">'+esc(meaning?meaning.verses[v.ayah-1]?.translation||'':v.translation)+'</p><details class="quran-translation quran-translation-notes" lang="'+(meaning?.language||'ru')+'" dir="'+(meaning?.direction||'ltr')+'"'+(meaning?.verses[v.ayah-1]?.footnotes?'':' hidden')+'><summary>'+uiLeaf('quranTranslations.notes')+'</summary><p>'+esc(meaning?.verses[v.ayah-1]?.footnotes||'')+'</p></details><div class="quran-verse-actions"><button data-play-ayah="'+v.ayah+'" aria-label="Слушать аят '+v.ayah+'">'+actionIcon('play')+'</button><button data-bookmark-ayah="'+v.ayah+'" aria-label="Закладка: аят '+v.ayah+'" aria-pressed="'+marked+'">'+(marked?'★':'☆')+'</button><details class="quran-verse-more"><summary aria-label="Действия с аятом '+v.ayah+'">⋯</summary><div><button data-copy-ayah="'+v.ayah+"\">"+(uiLeaf('quranUi.copy'))+"</button><button data-share-ayah=\""+v.ayah+"\">"+(uiLeaf('quranUi.share'))+"</button></div></details></div></article>"}).join('')+'</div><div class="quran-surah-navigation">'+(surah.number>1?'<a href="'+readerPositionUrl(surah.number-1)+'">'+actionIcon('back')+' '+esc(index.surahs[surah.number-2].name)+'</a>':'<span></span>')+(surah.number<114?'<a href="'+readerPositionUrl(surah.number+1)+'">'+esc(index.surahs[surah.number].name)+' '+actionIcon('next')+'</a>':'')+'</div>'+'<div id="quran-reader-sources">'+sourceDetails(surah.transliterationNote)+'</div></section>';
 function setMeaning(nextMeaning){
  if(token!==generation||!host?.isConnected)return;
  meaning=nextMeaning;activeMeaning=meaning;
  for(const verse of surah.verses){const article=host.querySelector('#quran-ayah-'+verse.ayah),paragraph=article?.querySelector('p.quran-translation'),notes=article?.querySelector('.quran-translation-notes');if(paragraph){paragraph.textContent=meaning?meaning.verses[verse.ayah-1]?.translation||'':verse.translation;paragraph.lang=meaning?.language||'ru';paragraph.dir=meaning?.direction||'ltr';}if(notes){notes.hidden=!meaning?.verses[verse.ayah-1]?.footnotes;notes.querySelector('p').textContent=meaning?.verses[verse.ayah-1]?.footnotes||'';notes.lang=meaning?.language||'ru';notes.dir=meaning?.direction||'ltr';}}
  applyPreferences(p);
 }
 mountMeaningPicker(host.querySelector('[data-quran-option=translationEdition]'),async(id,{signal})=>{
  if(!QURAN_TRANSLATION_IDS.includes(id))return false;
  const nextMeaning=id===BUNDLED_TRANSLATION_ID?null:await quranTranslations.loadSurah(id,surah.number,{signal});
  if(signal.aborted||token!==generation||!host?.isConnected)return false;
  if(!saveReader({...preferences(),translationEdition:id}))return false;
  readerMeaningController?.abort();readerMeaningController=null;cancelTranslationSearch();p.translationEdition=id;setMeaning(nextMeaning);return true;
 });
 applyPreferences(p);readerScript=mountReaderScript(host.querySelector('.quran-reader'),surah,p);bindQuranBroadcast(host);
 const showRule=e=>{const mark=e.target.closest('[data-tajweed-rule]');if(!mark||!p.hints)return;if(e.type==='keydown'&&!['Enter',' '].includes(e.key))return;if(e.type==='keydown')e.preventDefault();const rule=TAJWEED_RULES[mark.dataset.tajweedRule];if(!rule)return;quranModal('<div class="modal-heading"><h2>'+uiLeaf('quranUi.tajweed.'+mark.dataset.tajweedRule+'.title')+"</h2><button class=\"text-button\" data-close "+(uiAttribute('common.close',{},'aria-label'))+' '+uiTextAttributes('common.close')+">×</button></div><p>"+uiLeaf('quranUi.tajweed.'+mark.dataset.tajweedRule+'.description')+"</p><a class=\"text-button source-reference\" href=\"https://alquran.cloud/tajweed-guide\" target=\"_blank\" rel=\"noopener\">"+(uiLeaf('quranUi.markupSource'))+"</a>")};const shell=host.querySelector('.quran-reader');shell.addEventListener('click',showRule);shell.addEventListener('keydown',showRule);
 stopPageCoverage=mountPageCoverage(shell,{surah,edition:()=>p.hints?'tajweed':'madani',
  canTrack:()=>token===generation&&!(quranPlayback.state.surah?.number===surah.number&&['loading','playing'].includes(quranPlayback.state.status))});
 stopReaderSwipe=bindSurahSwipe(shell,surah.number,readerPositionUrl,()=>token===generation&&location.hash.startsWith('#quran?')&&Number(new URLSearchParams(location.hash.split('?')[1]).get('surah'))===surah.number);
 let highlightedAyah=null,highlightedStatus=null;
 function paintPlaybackLabels(state){
  const matches=state.surah?.number===surah.number,active=matches&&['loading','playing','paused'].includes(state.status),number=active&&Number.isInteger(state.ayah)?state.ayah:null,label=host.querySelector('#quran-current-verse');label.hidden=!active;
  if(!active)clearUiLabel(label);else if(number)setUiLabel(label,state.status==='paused'?'quranUi.currentPausedAyah':state.status==='loading'?'quranUi.currentLoadingAyah':'quranUi.currentPlayingAyah',{number});else setUiLabel(label,state.timingStatus==='loading'?'quranUi.loadingTiming':state.timingStatus==='ready'?'player.betweenAyahs':'player.wholeSurah');
  if(matches&&state.timingStatus==='unavailable'&&reciterInfo(state.reciter).format==='surah')setUiLabel(host.querySelector('#quran-reciter-note'),'quranUi.timingUnavailable');
  for(const verse of host.querySelectorAll('.quran-verse.is-playing'))setUiLabel(verse.querySelector('.quran-verse-playing'),state.status==='playing'?'quranUi.playingAyah':state.status==='paused'?'player.pausedState':'common.loading',{number:Number(verse.dataset.ayah)});
 }
 repaintReaderLabels=()=>paintPlaybackLabels(quranPlayback.state);
 const followPlayback=createReaderFollow(surah.number);
 const updatePlayback=state=>{
  if(token!==generation)return;
  const following=followPlayback(state);if(following){location.hash=following;return;}
  if(state.reciter&&state.reciter!==p.reciter&&(preferences().reciter===state.reciter||reciterInfo(p.reciter).continuousReciter===state.reciter)){saveReader({...preferences(),reciter:state.reciter});Object.assign(p,preferences());host.querySelector('[data-quran-option=reciter]').value=p.reciter;applyPreferences(p)}
  const matches=state.surah?.number===surah.number,active=matches&&['loading','playing','paused'].includes(state.status),n=active&&Number.isInteger(state.ayah)?state.ayah:null;
  paintPlaybackLabels(state);
  if(n===highlightedAyah&&state.status===highlightedStatus)return;
  if(highlightedAyah){const old=host.querySelector('#quran-ayah-'+highlightedAyah);old?.classList.remove('is-playing');old?.removeAttribute('aria-current');if(old)old.querySelector('.quran-verse-playing').hidden=true}
  if(n){const verse=host.querySelector('#quran-ayah-'+n);if(verse){verse.classList.add('is-playing');verse.setAttribute('aria-current','true');verse.dataset.playback=state.status;const label=verse.querySelector('.quran-verse-playing');label.hidden=false;setUiLabel(label,state.status==='playing'?'quranUi.playingAyah':state.status==='paused'?'player.pausedState':'common.loading',{number:n});}
   if((n!==highlightedAyah||highlightedStatus!=='playing')&&state.status==='playing'){readingProgress?.follow(n);verse?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});lastPosition={surah:surah.number,ayah:n};clearTimeout(saveTimer);saveTimer=setTimeout(savePosition,350)}
  }
  highlightedAyah=n;highlightedStatus=state.status;
 };
 unsubscribePlayback=quranPlayback.subscribe(updatePlayback);
 const favoriteControl=host.querySelector('#quran-reciter-favorite');const drawFavorite=()=>{const saved=reciterFavorites().includes(p.reciter);setUiLabel(favoriteControl,saved?'quranUi.removeFavorite':'quranUi.favorite');favoriteControl.setAttribute('aria-pressed',String(saved));};drawFavorite();favoriteControl.onclick=()=>{if(saveReciterFavorite(p.reciter)){drawFavorite();host.querySelector('[data-quran-option=reciter]').innerHTML=reciterOptions(p.reciter,reciterFavorites());translateReciterGroups(host.querySelector('[data-quran-option=reciter]'));}};
 host.querySelector('#quran-play-surah').onclick=()=>{const resume=readResumeAfterDismiss(surah,p.reciter,offlineOnly);return resume?quranPlayback.start(surah,resume.reciter,resume.index,true,offlineOnly,resume.seconds,false):quranPlayback.start(surah,p.reciter,0,true,offlineOnly);};
 host.querySelectorAll('[data-play-ayah]').forEach(b=>b.onclick=()=>quranPlayback.start(surah,p.reciter,Number(b.dataset.playAyah)-1,true,offlineOnly));
 host.querySelectorAll('[data-bookmark-ayah]').forEach(b=>b.onclick=()=>toggleBookmark(b,surah.number));
 host.querySelectorAll('[data-quran-option]').forEach(control=>control.onchange=()=>{const key=control.dataset.quranOption,value=control.type==='checkbox'?control.checked:['arabicSize','textSize'].includes(key)?Number(control.value):control.value,next={...p,[key]:value};if(!next.arabic&&!next.translation&&!next.transliteration){control.checked=true;toast(t('quranUi.keepTextVisible'));return}if(!saveReader(next)){if(control.type==='checkbox')control.checked=p[key];else control.value=p[key];toast(t('quranUi.settingsFailed'));return}Object.assign(p,next);applyPreferences(p);if(key==='reciter'){drawFavorite();readerDownload?.reset();if(quranPlayback.state.surah?.number===surah.number)quranPlayback.stop()}});
 host.querySelector('#quran-verse-jump').onsubmit=e=>{e.preventDefault();const n=Number(host.querySelector('#quran-verse-number').value);if(validPosition(index,{surah:surah.number,ayah:n})){location.hash=readerPositionUrl(surah.number,n);host.querySelector('#quran-ayah-'+n)?.scrollIntoView({block:'start'});lastPosition={surah:surah.number,ayah:n}}};
 function copyText(n){if(meaning?.unavailable)throw Error('selected_meaning_unavailable');const v=surah.verses[n-1],translated=meaning?.verses[n-1];return v.arabic+'\n\n'+(translated?.translation??v.translation)+(translated?.footnotes?'\n\n'+translated.footnotes:'')+'\n\n'+t(meaning?'quranTranslations.copyAttribution':'quranUi.copyAttribution',{name:meta.name,surah:surah.number,ayah:n})+(meaning?'\n'+t('quranTranslations.credit',{author:meaning.author,publisher:meaning.publisher,version:meaning.version})+'\n'+meaning.source:'')}
 host.querySelectorAll('[data-copy-ayah]').forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(copyText(Number(b.dataset.copyAyah)));toast(t('quranUi.copied'))}catch{toast(t('quranUi.copyFailed'))}});
 host.querySelectorAll('[data-share-ayah]').forEach(b=>b.onclick=()=>{if(meaning?.unavailable)return;const view=meaning?{...surah,translationInfo:meaning,verses:surah.verses.map((verse,i)=>({...verse,translation:meaning.verses[i].translation,translationFootnotes:meaning.verses[i].footnotes}))}:surah;showAyahCard(view,view.verses[Number(b.dataset.shareAyah)-1],meta)});
 readerDownload=mountReaderDownload(host.querySelector('.quran-reader'),surah,()=>p.reciter);paintQuranLabels();
 const playing=quranPlayback.state,initial=playing.surah?.number===surah.number&&Number.isInteger(playing.ayah)&&['loading','playing'].includes(playing.status)?playing.ayah:ayah;
 lastPosition={surah:surah.number,ayah:initial};savePosition();
 requestAnimationFrame(()=>{if(token!==generation)return;const live=quranPlayback.state,current=live.surah?.number===surah.number&&Number.isInteger(live.ayah)&&['loading','playing'].includes(live.status)?live.ayah:initial;if(current>1)host.querySelector('#quran-ayah-'+current)?.scrollIntoView({block:'start',behavior:'instant'});else window.scrollTo(0,0);readingProgress=mountReadingProgress(shell,{initialAyah:current,canTrack:()=>!(quranPlayback.state.surah?.number===surah.number&&['loading','playing'].includes(quranPlayback.state.status)),onPosition:n=>{lastPosition={surah:surah.number,ayah:n};clearTimeout(saveTimer);saveTimer=setTimeout(savePosition,350);},onFlush:savePosition});});
 return{setMeaning};
}
const systemTheme=matchMedia('(prefers-color-scheme: light)');systemTheme.addEventListener('change',()=>{if(document.body.classList.contains('quran-focus'))applyPreferences(preferences())});
