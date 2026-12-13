import{loadPrintedPage,printedPageForPosition,ensurePrintedFont,trimPrintedFonts}from './quran-mushaf-print.js';
import{arabicWithHints,hintsLegend}from './tajweed.js';
import{MUSHAF_COLOR_RULES}from './quran-mushaf-controls.js';
import{translateUi,subscribeLanguage}from './i18n.js';
import{uiLeaf,translateQuranUi}from './quran-ui.js';
const escape=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Use the same verified word cells and page fonts as the printed mushaf.
// A verse can cross a page boundary; each word retains its own page font.
export async function readerWordsForSurah(surah,edition,load=loadPrintedPage){
 const first=printedPageForPosition(surah,1,edition),last=surah===114?604:printedPageForPosition(surah+1,1,edition),verses=new Map();
 if(!first||!last)throw Error('Нет печатной разметки суры');
 for(let page=first;page<=last;page++)for(const line of await load(page,edition))for(const [s,ayah,position,glyph]of line[3]){
  if(s!==surah)continue;if(!verses.has(ayah))verses.set(ayah,[]);verses.get(ayah).push({page,position,glyph});
 }
 return verses;
}
// Split only a verified opening prefix. Surahs 95 and 97 include a shadda.
export function readerOpening(surah,verse){
 if(surah===1||surah===9||verse?.ayah!==1)return '';
 return verse.arabic.match(/^(بّ?ِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ) (?=\S)/u)?.[1]||'';
}
export const readerHasBasmala=(surah,verse)=>!!readerOpening(surah,verse);
// Display the names of the opening letters as separate reading cues. Only
// match the exact SALAH prefix for this surah, never edit the Arabic or audio.
const openingLetters=new Map([
 [[2,3,29,30,31,32],'Алиф ляаммиим','Алиф лам мим'],
 [[7],'Алиф ляаммиим саад','Алиф лам мим сад'],
 [[10,11,12,14,15],'Алиф ляам раа','Алиф лам ра'],
 [[13],'Алиф ляаммиим раа','Алиф лам мим ра'],
 [[19],'Кааф хаа яа ‘аййнсаад','Каф ха я ‘айн сад'],
 [[20],'Таа хаа','Та ха'],
 [[26,28],'Таа сииммиим','Та син мим'],
 [[27],'Таа сиин','Та син'],
 [[36],'Яа сиин','Я син'],
 [[38],'Саад','Сад'],
 [[40,41,42,43,44,45,46],'Хаа миим','Ха мим'],
 [[50],'Қааф','Қаф'],
 [[68],'Нуун','Нун']
].flatMap(([numbers,raw,names])=>numbers.map(n=>[n,{raw,names}])));
export function readerLine(surah,verse,text){
 const opening=readerOpening(surah,verse);
 if(!opening)return {arabic:verse.arabic,text:surah===42&&verse.ayah===2&&text==='‘аййнсиинқааф'?'‘Айн син қаф':text,intro:''};
 const intro=text.match(/^(Бисмилляахир-рахмаанир-рахиим\.|Бисмиллаахир-рахмаанир-рахиими) (?=\S)/u)?.[1]||'';
 const arabic=verse.arabic.slice(opening.length+1);
 const body=intro?text.slice(intro.length+1):text;
 const cue=intro&&openingLetters.get(surah);
 const display=cue&&(body===cue.raw||body.startsWith(cue.raw+' '))?cue.names+body.slice(cue.raw.length):body;
 return {arabic,text:display,intro};
}
const openingWords=['ﱁ','ﱂ','ﱃ','ﱄ'].map(glyph=>({page:1,glyph}));
function printedWords(words,edition){
 const suffix=edition==='madani'?'Madani':'';
 const word=(page,glyph)=>'<span class="quran-medina-word" data-font-page="'+page+'" style="font-family:SALAHMushaf'+page+suffix+'" aria-hidden="true">'+escape(glyph)+'</span>';
 return words.map(w=>word(w.page,w.glyph)).join(' ');
}
const accessibleText=text=>'<span class="quran-medina-accessible">'+escape(text)+'</span>';
export function readerVerseMarkup(words,surah,verse,edition){
 const basmala=readerHasBasmala(surah,verse)?'<span class="quran-medina-basmala" aria-hidden="true">'+printedWords(openingWords,edition)+'</span>':'';
 return accessibleText(verse.arabic)+basmala+printedWords(words,edition);
}
export function readerScriptGuide(){
 const names={edgham:'Edgham','mad-2':'Mad2','mad-2-4-6':'Mad246','mad-4-5':'Mad45','mad-6':'Mad6',ekhfa:'Ekhfa',qalqala:'Qalqala',tafkhim:'Tafkhim'};
 return '<details class="quran-hint-guide"><summary>'+uiLeaf('quranUi.mushafGuideTitle')+'</summary><p>'+uiLeaf('quranUi.mushafGuideIntro')+'</p><ul class="mushaf-color-rules">'+MUSHAF_COLOR_RULES.map(([key])=>'<li><span class="mushaf-color-swatch" data-rule="'+key+'" aria-hidden="true"></span><div><strong>'+uiLeaf('quranUi.mushafRule'+names[key]+'Title')+'</strong><p>'+uiLeaf('quranUi.mushafRule'+names[key]+'Text')+'</p></div></li>').join('')+'</ul><details class="quran-script-fallback-guide"><summary>'+uiLeaf('quranUi.mushafGuideFallbackTitle')+'</summary><p>'+uiLeaf('quranUi.mushafGuideFallbackText')+'</p>'+hintsLegend()+'</details></details>';
}
export function mountReaderScript(shell,surah,initial,dependencies={}){
 const loadWords=dependencies.loadWords||readerWordsForSurah,ensureFont=dependencies.ensureFont||ensurePrintedFont,trimFonts=dependencies.trimFonts||trimPrintedFonts;
 const heading=shell.querySelector('.quran-opening .quran-arabic'),opening=heading&&readerOpening(surah.number,surah.verses[0]);
 const paragraphs=new Map(surah.verses.map(v=>[shell.querySelector('#quran-ayah-'+v.ayah+' .quran-arabic'),opening&&v.ayah===1?{...v,arabic:readerLine(surah.number,v,'').arabic}:v]).filter(([p])=>p));
 const near=new Set(),rendered=new Map(),pending=new Map(),requests=new Set(),layouts=new Map();let options={...initial},revision=0,disposed=false;
 const edition=()=>options.hints?'tajweed':'madani';
 const fallback=(paragraph,verse)=>{
  if(opening&&verse.ayah===1){heading.textContent=opening;delete heading.dataset.medinaEdition;}
  paragraph.innerHTML=options.hints?arabicWithHints(verse):escape(verse.arabic);delete paragraph.dataset.medinaEdition;rendered.delete(paragraph);
 };
 const trim=()=>{const pages=new Set();for(const value of [...rendered.values(),...requests])if(value.edition===edition())for(const page of value.pages)pages.add(page);trimFonts([...pages],edition());};
 const layout=key=>{if(!layouts.has(key))layouts.set(key,loadWords(surah.number,key).catch(error=>{layouts.delete(key);throw error;}));return layouts.get(key);};
 async function render(paragraph){
  if(disposed||!options.arabic||!near.has(paragraph)||rendered.get(paragraph)?.edition===edition())return;
  const key=edition(),ticket=revision;if(pending.get(paragraph)===ticket)return;pending.set(paragraph,ticket);let request;
  try{
   const verse=paragraphs.get(paragraph),words=(await layout(key)).get(verse.ayah);if(!words?.length)throw Error('Нет слов аята');
   if(disposed||ticket!==revision||!near.has(paragraph))return;
   const showOpening=opening&&verse.ayah===1;
   const pages=[...new Set(words.map(w=>w.page).concat(showOpening||readerHasBasmala(surah.number,verse)?[1]:[]))];
   request={edition:key,pages};requests.add(request);
   await Promise.all(pages.map(page=>ensureFont(page,key)));
   if(disposed||ticket!==revision||!near.has(paragraph))return;
   if(showOpening){
    heading.innerHTML=accessibleText(opening)+printedWords(openingWords,key);
    heading.dataset.medinaEdition=key;
   }
   paragraph.innerHTML=readerVerseMarkup(words,surah.number,verse,key);paragraph.dataset.medinaEdition=key;rendered.set(paragraph,{edition:key,pages});
  }catch{/* Keep the readable original text when the layout or font is unavailable. */}
  finally{requests.delete(request);if(pending.get(paragraph)===ticket)pending.delete(paragraph);trim();}
 }
 const observer=new IntersectionObserver(entries=>{for(const entry of entries){const paragraph=entry.target;if(entry.isIntersecting){near.add(paragraph);void render(paragraph);}else{near.delete(paragraph);if(rendered.has(paragraph))fallback(paragraph,paragraphs.get(paragraph));}}trim();},{rootMargin:'600px 0px'});
 for(const paragraph of paragraphs.keys())observer.observe(paragraph);
 const retry=()=>{for(const paragraph of near)void render(paragraph);};window.addEventListener('online',retry);
 const offLanguage=subscribeLanguage(()=>{if(!disposed){translateQuranUi(shell);translateUi(shell.querySelector('.quran-hint-guide'));}});
 return {update(next){const changed=options.hints!==next.hints||options.arabic!==next.arabic;options={...next};if(!changed)return;revision++;for(const [paragraph,verse]of paragraphs)fallback(paragraph,verse);retry();trim();},dispose(){disposed=true;revision++;offLanguage();observer.disconnect();window.removeEventListener('online',retry);near.clear();rendered.clear();trim();}};
}
