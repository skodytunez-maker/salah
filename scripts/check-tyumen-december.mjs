import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildPrayerWidgetSnapshot} from '../dist/js/native-widget.js';
import {serverTimings,preferences,scheduleRows} from '../supabase/functions/background-reminders/core.mjs';
const table=JSON.parse(await readFile(new URL('../dist/data/al-hakk-tyumen.json',import.meta.url),'utf8'));
const days=Object.keys(table.days).filter(x=>x.startsWith('2026-12-'));
assert.equal(days.length,31);
for(let day=1;day<=31;day++){
 const key='2026-12-'+String(day).padStart(2,'0'),row=table.days[key];assert.ok(row,key+' present');assert.equal(row.source,'al-hakk');assert.equal(row.timezone,'Asia/Yekaterinburg');
 const values=['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'].map(k=>row.timings[k]);
 for(const value of values){assert.ok(value.startsWith(key+'T'));assert.ok(value.endsWith('+05:00'));assert.ok(Number.isFinite(Date.parse(value)));}
 for(let i=1;i<values.length;i++)assert.ok(Date.parse(values[i])>Date.parse(values[i-1]),key+' chronological order');
}
assert.equal(table.days['2026-12-01'].timings.Fajr,'2026-12-01T06:27:00+05:00');
assert.equal(table.days['2026-12-31'].timings.Isha,'2026-12-31T18:08:00+05:00');
assert.equal(table.days['2026-10-05'].timings.Fajr,'2026-10-05T04:40:00+05:00','Earlier verified timetable unchanged');
assert.equal(table.days['2026-11-01'],undefined,'Conflicting-year November source remains unpublished');
const p=preferences({city:{name:'Тюмень',latitude:57.1522,longitude:65.5272,timezone:'Asia/Yekaterinburg'},method:3,highLatitude:3,school:1,tyumenTimeSource:'al-hakk'});
const alHakkTimings=day=>serverTimings(day,table.days,p);
const native=buildPrayerWidgetSnapshot({city:p.city,school:1,method:3,startDay:'2026-12-01',days:table.days,timingsFor:alHakkTimings});
assert.equal(native.days[0].prayers.Fajr,alHakkTimings('2026-12-01').Fajr,'Widget and background reminder use the same December source');
assert.equal(serverTimings('2026-12-01',table.days,{...p,tyumenTimeSource:'calendar'}),null,'Official site table cannot impersonate user calendar');
console.log('PASS: December 31 days, source/date/timezone/order integrity, earlier times preserved, November withheld, widget/server consistency, source isolation.');

const selected=JSON.parse(await readFile(new URL('../dist/data/tyumen-december-2026.json',import.meta.url),'utf8'));
assert.deepEqual(Object.keys(selected.days),Array.from({length:31},(_,i)=>'2026-12-'+String(i+1).padStart(2,'0')));
const day='2026-12-04',city=p.city;
const expected=['06:47','08:57','12:32','13:44','14:11','15:59','18:00'];
const reference=selected.days[day];
assert.deepEqual([reference.timings.Fajr,reference.timings.Sunrise,reference.timings.Dhuhr,reference.asrFirst,reference.timings.Asr,reference.timings.Maghrib,reference.timings.Isha].map(t=>t.slice(11,16)),expected);
for(const [date,row] of Object.entries(selected.days)){
 assert.equal(row.source,'tyumen-table');
 assert.equal(row.timezone,city.timezone);
 const times=[row.timings.Fajr,row.timings.Sunrise,row.timings.Dhuhr,row.asrFirst,row.timings.Asr,row.timings.Maghrib,row.timings.Isha];
 for(const [i,time] of times.entries()){assert.ok(time.startsWith(date+'T')&&time.endsWith('+05:00'));if(i)assert.ok(Date.parse(time)>Date.parse(times[i-1]));}
}
const storage=new Map(),requests=[];
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
const fileResponse=async url=>{const file=new URL(url,'https://fixture.invalid/').pathname.split('/').at(-1);requests.push(file);return new Response(await readFile(new URL('../dist/data/'+file,import.meta.url)));};
globalThis.fetch=fileResponse;
const {updateSettings}=await import('../dist/js/storage.js');
const {loadMonth,timingsFor,formatTime,cachedDays}=await import('../dist/js/prayers.js');
updateSettings({city,school:1,tyumenTimeSource:'calendar'});
const legacyCache=new Map([['tyumen-published-v4:calendar',{}]]);
const calendarSettings={...p,tyumenTimeSource:'calendar'};
const server=await scheduleRows(calendarSettings,Date.parse(day+'T12:00:00+05:00'),{cache:{get:async k=>legacyCache.get(k),put:async(k,v)=>legacyCache.set(k,v)},fetcher:fileResponse});
assert.ok(legacyCache.has('tyumen-published-v6:calendar'),'Ignore stale November-only combined cache');
const web=await loadMonth(day);
assert.equal(web[day].source,'tyumen-table');
assert.equal(web['2026-11-30'].source,'tyumen-table');
assert.equal(web['2026-12-31'].source,'tyumen-table');
assert.ok(!requests.includes('al-hakk-tyumen.json'),'An explicit Calendar selection must use its published table');
for(const [school,asr]of [[0,'13:44'],[1,'14:11']]){
 updateSettings({school});
 const times=timingsFor(day,web);
 assert.equal(formatTime(times.Asr,city.timezone),asr);
 assert.equal(formatTime(times.Sunrise,city.timezone),'08:57');
 for(const key of ['Fajr','Dhuhr','Asr','Maghrib','Isha'])assert.equal(times[key],serverTimings(day,server,{...calendarSettings,school})[key],key);
 const widget=buildPrayerWidgetSnapshot({city,school,method:3,startDay:day,days:web,timingsFor:date=>timingsFor(date,web)});
 assert.equal(widget.days[0].prayers.Asr,times.Asr);
}
updateSettings({tableOffsets:{Fajr:2}});
assert.equal(formatTime(timingsFor(day,web).Fajr,city.timezone),'06:49');
updateSettings({tableOffsets:{Fajr:0}});
globalThis.fetch=async()=>{throw Error('offline');};
assert.equal((await loadMonth(day))[day].timings.Isha,reference.timings.Isha);
assert.equal(cachedDays()['2026-12-31'].source,'tyumen-table');
globalThis.fetch=fileResponse;
for(const tyumenTimeSource of ['auto','al-hakk']){
 requests.length=0;updateSettings({tyumenTimeSource});
 const original=await loadMonth(day);
 assert.deepEqual(original[day],table.days[day]);
 assert.ok(!requests.includes('tyumen-december-2026.json'),'Existing December sources remain independent');
}
const worker=await readFile(new URL('../dist/sw.js',import.meta.url),'utf8');
assert.ok(JSON.parse(worker.match(/const ASSETS=(\[[^\n]*\]);/)[1]).includes('./data/tyumen-december-2026.json'));
console.log('PASS: user-selected December calendar loads all 31 verified rows, both Asr values, saved offline data and its own reminder cache. Auto and Al-Hakk keep their original December source.');

// January follows December in both Auto and Calendar. The explicit Al-Hakk selection stays isolated.
const january=JSON.parse(await readFile(new URL('../dist/data/tyumen-january-2027.json',import.meta.url),'utf8'));
assert.equal(Object.keys(january.days).length,31);
assert.ok(JSON.parse(worker.match(/const ASSETS=(\[[^\n]*\]);/)[1]).includes('./data/tyumen-january-2027.json'));
await assert.rejects(loadMonth('2027-01-01'),/нет данных/);
for(const source of ['auto','calendar']){
 updateSettings({tyumenTimeSource:source});
 const webDays=await loadMonth('2027-01-01');
 const prefs=preferences({...calendarSettings,tyumenTimeSource:source});
 const cacheRows=new Map([['tyumen-published-v5:calendar',{}],['tyumen-published-v4:auto',{}]]);
 const rows=await scheduleRows(prefs,Date.parse('2027-01-01T12:00:00+05:00'),{cache:{get:async k=>cacheRows.get(k),put:async(k,v)=>cacheRows.set(k,v)},fetcher:fileResponse});
 for(let i=1;i<=31;i++){
  const date='2027-01-'+String(i).padStart(2,'0'),row=january.days[date];
  assert.equal(row.timezone,city.timezone);
  assert.deepEqual(webDays[date],row);
  assert.deepEqual(rows[date],row);
  const {Fajr,Sunrise,Dhuhr,Asr,Maghrib,Isha}=row.timings;
  const values=[Fajr,Sunrise,Dhuhr,row.asrFirst,Asr,Maghrib,Isha];
  for(const [j,value] of values.entries()){
   assert.ok(value.startsWith(date+'T')&&value.endsWith('+05:00'));
   if(j)assert.ok(Date.parse(value)>Date.parse(values[j-1]));
  }
  for(const school of [0,1]){
   const times=timingsFor(date,webDays,school);
   assert.equal(times.Asr,Date.parse(school?Asr:row.asrFirst));
   assert.equal(times.Asr,serverTimings(date,rows,{...prefs,school}).Asr);
   assert.equal(buildPrayerWidgetSnapshot({city,school,method:3,startDay:date,days:webDays,timingsFor:d=>timingsFor(d,webDays,school)}).days[0].prayers.Asr,times.Asr);
  }
 }
 assert.equal(formatTime(timingsFor('2027-01-31',webDays,1).Asr,city.timezone),'15:09');
 globalThis.fetch=async()=>{throw Error('offline')};
 assert.deepEqual((await loadMonth('2027-01-15'))['2027-01-15'],january.days['2027-01-15']);
 globalThis.fetch=fileResponse;
}
console.log('PASS: January 2027, both Asr columns, web, widget, offline, reminder rows and source isolation.');
