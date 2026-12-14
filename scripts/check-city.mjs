import assert from 'node:assert/strict';
import{localCities,mergeCities,searchCities,locateCity,cityFromLocation,nearbyCitySuggestions,latestRequest}from '../dist/js/city-data.js';
const tyumen=localCities('Тю').find(city=>city.name==='Тюмень'&&city.timezone==='Asia/Yekaterinburg');assert.ok(localCities('Тю').some(city=>city.name==='Тюкалинск'),'Two letters cannot suggest only Tyumen');assert.ok(localCities('Тю').filter(city=>city.name==='Тюмень').length>1,'Homonymous settlements are kept');assert.equal(tyumen.name,'Тюмень');assert.equal(tyumen.timezone,'Asia/Yekaterinburg');assert.equal(localCities('ме')[0].name,'Медина');assert.deepEqual(localCities('Т'),[]);
const makkah=localCities('Мекка');
assert.equal(makkah.length,1);
for(const query of ['مكة','مكة المكرمة','  مكة   المكرمة  ','مَكَّة الْمُكَرَّمَة','مكـه المكرمه','Mecca','Makkah','Мекка, Саудовская Аравия','Mecca Saudi Arabia','مكة، السعودية']){
 assert.deepEqual(localCities(query),makkah,'Common spellings find the existing Saudi city');
}
assert.deepEqual(localCities('مكة كندا'),[],'An unrelated city query is not aliased to Makkah');
const california={name:'Мекка',country:'США',admin1:'Калифорния',latitude:33.57219,longitude:-116.0782,timezone:'America/Los_Angeles'};
const meccaResults=results=>async()=>({ok:true,json:async()=>({results})});
assert.deepEqual(await searchCities('Mecca',{fetcher:meccaResults([california])}),[makkah[0],california]);
assert.deepEqual(await searchCities('Мекка',{fetcher:meccaResults([california,{...makkah[0],country:'США'}])}),[makkah[0],california],'A wrong country label can be corrected only when the coordinates and timezone identify Saudi Makkah');
assert.deepEqual(await searchCities('Mecca, California',{fetcher:meccaResults([california])}),[california]);
assert.equal(cityFromLocation({city:'городской округ Тюмень',locality:'Центральный район'}, {timezone:'Asia/Yekaterinburg'},{latitude:57.15,longitude:65.52}).name,'Тюмень');
assert.equal(cityFromLocation({city:'городской округ Тюмень',locality:'Каскара'}, {timezone:'Asia/Yekaterinburg'},{latitude:57.2,longitude:65.7}).name,'Каскара','A village name wins over its encompassing district');
assert.equal(cityFromLocation({city:'Тюменский муниципальный округ',locality:'Каскара'}, {timezone:'Asia/Yekaterinburg'},{latitude:57.2,longitude:65.7}).name,'Каскара');
assert.equal(cityFromLocation({city:'Тюменский район',locality:'Центральный район',localityInfo:{informative:[{name:'Тюмень',description:'City'}]}}, {timezone:'Asia/Yekaterinburg'},{latitude:57.15,longitude:65.52}).name,'Тюмень');
assert.equal(cityFromLocation({city:'Тюменская область',locality:'Тюменский округ'}, {timezone:'Asia/Yekaterinburg'},{latitude:57.15,longitude:65.52}),null,'A district alone cannot masquerade as a city');
const existing={name:'Тюкалинск',latitude:55.873,longitude:72.196,timezone:'Asia/Omsk',country:'Россия'};assert.ok(localCities('Тю',existing).some(c=>c.name==='Тюкалинск'));
assert.equal(mergeCities([tyumen],[{...tyumen,latitude:tyumen.latitude+.005}]).length,1);assert.equal(mergeCities([tyumen],[{...tyumen,latitude:10}]).length,2);assert.equal(mergeCities([{...tyumen,timezone:'not-a-timezone'},{...tyumen,latitude:100}]).length,0);
let urls=[];const search=await searchCities('Тюм',{fetcher:async(url,options)=>{urls.push(String(url));assert.equal(options.credentials,'omit');return {ok:true,json:async()=>({results:[tyumen,{name:'bad'}]})}}});assert.equal(search.length,1);assert.equal(new URL(urls[0]).searchParams.get('name'),'Тюм');
// These are local test doubles only: no external reverse request uses fictional/stored GPS.
const sameName=await searchCities('Тюмень',{fetcher:async()=>({ok:true,json:async()=>({results:[tyumen,{...tyumen,latitude:58.41553,longitude:49.23639,timezone:'Europe/Kirov',admin1:'Кировская область'}]})})});assert.equal(sameName.length,2);assert.notEqual(sameName[0].timezone,sameName[1].timezone,'Names alone cannot merge distinct cities');
const coords={latitude:57.150123,longitude:65.520987};const located=await locateCity(coords,{fetcher:async url=>{urls.push(String(url));return {ok:true,json:async()=>String(url).includes('bigdatacloud')?{city:'Тюмень',countryName:'Россия'}:{timezone:'Asia/Yekaterinburg'}}}});assert.equal(located.name,'Тюмень');assert.equal(located.latitude,coords.latitude);assert.equal(located.longitude,coords.longitude);assert.equal(located.timezone,'Asia/Yekaterinburg');
assert.equal(cityFromLocation({locality:'Село'}, {timezone:'Asia/Omsk'},coords).name,'Село');assert.equal(cityFromLocation({}, {timezone:'Asia/Omsk'},coords),null);assert.equal(cityFromLocation({city:'Медина'}, {timezone:'Invalid'},coords),null);
await assert.rejects(locateCity(coords,{fetcher:async()=>({ok:false})}));await assert.rejects(locateCity({latitude:NaN,longitude:5},{fetcher:()=>{throw Error('Should not fetch invalid position')}}));
const usable=value=>({ok:true,json:async()=>value});
const noForecast=await locateCity({...coords,accuracy:80},{fetcher:async url=>url.hostname==='api.bigdatacloud.net'?usable({city:'Тюмень',countryName:'Россия'}):{ok:false}});
assert.equal(noForecast.timezone,'Asia/Yekaterinburg','A forecast outage must not discard a recognized local city');
assert.equal(noForecast.latitude,coords.latitude);
const kas={accuracy:70,name:'Каскара',country:'Россия',latitude:57.265,longitude:65.752,timezone:'Asia/Yekaterinburg'};
const noZone=async(url,result=kas)=>url.hostname==='api.bigdatacloud.net'?usable({locality:'Каскара',countryName:'Россия',localityInfo:{informative:{invalid:true}}}):url.hostname==='geocoding-api.open-meteo.com'?usable({results:[result]}):usable({timezone:'Invalid'});
assert.equal((await locateCity(kas,{fetcher:url=>noZone(url)})).timezone,kas.timezone);
await assert.rejects(locateCity(kas,{fetcher:url=>noZone(url,{...kas,latitude:60})}),'A distant homonym is not a timezone source');
await assert.rejects(locateCity(kas,{fetcher:url=>noZone(url,{...kas,country:'США'})}),'A cross-border homonym is not a timezone source');
assert.equal(nearbyCitySuggestions({...coords,accuracy:200})[0]?.timezone,'Asia/Yekaterinburg');
assert.deepEqual(nearbyCitySuggestions({...coords,accuracy:15000}),[],'A low-accuracy fix must not offer a nearby city as a fallback');
assert.equal(nearbyCitySuggestions({...kas,accuracy:50},kas)[0]?.name,'Каскара');
const queue=latestRequest(),first=queue.start(),second=queue.start();assert.equal(first.signal.aborted,true);assert.equal(first.current(),false);assert.equal(second.current(),true);queue.cancel();assert.equal(second.current(),false);const third=queue.start();assert.equal(third.current(),true);
console.log('PASS: two-letter city suggestions, selected-city matching, deduplication, remote validation, precise GPS with correct city timezone, failed lookup, stale/cancelled requests.');

// Partial results must not turn a poor fix, a homonym, or a stale lookup into a city change.
for(const [city,alias] of [[makkah[0],'مكة المكرمة'],[localCities('Медина')[0],'Медина'],[tyumen,'Тюмень']]){
 const point={latitude:city.latitude+.001,longitude:city.longitude-.002,accuracy:75},calls=[];
 const fetcher=async url=>{
  calls.push(url.hostname);
  if(url.hostname==='api.bigdatacloud.net')return usable({city:alias,countryName:city.country});
  return {ok:false};
 };
 const located=await locateCity(point,{fetcher});
 assert.equal(located.timezone,city.timezone);assert.equal(located.latitude,point.latitude);assert.equal(located.longitude,point.longitude);
 assert.equal(calls.length,2,'A local match needs no additional requests');
 await assert.rejects(locateCity({...point,accuracy:15000},{fetcher}),'Do not reuse a low-confidence fallback or a poor position');
}
await assert.rejects(locateCity(kas,{fetcher:async url=>url.hostname==='geocoding-api.open-meteo.com'?usable({results:[kas,{...kas,timezone:'Asia/Omsk'}]}):noZone(url)}),'Two possible zones cannot be collapsed into one result');
await assert.rejects(locateCity(kas,{fetcher:async url=>url.hostname==='api.bigdatacloud.net'?usable({locality:kas.name}):noZone(url)}),'Country is required for fallback');
{
 const pending=new AbortController();
 const fetcher=async(url,options)=>{
  if(url.hostname!=='geocoding-api.open-meteo.com')return noZone(url);
  assert.equal(url.searchParams.get('name'),kas.name);
  assert.equal(url.searchParams.has('latitude')||url.searchParams.has('longitude'),false);
  assert.equal(options.credentials,'omit');pending.abort();return usable({results:[kas]});
 };
 await assert.rejects(locateCity(kas,{signal:pending.signal,fetcher}),error=>error.name==='AbortError');
}
console.log('PASS: verified timezone fallback in Tyumen, Makkah and Medina, country, precision, ambiguity and cancellation guards.');
