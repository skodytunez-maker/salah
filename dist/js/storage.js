import{storeWithQuotaRetry}from './storage-quota.js';
import{UI_LANGUAGE_CODES}from './interface-languages.js';
import{wallpaperChoice}from './wallpapers.js';
import{backgroundMode}from './day-night.js';
import{personalTime}from './tahajjud.js';
import{isSaudiMakkah,makkahCountry}from './makkah-prayer.js';

export let storageAvailable=true;
export const storageWarnings=[];
// Keep read and write failures separate. A successful cache update says
// nothing about an unsaved preference or bookmark. Never retain payloads.
const failedReads=new Set(),failedWrites=new Map();
let unresolvedOperation=false;
export let storageNoticeKey='';
function refreshStorageNotice(){
 let next='';
 if(unresolvedOperation||failedReads.size)next='homeExtra.storageUnavailable';
 else for(const issue of failedWrites.values()){
  if(issue==='homeExtra.storageQuota'){next=issue;break;}
  if(!next||issue!=='homeExtra.storageCache')next=issue;
 }
 if(next===storageNoticeKey)return;
 storageNoticeKey=next;storageAvailable=!next;
 try{window.dispatchEvent(new window.Event('salah:storage-notice'));}catch{}
}
export function storageProblem(message){
 unresolvedOperation=true;
 if(!storageWarnings.includes(message))storageWarnings.push(message);
 refreshStorageNotice();
}
const warn=(warnings,message)=>{if(!warnings.includes(message))warnings.push(message)};
export const isRecord=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
export function validDay(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const date=new Date(value+'T12:00:00Z');return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
}
export function jsonCopy(value){
 let nodes=0;
 function check(item,depth){
  if(++nodes>250000||depth>24)throw Error('Слишком сложные данные');
  if(item===null||typeof item==='boolean')return;
  if(typeof item==='string'){if(item.length>4000)throw Error('Слишком длинная строка');return}
  if(typeof item==='number'){if(!Number.isFinite(item))throw Error('Недопустимое число');return}
  if(Array.isArray(item)){if(item.length>20000)throw Error('Слишком длинный список');for(const child of item)check(child,depth+1);return}
  if(!isRecord(item))throw Error('Ожидались данные JSON');
  const proto=Object.getPrototypeOf(item);if(proto!==null&&proto!==Object.prototype)throw Error('Ожидался обычный объект JSON');
  for(const [key,child]of Object.entries(item)){
   if(['__proto__','prototype','constructor'].includes(key))throw Error('Недопустимый ключ данных');
   check(child,depth+1);
  }
 }
 check(value,0);return JSON.parse(JSON.stringify(value));
}
// Ordinary reads may use a fallback. A read before modifying a record
// must distinguish missing data from denied access or malformed JSON.
export function read(key,fallback,unreadable=fallback){
 let raw;try{raw=localStorage.getItem('salah:'+key)}catch{failedReads.add(key);refreshStorageNotice();return unreadable}
 if(failedReads.delete(key))refreshStorageNotice();
 if(raw===null)return fallback;
 try{
  const value=JSON.parse(raw);
  if(fallback!==null&&typeof fallback==='object'&&(value===null||typeof value!=='object'||Array.isArray(value)!==Array.isArray(fallback)))throw Error('shape');
  return value;
 }catch{warn(storageWarnings,'Повреждённые данные «'+key+'» не загружены.');return unreadable}
}
export function write(key,value){
 try{
  const raw=JSON.stringify(value);
  if(raw===undefined)throw Error('Not JSON');
  storeWithQuotaRetry(localStorage,'salah:'+key,raw);
  if(failedWrites.delete(key))refreshStorageNotice();
  return true;
 }catch(error){
  const quota=error?.name==='QuotaExceededError';
  const cache=/^(?:weather:|quran-duration-v1:)/.test(key);
  failedWrites.set(key,!quota?'homeExtra.storageUnavailable':cache?'homeExtra.storageCache':'homeExtra.storageQuota');
  refreshStorageNotice();return false;
 }
}
export const defaults={homeTheme:'classic',uiLanguage:'auto',tyumenTimeSource:'auto',madhhab:'general',city:null,travelEnabled:false,travelHomeCity:null,travelCity:null,travelActive:'home',method:3,school:1,highLatitude:3,offsets:{Fajr:0,Dhuhr:0,Asr:0,Maghrib:0,Isha:0},tableOffsets:{Fajr:0,Dhuhr:0,Asr:0,Maghrib:0,Isha:0},weather:false,weatherAnimation:true,liveSky:false,glassEnabled:false,glassTransparency:80,glassTableTransparency:80,glassPlayerTransparency:65,dynamic:true,backgroundMode:'auto',wallpaper:'mosque',landmarkCity:'auto',ambientEnabled:false,ambientSound:'rain',ambientVolume:18,transitions:true,motion:false,haptic:true,mosque:false,mosqueTimes:{},juma:'',showTahajjud:false,tahajjudTime:'',onboarded:false,hijriOffset:0};
const PRAYERS=['Fajr','Dhuhr','Asr','Maghrib','Isha'];
const BOOLEAN_FIELDS=['travelEnabled','weather','weatherAnimation','liveSky','glassEnabled','ambientEnabled','dynamic','transitions','motion','haptic','mosque','showTahajjud','onboarded'];
const SETTINGS_KEYS=new Set([...Object.keys(defaults),'reminders','colorTheme']);
const validTime=value=>typeof value==='string'&&(value===''||personalTime(value)!=='');
export function normalizeSettings(value,{strict=false,warnings=[]}={}){
 const result={...defaults,offsets:{...defaults.offsets},tableOffsets:{...defaults.tableOffsets},mosqueTimes:{}};
 const bad=(message)=>{if(strict)throw Error(message);warn(warnings,message)};
 if(!isRecord(value)){bad('Настройки должны быть объектом.');return result}
 for(const key of Object.keys(value))if(!SETTINGS_KEYS.has(key))bad('Неизвестная настройка «'+key+'».');
 for(const key of BOOLEAN_FIELDS)if(Object.hasOwn(value,key)){
  if(typeof value[key]==='boolean')result[key]=value[key];else bad('Некорректная настройка «'+key+'».');
 }
 for(const [key,allowed]of [['method',[1,2,3,4,5,13]],['school',[0,1]],['highLatitude',[1,2,3]],['hijriOffset',[-1,0,1]]])if(Object.hasOwn(value,key)){
  // Earlier releases stored select values as strings. Keep an explicit old
  // choice (especially school "0") instead of replacing it with the default.
  const selected=!strict&&typeof value[key]==='string'&&allowed.map(String).includes(value[key])?Number(value[key]):value[key];
  if(allowed.includes(selected))result[key]=selected;else bad('Некорректная настройка «'+key+'».');
 }
 if(Object.hasOwn(value,'uiLanguage')){if(value.uiLanguage==='auto'||UI_LANGUAGE_CODES.includes(value.uiLanguage))result.uiLanguage=value.uiLanguage;else bad('Некорректный язык интерфейса.')}
 if(Object.hasOwn(value,'tyumenTimeSource')){if(['auto','calendar','al-hakk'].includes(value.tyumenTimeSource))result.tyumenTimeSource=value.tyumenTimeSource;else bad('Некорректный источник расписания Тюмени.')}
 if(Object.hasOwn(value,'madhhab')){
  if(typeof value.madhhab==='string'&&/^[a-z][a-z-]{0,29}$/.test(value.madhhab))result.madhhab=value.madhhab;else bad('Некорректное значение мазхаба.');
 }
 // Accept backups/settings from the short-lived optional theme without warnings, then discard that retired preference.
 if(Object.hasOwn(value,'colorTheme')&&!['classic','forest'].includes(value.colorTheme))bad('Некорректная цветовая тема.');
 if(Object.hasOwn(value,'homeTheme')){if(['classic','mint'].includes(value.homeTheme))result.homeTheme=value.homeTheme;else bad('Некорректная тема главной страницы.')}
 if(Object.hasOwn(value,'backgroundMode')&&!['dark','light','auto'].includes(value.backgroundMode))bad('Некорректный режим фона.');
 if(Object.hasOwn(value,'wallpaper')&&wallpaperChoice(value.wallpaper)!==value.wallpaper)bad('Некорректные обои.');
 if(Object.hasOwn(value,'landmarkCity')){
  if(typeof value.landmarkCity==='string'&&/^[a-z0-9-]{1,60}$/.test(value.landmarkCity))result.landmarkCity=value.landmarkCity;else bad('Некорректный город обоев.');
 }
 if(Object.hasOwn(value,'ambientSound')){if(['rain','wind'].includes(value.ambientSound))result.ambientSound=value.ambientSound;else bad('Некорректный звук атмосферы.')}
 if(Object.hasOwn(value,'ambientVolume')){if(Number.isInteger(value.ambientVolume)&&value.ambientVolume>=0&&value.ambientVolume<=60)result.ambientVolume=value.ambientVolume;else bad('Некорректная громкость атмосферы.')}
 for(const key of ['glassTransparency','glassTableTransparency','glassPlayerTransparency'])if(Object.hasOwn(value,key)){if(Number.isInteger(value[key])&&value[key]>=0&&value[key]<=100)result[key]=value[key];else bad('Некорректная настройка «'+key+'».')}
 if(!Object.hasOwn(value,'glassTransparency')){if(Object.hasOwn(value,'glassTableTransparency'))result.glassTransparency=result.glassTableTransparency;else if(Object.hasOwn(value,'glassPlayerTransparency'))result.glassTransparency=result.glassPlayerTransparency;}
 result.wallpaper=wallpaperChoice(value.wallpaper);
 result.backgroundMode=backgroundMode(value.backgroundMode,result.dynamic);result.dynamic=result.backgroundMode==='auto';
 if(Object.hasOwn(value,'travelActive')){if(['home','away'].includes(value.travelActive))result.travelActive=value.travelActive;else bad('Некорректная местность режима путника.');}
 for(const cityKey of ['city','travelHomeCity','travelCity'])if(Object.hasOwn(value,cityKey)&&value[cityKey]!==null){
  try{
   const city=value[cityKey];
   if(!isRecord(city)||Object.keys(city).some(k=>!['name','country','latitude','longitude','timezone'].includes(k)))throw Error();
   if(typeof city.name!=='string'||!city.name.trim()||city.name.length>160||Object.hasOwn(city,'country')&&(typeof city.country!=='string'||city.country.length>160))throw Error();
   if(!Number.isFinite(city.latitude)||Math.abs(city.latitude)>90||!Number.isFinite(city.longitude)||Math.abs(city.longitude)>180)throw Error();
   if(typeof city.timezone!=='string'||city.timezone.length>80)throw Error();
   new Intl.DateTimeFormat('ru',{timeZone:city.timezone}).format(0);
   const country=isSaudiMakkah(city)?makkahCountry:city.country??'';
   result[cityKey]={name:city.name.trim(),country,latitude:city.latitude,longitude:city.longitude,timezone:city.timezone};
  }catch{bad('Некорректный город, координаты или часовой пояс.')}
 }
 if(result.travelEnabled){result.travelHomeCity=result.travelHomeCity||result.city;if(result.travelActive==='away'&&!result.travelCity)result.travelActive='home';result.city=result.travelActive==='away'?result.travelCity:result.travelHomeCity;}else result.travelActive='home';
 for(const key of ['offsets','tableOffsets','mosqueTimes'])if(Object.hasOwn(value,key)){
  if(!isRecord(value[key])){bad('Некорректные данные «'+key+'».');continue}
  for(const [prayer,item]of Object.entries(value[key])){
   if(!PRAYERS.includes(prayer)){bad('Неизвестный намаз в «'+key+'».');continue}
   if(key!=='mosqueTimes'?Number.isInteger(item)&&Math.abs(item)<=60:validTime(item))result[key][prayer]=item;
   else bad('Некорректное время «'+prayer+'».');
  }
 }
 for(const key of ['juma','tahajjudTime'])if(Object.hasOwn(value,key)){
  if(validTime(value[key]))result[key]=value[key];else bad('Некорректное время «'+key+'».');
 }
 // Retain legacy fields for backup compatibility; the removed manual schedule is inactive.
 result.mosque=false;
 // Default only the app's own preferences. The event planner supplies the
 // five at-time rows. An explicit off (including a single prayer) always wins.
 const alerts={enabled:true,browserNotifications:true};
 if(!Object.hasOwn(value,'reminders'))result.reminders=alerts;
 else{
  try{
   if(!isRecord(value.reminders))throw Error();
   const saved=jsonCopy(value.reminders);
   result.reminders=Object.hasOwn(saved,'enabled')?saved:{...alerts,...saved};
  }catch{bad('Некорректные настройки напоминаний.')}
 }
 return result;
}
export function normalizeHistory(value,{strict=false,warnings=[]}={}){
 const result={},bad=message=>{if(strict)throw Error(message);warn(warnings,message)};
 if(!isRecord(value)){bad('История намазов должна быть объектом.');return result}
 const entries=Object.entries(value);if(entries.length>20000)bad('История намазов слишком велика.');
 for(const [day,prayers]of entries.slice(0,20000)){
  if(!validDay(day)||!isRecord(prayers)){bad('Некорректный день в истории намазов.');continue}
  const record={};
  for(const [key,mark]of Object.entries(prayers)){
   if(!PRAYERS.includes(key)||!['done','ontime','later',null,true,false].includes(mark)){bad('Некорректная отметка намаза.');continue}
   record[key]=mark===true?'done':mark===false?null:mark;
  }
  result[day]=record;
 }
 return result;
}
// Only a missing record is a fresh start. Legacy settings and backups keep classic.
export function readStartupSettings(){return read('settings',{homeTheme:'mint'},null)}
export const settings=normalizeSettings(readStartupSettings()??{},{warnings:storageWarnings});
export const history=normalizeHistory(read('history',{}),{warnings:storageWarnings});
const replace=(target,value)=>{for(const key of Object.keys(target))delete target[key];Object.assign(target,value)};
// Keep live references used by the app and other modules when restoring data.
function notifySettingsChanged(){if(typeof window==='undefined'||typeof window.dispatchEvent!=='function')return;try{const EventType=window.Event||globalThis.Event;if(typeof EventType==='function')window.dispatchEvent(new EventType('salah:settings-changed'));}catch{}}
export function replacePersonalState(nextSettings,nextHistory){replace(settings,nextSettings);replace(history,nextHistory);notifySettingsChanged()}
export function updateSettings(value){
 if(!isRecord(value))return false;
 // A resumed tab may have an older in-memory snapshot. Partial changes must
 // preserve the latest saved choices from other tabs / the installed app.
 const stored=read('settings',settings,null);
 if(!stored)return false;
 const latest=normalizeSettings(stored,{warnings:storageWarnings});
 const merged={...latest,...value,offsets:{...latest.offsets,...(isRecord(value.offsets)?value.offsets:{})},tableOffsets:{...latest.tableOffsets,...(isRecord(value.tableOffsets)?value.tableOffsets:{})},mosqueTimes:{...latest.mosqueTimes,...(isRecord(value.mosqueTimes)?value.mosqueTimes:{})}};
 if(!Object.hasOwn(value,'backgroundMode')&&Object.hasOwn(value,'dynamic'))merged.backgroundMode=value.dynamic===false?'dark':'auto';
 const normalized=normalizeSettings(merged,{warnings:storageWarnings});replace(settings,normalized);const saved=write('settings',settings);if(saved)notifySettingsChanged();return saved;
}
export function markPrayer(day,key,value){
 if(!validDay(day)||!PRAYERS.includes(key)||!['done','ontime','later',null].includes(value))return false;
 // An earlier tab or another window may have recorded other prayers.
 // Save just this change over the latest complete record, and update
 // the UI's shared reference only once the write has succeeded.
 const stored=read('history',{},null);
 if(!stored)return false;
 // Preserve unknown and legacy fields on disk. Only normalize the view.
 const exists=Object.hasOwn(stored,day);
 if(exists&&!isRecord(stored[day]))return false;
 if(Object.keys(stored).length+(exists?0:1)>20000)return false;
 if(!exists)stored[day]={};
 stored[day][key]=value;
 const next=normalizeHistory(stored,{warnings:storageWarnings});
 if(!write('history',stored))return false;
 replace(history,next);
 return true;
}
