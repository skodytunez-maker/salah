import{t}from './i18n.js';
import{loadAyahTimings}from './quran-timing.js';
import{offlineAudioStore}from './quran-offline-store.js';
import{downloadAudioFiles}from './quran-offline-core.js';
import{arabicReadingKey}from './quran-transcription.js';
import{reciterInfo,reciterHasSurah}from './quran-reciters.js';
export const TEXT_CACHE='salah-quran-text-v1';
export const AUDIO_CACHE='salah-quran-audio-v1';
let indexPromise=null,searchPromise=null;
const surahPromises=new Map(),recentSurahs=new Set();
const RECENT_SURAH_LIMIT=8;
// Only evict finished loads backed by local files. Pending loads stay shared,
// and a storage failure cannot discard the only copy available offline.
function touchSurah(number){
 recentSurahs.delete(number);recentSurahs.add(number);
 if(recentSurahs.size>RECENT_SURAH_LIMIT){
  const oldest=recentSurahs.values().next().value;
  recentSurahs.delete(oldest);surahPromises.delete(oldest);
 }
}
export function validPosition(index,value){return !!value&&Number.isInteger(value.surah)&&Number.isInteger(value.ayah)&&value.surah>=1&&value.surah<=114&&value.ayah>=1&&value.ayah<=index.surahs[value.surah-1].ayahs}
export function normalizeQuery(text){return String(text).toLocaleLowerCase('ru').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ё/g,'е').replace(/[‘’ʻʼ'«»]/g,'').trim()}
export async function loadIndex(){
 if(!indexPromise)indexPromise=(async()=>{const r=await fetch('./data/quran-index.json');if(!r.ok)throw Error('Библиотека недоступна');const j=await r.json();if(j.surahs?.length!==114||j.juz?.length!==30||j.surahs.some((s,i)=>s.number!==i+1||!Number.isInteger(s.ayahs)||s.ayahs<1))throw Error('Неполная библиотека');audioPositions={};let global=1;for(const s of j.surahs)for(let a=1;a<=s.ayahs;a++)audioPositions[global++]={surah:s.number,ayah:a};return j})().catch(e=>{indexPromise=null;throw e});return indexPromise
}
async function verifiedResponse(response,hash,validate){
 if(!response?.ok)throw Error('Файл недоступен');
 const bytes=await response.arrayBuffer();
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 if(digest!==hash)throw Error('Не удалось проверить текст. Повторите загрузку.');
 const result=JSON.parse(new TextDecoder().decode(bytes));
 validate?.(result);
 return {bytes,result}
}
function checkTextDownload(signal){if(signal?.aborted)throw new DOMException('Загрузка приостановлена','AbortError');}
async function verifiedFile(path,hash,{validate,cachedFirst=false,requireStored=false,timeoutMs=0,signal,onStored}={}){
 checkTextDownload(signal);
 const url=new URL(path,location.href).href;let cache=null,cached=null;
 if('caches'in window)try{cache=await caches.open(TEXT_CACHE)}catch{}
 if(requireStored&&!cache)throw Error('Офлайн-хранилище недоступно');
 if(cache)try{const response=await cache.match(url);if(response)cached=await verifiedResponse(response,hash,validate)}catch{/* An old or damaged file cannot be used as Quran text. */}
 checkTextDownload(signal);if(cachedFirst&&cached){onStored?.();return cached.result;}
 let file;
 const controller=timeoutMs?new AbortController():null,timer=controller?setTimeout(()=>controller.abort(),timeoutMs):null;
 const abort=()=>controller?.abort();if(controller)signal?.addEventListener('abort',abort,{once:true});
 try{file=await verifiedResponse(await fetch(url,{cache:'no-cache',...((controller?.signal||signal)?{signal:controller?.signal||signal}:{})}),hash,validate)}catch(error){checkTextDownload(signal);if(cached){onStored?.();return cached.result;}throw error}finally{if(timer)clearTimeout(timer);signal?.removeEventListener('abort',abort)}
 checkTextDownload(signal);
 if(cache)try{
  // Keep the original verified bytes: serializing JSON again can change its hash.
  await cache.put(url,new Response(file.bytes,{headers:{'Content-Type':'application/json'}}));
  if(requireStored)await verifiedResponse(await cache.match(url),hash,validate);
  onStored?.();
 }catch(error){if(requireStored)throw Error('Не удалось сохранить тексты. Проверьте свободное место.',{cause:error})}
 checkTextDownload(signal);
 return file.result
}
function verifySurah(data,meta){if(data.number!==meta.number||data.verses?.length!==meta.ayahs||data.verses.some((v,i)=>v.ayah!==i+1||!Number.isInteger(v.number)||!Number.isInteger(v.juz)||v.juz<1||v.juz>30||!v.arabic||!v.translation||!v.transliteration))throw Error('Неполный текст суры')}
function verifySearch(rows,index){if(!Array.isArray(rows)||rows.length!==6236||rows.some(v=>!validPosition(index,v)||typeof v.text!=='string'))throw Error('Поиск недоступен')}
function verifyReading(data,meta,surah){if(data?.edition!=='salah-reading-v2'||data.number!==meta.number||data.sourceSha256!==meta.sha256||data.verses?.length!==surah.verses.length||data.verses.some((v,i)=>v.ayah!==surah.verses[i].ayah||v.arabicKey!==arabicReadingKey(surah.verses[i].arabic)||typeof v.text!=='string'||!v.text.trim()))throw Error('Транскрипция не соответствует арабскому тексту')}
async function loadReading(surah,meta,{requireStored=false,signal,onStored}={}){if(!meta.readingSha256)return surah;const data=await verifiedFile('./data/quran-reading/'+meta.number+'.json',meta.readingSha256,{validate:data=>verifyReading(data,meta,surah),cachedFirst:true,requireStored,timeoutMs:3000,signal,onStored});return {...surah,salahReading:data}}
export async function loadSurah(number){
 const index=await loadIndex();const meta=index.surahs[number-1];if(!meta||meta.number!==number)throw Error('Неизвестная сура');
 if(recentSurahs.has(number))touchSurah(number);
 if(!surahPromises.has(number)){
  let textStored=false,readingStored=false;
  const task=verifiedFile('./data/quran/'+number+'.json',meta.sha256,{
   validate:data=>verifySurah(data,meta),cachedFirst:true,onStored:()=>{textStored=true;}
  }).then(async data=>{
   let result=data;
   try{result=await loadReading(data,meta,{onStored:()=>{readingStored=true;}});}catch{/* Optional transcription. */}
   if(textStored&&(result===data||readingStored))touchSurah(number);
   return result;
  }).catch(error=>{surahPromises.delete(number);throw error;});
  surahPromises.set(number,task);
 }
 return surahPromises.get(number)
}
export async function loadSearch(){
 const index=await loadIndex();if(!searchPromise)searchPromise=verifiedFile('./data/quran-search.json',index.searchSha256,{validate:rows=>verifySearch(rows,index)}).catch(e=>{searchPromise=null;throw e});return searchPromise
}
export function searchSurahs(index,query){const q=normalizeQuery(query);return index.surahs.filter(s=>[t('quranUi.surahName'+s.number),s.name,s.arabicName,s.englishName,s.meaning,String(s.number)].some(x=>normalizeQuery(x).includes(q)))}
export function searchTranslation(rows,query,limit=50){const q=normalizeQuery(query);return rows.filter(v=>normalizeQuery(v.text).includes(q)).slice(0,limit)}
export async function offlineTextCount(index){
 return(await offlineTextStatus(index,{includeSearch:false})).count;
}
export async function offlineTextStatus(index,{includeSearch=true}={}){
 const totalBytes=index.totalBytes+(index.transcriptionBytes||0)+(index.searchBytes||0);if(!('caches'in window))return{count:0,search:false,bytes:0,totalBytes,complete:false};
 const cache=await caches.open(TEXT_CACHE);let count=0,bytes=0,search=false;
 for(const meta of index.surahs)try{
  const stored=await verifiedResponse(await cache.match(new URL('./data/quran/'+meta.number+'.json',location.href).href),meta.sha256,data=>verifySurah(data,meta));bytes+=stored.bytes.byteLength;
  if(meta.readingSha256){const reading=await verifiedResponse(await cache.match(new URL('./data/quran-reading/'+meta.number+'.json',location.href).href),meta.readingSha256,data=>verifyReading(data,meta,stored.result));bytes+=reading.bytes.byteLength;}count++;
 }catch{/* A missing or damaged file is never reported as downloaded. */}
 if(includeSearch)try{const stored=await verifiedResponse(await cache.match(new URL('./data/quran-search.json',location.href).href),index.searchSha256,rows=>verifySearch(rows,index));bytes+=stored.bytes.byteLength;search=true;}catch{}
 return{count,search,bytes,totalBytes,complete:count===114&&search};
}
const activeTextDownloads=new Set();
const reflectTextDownloads=()=>{const dataset=globalThis.document?.documentElement?.dataset;if(dataset){if(activeTextDownloads.size)dataset.quranTextDownload='active';else delete dataset.quranTextDownload;}};
export async function pauseTextDownloads(){const active=[...activeTextDownloads];for(const entry of active)entry.controller.abort();await Promise.allSettled(active.map(entry=>entry.task));}
export function saveAllTexts(index,onProgress,options={}){
 const controller=new AbortController(),abort=()=>controller.abort();if(options.signal?.aborted)controller.abort();else options.signal?.addEventListener('abort',abort,{once:true});
 const entry={controller,task:null};entry.task=storeAllTexts(index,onProgress,{signal:controller.signal,concurrency:options.concurrency,yieldWork:options.yieldWork}).finally(()=>{options.signal?.removeEventListener('abort',abort);activeTextDownloads.delete(entry);reflectTextDownloads();});activeTextDownloads.add(entry);reflectTextDownloads();return entry.task;
}
async function storeAllTexts(index,onProgress,{signal,concurrency=3,yieldWork=()=>Promise.resolve()}={}){
 checkTextDownload(signal);if(!('caches'in window))throw Error('Офлайн-хранилище недоступно');let next=1,done=0;
 const results=await Promise.allSettled(Array.from({length:Math.max(1,Math.min(3,Math.floor(Number(concurrency)||3)))},async()=>{while(next<=114){const number=next++;await yieldWork();checkTextDownload(signal);const meta=index.surahs[number-1];const source=await verifiedFile('./data/quran/'+number+'.json',meta.sha256,{validate:data=>verifySurah(data,meta),cachedFirst:true,requireStored:true,timeoutMs:20000,signal});await loadReading(source,meta,{requireStored:true,signal});checkTextDownload(signal);onProgress?.(++done)}}));
 const failed=results.find(result=>result.status==='rejected');if(failed)throw failed.reason;
 // The translation search is part of offline reading, so save it with the texts.
 checkTextDownload(signal);await verifiedFile('./data/quran-search.json',index.searchSha256,{validate:rows=>verifySearch(rows,index),cachedFirst:true,requireStored:true,timeoutMs:20000,signal});
}
export function audioUrl(number,reciter,surahNumber){if(!Number.isInteger(number)||number<1||number>6236)throw Error('Неизвестная аудиозапись');const r=reciterInfo(reciter);if(r.format==='surah'){if(!Number.isInteger(surahNumber)||surahNumber<1||surahNumber>114||!reciterHasSurah(reciter,surahNumber))throw Error('Неизвестная сура');if(r.surahUrls){const url=r.surahUrls[surahNumber];if(typeof url!=='string'||!url.startsWith('https://'))throw Error('Неизвестная аудиозапись');return url}return r.server+(r.surahFiles?.[surahNumber]??(String(surahNumber).padStart(3,'0')+'.mp3'))}if(r.folder){const s=numberToPosition(number);return 'https://everyayah.com/data/'+r.folder+'/'+String(s.surah).padStart(3,'0')+String(s.ayah).padStart(3,'0')+'.mp3'}return 'https://cdn.islamic.network/quran/audio/128/'+reciter+'/'+number+'.mp3'}
export function downloadAudioUrl(number,reciter,surahNumber){
 const folders={'ar.alafasy':'Alafasy_128kbps','ar.husary':'Husary_128kbps','ar.minshawi':'Minshawy_Murattal_128kbps'};
 const original=audioUrl(number,reciter,surahNumber);if(reciter==='ar.yasseraldossaricontinuous')return 'https://cdn.mp3quran.net/audio/yasser-dosari/r1/'+String(surahNumber).padStart(3,'0')+'.mp3';if(!folders[reciter])return original;
 const position=numberToPosition(number);return 'https://everyayah.com/data/'+folders[reciter]+'/'+String(position.surah).padStart(3,'0')+String(position.ayah).padStart(3,'0')+'.mp3';
}
function numberToPosition(number){if(!audioPositions)throw Error('Библиотека не загружена');return audioPositions[number]}
let audioPositions=null;

export function estimatedAudioBytes(surah){return Math.round(surah.verses.reduce((sum,v)=>sum+[...v.arabic].length,0)/15*16000)}
export async function saveSurahAudio(surah,reciter,onProgress,signal){
 const verses=reciterInfo(reciter).format==='surah'?[surah.verses[0]]:surah.verses;
 const urls=verses.map(v=>audioUrl(v.number,reciter,surah.number));
 const sources=new Map(verses.map(v=>[audioUrl(v.number,reciter,surah.number),downloadAudioUrl(v.number,reciter,surah.number)]));
 const bytes=await downloadAudioFiles({urls,store:offlineAudioStore,signal,onProgress,fetcher:(url,options)=>fetch(sources.get(url)||url,options)});
 if(signal?.aborted)throw new DOMException('Загрузка приостановлена','AbortError');
 await offlineAudioStore.saveRecording({id:reciter+':'+surah.number,reciter,surah:surah.number,urls,bytes,savedAt:Date.now()});
 try{await loadAyahTimings(surah,reciter,{signal});}catch{}
 return bytes;
}
