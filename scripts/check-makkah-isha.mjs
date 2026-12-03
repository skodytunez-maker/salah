import assert from 'node:assert/strict';
import {localCities} from '../dist/js/city-data.js';
import {guestSelectedContext} from '../dist/js/guest-context.js';
import {eventsFor,preferences,scheduleRows,serverTimings} from '../supabase/functions/background-reminders/core.mjs';

const storage=new Map();
globalThis.localStorage={
 getItem:key=>storage.get(key)??null,
 setItem:(key,value)=>storage.set(key,value),
 removeItem:key=>storage.delete(key)
};
const {settings,updateSettings,normalizeSettings}=await import('../dist/js/storage.js');
const {cachedDays,formatTime,loadMonth,nextPrayer,timingsFor}=await import('../dist/js/prayers.js');
const {travelCitySelection}=await import('../dist/js/travel-mode.js');

const day='2026-12-03',ramadan='2027-02-15',makkah=localCities('مكة')[0];
const california={name:'Мекка',country:'США',latitude:33.57219,longitude:-116.0782,timezone:'America/Los_Angeles'};
const zone='Asia/Riyadh';
const iso=(date,time)=>date+'T'+time+':00+03:00';
const base={Fajr:'05:24',Sunrise:'06:43',Dhuhr:'12:10',Asr:'15:17',Maghrib:'17:38',Isha:'18:52'};
// AlAdhan calendar/2026/12, method 3, school 0, at SALAH's bundled Makkah coordinates.
const row={
 timings:Object.fromEntries(Object.entries(base).map(([prayer,time])=>[prayer,iso(day,time)])),
 date:{gregorian:{date:'03-12-2026'},hijri:{month:{number:6}}},
 meta:{timezone:zone,method:{id:3,name:'Muslim World League'}}
};
let requests=0;
globalThis.fetch=async input=>{
 requests++;
 const url=new URL(input);
 assert.equal(url.origin,'https://api.aladhan.com');
 assert.equal(url.pathname,'/v1/calendar/2026/12');
 assert.equal(url.searchParams.get('method'),'3','The base method for the other prayers stays the same');
 assert.equal(url.searchParams.get('school'),'0');
 return {ok:true,json:async()=>({code:200,data:[row]})};
};

const display=times=>Object.fromEntries(Object.entries(times).map(([key,value])=>[key,formatTime(value,zone)]));
updateSettings({...travelCitySelection(makkah),method:3,school:0});
assert.deepEqual(guestSelectedContext(settings.city),{city:'Мекка',country:'Саудовская Аравия'});
const mislabelled=travelCitySelection({...makkah,country:'США'});
assert.equal(normalizeSettings(mislabelled).city.country,'Саудовская Аравия');
assert.deepEqual(guestSelectedContext(normalizeSettings(travelCitySelection(california)).city),{city:'Мекка',country:'США'});
assert.equal(guestSelectedContext(normalizeSettings({}).city),null,'No guest location is inferred without a saved selection');
const days=await loadMonth(day);
assert.equal(requests,1);
assert.equal(days[day].method,'Muslim World League');
assert.equal(days[day].timings.Isha,iso(day,'18:52'),'The original provider row stays intact');
assert.deepEqual(display(timingsFor(day,days)),{...base,Isha:'19:08'});
assert.equal(nextPrayer(Date.parse(iso(day,'18:55')),day,days).time,Date.parse(iso(day,'19:08')));

globalThis.fetch=async()=>{throw Error('Network disabled');};
assert.deepEqual(display(timingsFor(day,cachedDays())),{...base,Isha:'19:08'},'Existing cached times work offline');
updateSettings({offsets:{Maghrib:3,Isha:2}});
assert.deepEqual(display(timingsFor(day,days)),{...base,Maghrib:'17:41',Isha:'19:10'},'Manual offsets stay separate');
updateSettings({offsets:{Maghrib:0,Isha:0}});

const ramadanRow={
 ...days[day],
 hijri:{month:{number:9}},
 timings:{Maghrib:iso(ramadan,'18:18'),Isha:iso(ramadan,'19:32')}
};
assert.equal(formatTime(timingsFor(ramadan,{[ramadan]:ramadanRow}).Isha,zone),'20:18','Method 4 in Ramadan uses 120 minutes');

const medina=localCities('Медина')[0];
updateSettings(travelCitySelection(medina));
assert.deepEqual(display(timingsFor(day,days)),base,'The same timezone and country do not change Medina');
updateSettings(travelCitySelection({...makkah,name:'Makkah'}));
assert.equal(display(timingsFor(day,days)).Isha,'19:08','English and Russian city records use the same rule');
updateSettings(travelCitySelection({...makkah,latitude:medina.latitude,longitude:medina.longitude}));
assert.equal(display(timingsFor(day,days)).Isha,'18:52','A distant place with the same name stays out of scope');
updateSettings({...travelCitySelection(makkah),method:5});
assert.deepEqual(display(timingsFor(day,days)),base,'An explicitly selected alternative method remains available');
updateSettings({method:4});
const providerMethod4={
 ...days[day],method:'Umm Al-Qura University, Makkah',
 timings:{...row.timings,Fajr:iso(day,'05:22'),Isha:iso(day,'19:08')}
};
assert.deepEqual(display(timingsFor(day,{[day]:providerMethod4})),{...base,Fajr:'05:22',Isha:'19:08'},'Full method 4 still uses its own provider values');
Object.assign(settings,{method:3,mosque:true,mosqueTimes:{Fajr:'05:25',Dhuhr:'12:15',Asr:'15:20',Maghrib:'17:40',Isha:'19:20'}});
assert.equal(display(timingsFor(day,days)).Isha,'19:20','A manually entered mosque time takes priority');

const push=preferences({
 city:makkah,method:3,school:0,highLatitude:3,
 reminders:{enabled:true,prayers:{Isha:{atTime:true,beforeMinutes:5}}}
});
const now=Date.parse(iso(day,'12:00')),serverCache=new Map();
const cache={
 get:async key=>key.startsWith('aladhan:')?{[day]:{timings:row.timings}}:serverCache.get(key),
 put:async(key,value)=>serverCache.set(key,value)
};
const pushRows=await scheduleRows(push,now,{cache,fetcher:async input=>{
 const url=new URL(input);
 assert.equal(url.searchParams.get('method'),'3');
 return {ok:true,json:async()=>({data:[row]})};
}});
assert.equal(serverCache.size,1,'Makkah refreshes old rows missing the Hijri month');
assert.deepEqual(display(serverTimings(day,pushRows,push)),{
 Fajr:'05:24',Dhuhr:'12:10',Asr:'15:17',Maghrib:'17:38',Isha:'19:08'
});
const ishaEvents=eventsFor(push,pushRows,now).filter(event=>event.key==='Isha');
assert.deepEqual(ishaEvents.map(event=>[event.phase,formatTime(event.at,zone)]),[['before:5','19:03'],['at','19:08']]);
const servedFromCache=await scheduleRows(push,now,{cache,fetcher:async()=>{throw Error('Cached Makkah must not need a second request');}});
assert.deepEqual(servedFromCache,pushRows);
console.log('PASS: Makkah 2026-12-03 Maghrib 17:38 / Isha 19:08; alerts, other prayers, offline cache, Ramadan, offsets and method selection.');
