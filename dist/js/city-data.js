import{personalDataAllowed}from './audience.js';
import{makkahCoordinates,isMakkahName,isSaudiMakkah,makkahCountry}from './makkah-prayer.js';
const makkahCity={
 name:'Мекка',...makkahCoordinates,
 country:makkahCountry,admin1:'Mecca Region'
};
// Small GeoNames/Open-Meteo seed list gives useful suggestions from two letters, also offline.
export const commonCities=[
  {
    "name": "Тюмень",
    "latitude": 57.15222,
    "longitude": 65.52722,
    "timezone": "Asia/Yekaterinburg",
    "country": "Россия",
    "admin1": "Тюмень"
  },
  {
    "name": "Медина",
    "latitude": 24.46861,
    "longitude": 39.61417,
    "timezone": "Asia/Riyadh",
    "country": "Саудовская Аравия",
    "admin1": "Medina Region"
  },
  {
    "name": "Москва",
    "latitude": 55.75204,
    "longitude": 37.61781,
    "timezone": "Europe/Moscow",
    "country": "Россия",
    "admin1": "Москва"
  },
  {
    "name": "Санкт-Петербург",
    "latitude": 59.93863,
    "longitude": 30.31413,
    "timezone": "Europe/Moscow",
    "country": "Россия",
    "admin1": "Санкт-Петербург"
  },
  {
    "name": "Казань",
    "latitude": 55.78874,
    "longitude": 49.12214,
    "timezone": "Europe/Moscow",
    "country": "Россия",
    "admin1": "Татарстан"
  },
  {
    "name": "Екатеринбург",
    "latitude": 56.85733,
    "longitude": 60.61529,
    "timezone": "Asia/Yekaterinburg",
    "country": "Россия",
    "admin1": "Свердловская Область"
  },
  {
    "name": "Душанбе",
    "latitude": 38.53575,
    "longitude": 68.77905,
    "timezone": "Asia/Dushanbe",
    "country": "Таджикистан",
    "admin1": "Душанбе"
  },
  {
    "name": "Ташкент",
    "latitude": 41.26465,
    "longitude": 69.21627,
    "timezone": "Asia/Tashkent",
    "country": "Узбекистан",
    "admin1": "Ташкент"
  },
  makkahCity,
  {
    "name": "Алматы",
    "latitude": 43.25249,
    "longitude": 76.9115,
    "timezone": "Asia/Almaty",
    "country": "Казахстан",
    "admin1": "Алматы"
  },
  {
    "name": "Уфа",
    "latitude": 54.74306,
    "longitude": 55.96779,
    "timezone": "Asia/Yekaterinburg",
    "country": "Россия",
    "admin1": "Башкортостан"
  },
  {
    "name": "Дубай",
    "latitude": 25.07725,
    "longitude": 55.30927,
    "timezone": "Asia/Dubai",
    "country": "ОАЭ",
    "admin1": "Dubai"
  },
  {
    "name": "Тюкалинск",
    "latitude": 55.87245,
    "longitude": 72.19796,
    "timezone": "Asia/Omsk",
    "country": "Россия",
    "admin1": "Омская Область"
  },
  {
    "name": "Тюльган",
    "latitude": 52.34127,
    "longitude": 56.16157,
    "timezone": "Asia/Yekaterinburg",
    "country": "Россия",
    "admin1": "Оренбургская Область"
  },
  {
    "name": "Тюп",
    "latitude": 42.7276,
    "longitude": 78.36476,
    "timezone": "Asia/Bishkek",
    "country": "Кыргызстан",
    "admin1": "Issyk-Kul’skaya Oblast’"
  },
  {
    "name": "Тюмень",
    "latitude": 58.41553,
    "longitude": 49.23639,
    "timezone": "Europe/Kirov",
    "country": "Россия",
    "admin1": "Кировская Область"
  },
  {
    "name": "Тюмень",
    "latitude": 58.8742,
    "longitude": 54.9044,
    "timezone": "Asia/Yekaterinburg",
    "country": "Россия",
    "admin1": "Пермский край"
  },
  {
    "name": "Тюмень",
    "latitude": 52.9333,
    "longitude": 84.5915,
    "timezone": "Asia/Barnaul",
    "country": "Россия",
    "admin1": "Алтайский Край"
  }
];
const normal=value=>String(value||'').trim().toLocaleLowerCase('ru').replaceAll('ё','е');
export function makkahFromQuery(query){
 const name=String(query??'').trim().replace(/(?:\s*[,،]\s*|\s+)(?:саудовская аравия|saudi arabia|السعودية)$/iu,'');
 return isMakkahName(name)?cleanCity(makkahCity):null;
}
export function validTimezone(value){try{if(typeof value!=='string'||!value)return false;new Intl.DateTimeFormat('ru',{timeZone:value});return true}catch{return false}}
export function validCoordinates(latitude,longitude){return typeof latitude==='number'&&Number.isFinite(latitude)&&Math.abs(latitude)<=90&&typeof longitude==='number'&&Number.isFinite(longitude)&&Math.abs(longitude)<=180}
function cityDistanceKm(a,b){
 if(!validCoordinates(a?.latitude,a?.longitude)||!validCoordinates(b?.latitude,b?.longitude))return Infinity;
 const rad=Math.PI/180,lat=(b.latitude-a.latitude)*rad,lon=(b.longitude-a.longitude)*rad;
 const h=Math.sin(lat/2)**2+Math.cos(a.latitude*rad)*Math.cos(b.latitude*rad)*Math.sin(lon/2)**2;
 return 12742*Math.asin(Math.sqrt(Math.min(1,h)));
}
export function nearbyCitySuggestions(coords,currentCity){
 if(!Number.isFinite(coords?.accuracy)||coords.accuracy>3000||coords.accuracy<0)return [];
 const cities=commonCities.filter(city=>cityDistanceKm(coords,city)<=6);
 if(cityDistanceKm(coords,currentCity)<=6&&!cities.some(c=>sameSettlement(c.name,currentCity.name)&&c.timezone===currentCity.timezone))cities.push(currentCity);
 return mergeCities(cities)
  .sort((a,b)=>cityDistanceKm(coords,a)-cityDistanceKm(coords,b));
}
export function cleanCity(value){if(!value||typeof value.name!=='string'||!value.name.trim()||!validCoordinates(value.latitude,value.longitude)||!validTimezone(value.timezone))return null;return {name:value.name.trim().slice(0,160),country:isSaudiMakkah(value)?makkahCountry:String(value.country||'').slice(0,160),admin1:String(value.admin1||'').slice(0,160),latitude:value.latitude,longitude:value.longitude,timezone:value.timezone}}
export function mergeCities(...groups){const cities=[];for(const value of groups.flat()){const city=cleanCity(value);if(city&&!cities.some(other=>normal(other.name)===normal(city.name)&&normal(other.country)===normal(city.country)&&Math.abs(other.latitude-city.latitude)<.01&&Math.abs(other.longitude-city.longitude)<.01))cities.push(city)}return cities.slice(0,10)}
export function localCities(query,currentCity){const preferred=makkahFromQuery(query);const text=normal(query);return text.length<2?[]:mergeCities(preferred?[preferred]:[],[...commonCities,currentCity].filter(city=>city&&normal(city.name).startsWith(text)).sort((a,b)=>a.name.localeCompare(b.name,'ru')||String(a.admin1||'').localeCompare(String(b.admin1||''),'ru')))}
const lookupAbort=()=>Object.assign(new Error('City lookup cancelled'),{name:'AbortError'});
async function json(url,signal,fetcher,timeout=12000){
 const controller=new AbortController();let timer,abort;
 const deadline=new Promise((resolve,reject)=>{
  abort=()=>{controller.abort();reject(lookupAbort());};
  if(signal?.aborted){abort();return;}signal?.addEventListener('abort',abort,{once:true});
  timer=setTimeout(()=>{controller.abort();reject(Object.assign(new Error('City lookup timed out'),{name:'TimeoutError'}));},timeout);
 });
 // Also race JSON/body decoding: a stalled provider/WebView must not leave the
 // button disabled forever even if its fetch implementation ignores abort.
 const request=Promise.resolve().then(()=>{if(controller.signal.aborted)throw lookupAbort();return fetcher(url,{signal:controller.signal,credentials:'omit',cache:'no-store'});}).then(response=>{if(!response.ok)throw Error('City lookup unavailable');return response.json();});
 try{return await Promise.race([request,deadline]);}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
async function cityResults(query,signal,fetcher,timeout){
 const text=String(query||'').trim();
 if(text.length<2)return [];
 const url=new URL('https://geocoding-api.open-meteo.com/v1/search');
 url.search=new URLSearchParams({name:text,count:'10',language:'ru',format:'json'});
 const data=await json(url,signal,fetcher,timeout);
 return Array.isArray(data?.results)?data.results:[];
}
export async function searchCities(query,{signal,fetcher=fetch}={}){
 const results=await cityResults(query,signal,fetcher),preferred=makkahFromQuery(query);
 return mergeCities(preferred?[preferred]:[],results);
}
// Display a settlement, never a region/district returned as the provider's city field.
export function settlementName(value){
 if(typeof value!=='string')return '';let name=value.trim();
 name=name.replace(/^(?:муниципальное образование\s+)?городской округ(?:\s*[-—]\s*город)?\s+/iu,'').replace(/^(?:город|г\.)\s+/iu,'').replace(/\s*[,—-]?\s+городской округ$/iu,'').trim();
 if(!name||/(?:округ|район|область|муниципальн|district|county|borough|region|oblast|okrug)/iu.test(name))return '';
 return name;
}
function locationName(place){
 if(!place||typeof place!=='object')return '';
 const lists=[place.localityInfo?.informative,place.localityInfo?.administrative];
 const namedPlaces=lists.flatMap(list=>Array.isArray(list)?list:[]);
 const settlement=namedPlaces.find(item=>item&&/(?:city|town|village|settlement|город|село|деревня|пос[её]лок)/iu.test(String(item.description||''))&&!/(?:district|county|borough|municipal|район|округ|муниципальн)/iu.test(String(item.description||''))&&settlementName(item.name));
 const city=settlementName(place.city),locality=settlementName(place.locality),named=settlementName(settlement?.name);
 const administrativeCity=/(?:округ|район|область|муниципальн|district|county|borough|region|oblast|okrug)/iu.test(String(place.city||''));
 return administrativeCity?(named||locality||city):(city||named||locality);
}
export function cityFromLocation(place,zone,coords){
 const name=locationName(place);
 return name?cleanCity({name,country:place.countryName,admin1:place.principalSubdivision,latitude:coords.latitude,longitude:coords.longitude,timezone:zone?.timezone}):null;
}
function sameSettlement(name,other){
 return normal(name).normalize('NFC')===normal(other).normalize('NFC')||isMakkahName(name)&&isMakkahName(other);
}
async function timezoneFromSettlement(place,coords,signal,fetcher,started){
 const name=locationName(place);
 const country=normal(place?.countryName);
 if(!name||!country||!Number.isFinite(coords.accuracy)||coords.accuracy<0||coords.accuracy>3000)return null;
 const match=cities=>{
  const zones=new Set(cities.filter(city=>sameSettlement(name,city.name)&&normal(city.country)===country&&cityDistanceKm(coords,city)<=20&&validTimezone(city.timezone))
   .map(city=>city.timezone));
  return zones.size===1?[...zones][0]:null;
 };
 let timezone=match(commonCities);
 // Use only the remaining part of the original request budget.
 const remaining=12000-(Date.now()-started);
 if(!timezone&&remaining>0&&remaining<=12000&&!signal.aborted&&personalDataAllowed()){
  // Check raw candidates before the UI deduplicates nearby names.
  const results=await cityResults(name,signal,fetcher,Math.min(4000,remaining));
  timezone=match(results.filter(city=>city&&typeof city.name==='string'));
 }
 return timezone?{timezone}:null;
}
// Only call from the current device's fresh, consented Geolocation position. No IP fallback.
// A small memory-only cache is consulted only AFTER the location button obtains
// this device's consented coordinates. No rounded/nearby guesses or IP fallback.
const resolvedLocations=new WeakMap(),LOCATION_CACHE_MS=2*60*1000,LOCATION_CACHE_LIMIT=8;
export async function locateCity(coords,{signal,fetcher=fetch}={}){
 if(!personalDataAllowed()){resolvedLocations.delete(fetcher);throw Error('Выберите город вручную.');}
 if(signal?.aborted)throw lookupAbort();
 if(!validCoordinates(coords.latitude,coords.longitude))throw Error('Invalid coordinates');
 const latitude=coords.latitude,longitude=coords.longitude,accuracy=coords.accuracy,key=latitude+','+longitude,now=Date.now();
 let cache=resolvedLocations.get(fetcher);if(!cache){cache=new Map();resolvedLocations.set(fetcher,cache);}
 for(const [name,row]of cache)if(now<row.at||now-row.at>=LOCATION_CACHE_MS)cache.delete(name);
 const cached=cache.get(key);if(cached)return {...cached.city};
 const reverse=new URL('https://api.bigdatacloud.net/data/reverse-geocode-client');reverse.search=new URLSearchParams({latitude:String(latitude),longitude:String(longitude),localityLanguage:'ru'});
 const timezone=new URL('https://api.open-meteo.com/v1/forecast');timezone.search=new URLSearchParams({latitude:String(latitude),longitude:String(longitude),timezone:'auto'});
 const group=new AbortController(),cancel=()=>group.abort();signal?.addEventListener('abort',cancel,{once:true});if(signal?.aborted)cancel();
 let city,primaryZone;
 try{
  const [place,zone]=await Promise.all([json(reverse,group.signal,fetcher),json(timezone,group.signal,fetcher).catch(()=>null)]);
  if(signal?.aborted)throw lookupAbort();
  if(!personalDataAllowed()){cache.clear();throw Error('Выберите город вручную.');}
  const point={latitude,longitude,accuracy};
  primaryZone=validTimezone(zone?.timezone);
  const verifiedZone=primaryZone?zone:await timezoneFromSettlement(place,point,group.signal,fetcher,now);
  city=cityFromLocation(place,verifiedZone,point);
 }finally{group.abort();signal?.removeEventListener('abort',cancel);}
 if(signal?.aborted)throw lookupAbort();if(!personalDataAllowed()){cache.clear();throw Error('Выберите город вручную.');}
 if(!city)throw Error('City not resolved');
 if(primaryZone)cache.set(key,{at:Date.now(),city:{...city}});while(cache.size>LOCATION_CACHE_LIMIT)cache.delete(cache.keys().next().value);
 return city;
}
// Every new query invalidates the previous request, even if a provider ignores cancellation.
export function latestRequest(){let version=0,controller;return {start(){controller?.abort();controller=new AbortController();const id=++version;return {signal:controller.signal,current:()=>id===version&&!controller.signal.aborted}},cancel(){version++;controller?.abort()}}}
