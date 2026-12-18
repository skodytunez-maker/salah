import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {continuousDay,radioOrder} from '../dist/js/radio-candidates.js';
import {continuousDay as edgeDay} from '../supabase/functions/radio-program/day.mjs';
import {radioIdent} from '../dist/js/radio-station.js';
import {reciterHasSurah} from '../dist/js/quran-reciters.js';
import {dailySuggestions,weekSummary,weekSlides} from '../dist/js/listening-week.js';
import {minuteFor} from '../dist/js/quran-minute.js';
import {nextSurface,observeSurface} from '../dist/js/weather-surface.js';
import {buildReminderEvents} from '../dist/js/reminder-events.js';
import {reminderNotificationText} from '../dist/js/notification-language.js';
const zone='Asia/Yekaterinburg',day=86400000;
for(let i=0;i<6;i++){
 const start=Date.UTC(2026,11,17+7*i,19,0);
 const plan=continuousDay(start,zone);
 assert.deepEqual(plan,edgeDay(start,zone));
 const times=radioOrder(plan.tracks,start,(plan.until-start)/3600000,zone);
 assert.equal(times.length,plan.tracks.length);
 const kahf=plan.tracks.flatMap((t,j)=>t.surah===18?[times[j]]:[]);
 console.log('Friday',i,kahf);
 assert.equal(kahf.length,1);
 assert.ok(kahf[0]>='08:00'&&kahf[0]<'18:00');
 const slot={key:'station',from:10*3600000};
 assert.equal(radioIdent(slot,start,null,zone),'station-salawat');
 assert.equal(radioIdent({...slot,from:14*3600000},start,null,zone),'station-dua');
 assert.notEqual(radioIdent(slot,start,null,'UTC'),'station-salawat');
}
const chosen=new Set();
for(let i=0;i<14;i++){
 const [n,a]=minuteFor(new Date(Date.UTC(2026,11,17)+i*day).toISOString().slice(0,10));
 const text=JSON.parse(await readFile(new URL('../dist/data/quran/'+n+'.json',import.meta.url)));
 const verse=text.verses[a-1];
 assert.ok(verse.translation&&verse.arabic);
 chosen.add(verse.number);
 assert.ok((await stat(new URL('../dist/assets/radio-host/verse-'+n+'-'+a+'.mp3',import.meta.url))).size>1000);
}
assert.equal(chosen.size,14);
const radioOnly=weekSummary({},new Date(2026,11,17),{'2026-12-17':{seconds:725}});
assert.equal(radioOnly.total,725);assert.equal(radioOnly.active,1);assert.equal(radioOnly.leader,undefined);
assert.equal(weekSlides(radioOnly,10).length,3);
const manual=weekSummary({'2026-12-17':{'ar.husary':12}},new Date(2026,11,17),{'2026-12-17':{seconds:725}});
assert.deepEqual(manual.leader,['ar.husary',12]);assert.equal(manual.total,737);
const w=weekSummary({'2026-12-10':{'ar.husary':9000},'2026-12-11':{'ar.husary':59},'2026-12-17':{'ar.alafasy':600}},new Date(2026,11,17));
assert.equal(w.total,659);assert.equal(w.active,1);assert.equal(w.leader[0],'ar.alafasy');
assert.equal(weekSlides(w,10).length,4);assert.equal(weekSlides(w,15).length,3);
const today='2026-12-18';
for(const timeZone of [zone,'Europe/Berlin','Asia/Kathmandu','America/New_York']){
 const events=(enabled,heardDay)=>buildReminderEvents({enabled:true,quranMorning:false,quranEvening:enabled},{today,heardDay,cityKey:'test',timeZone,quranMorning:true,timingsFor:()=>({})}).filter(e=>e.day===today&&e.kind.startsWith('quran-'));
 assert.equal(events(false).length,0);assert.equal(events(true,today).length,0);
 const list=events(true);assert.equal(list.length,1);
 assert.equal(new Intl.DateTimeFormat('en-GB',{timeZone,hour:'2-digit',minute:'2-digit'}).format(list[0].at),'20:00');
 assert.ok(!/\d/.test(reminderNotificationText(list[0],'ru')));
}
const snow={kind:'snow',precipitation:.6},rain={kind:'rain',precipitation:.7};
const a=nextSurface(null,0,snow,-7),b=nextSurface(a,900000,snow,-7),c=nextSurface(b,1800000,rain,5);
assert.ok(a.snow<b.snow&&b.snow>c.snow&&c.water>0);
assert.equal(nextSurface(null,0,{kind:'clear'},-7).snow,0);
const clear={kind:'clear'};
const frosty=nextSurface(null,0,clear,-12,.14);
assert.equal(frosty.depth,.14);
assert.equal(nextSurface(frosty,300000,clear,-10).depth,.14);
const thaw=nextSurface(frosty,300000,clear,3,0);
assert.ok(thaw.depth>0&&thaw.depth<.075);
assert.equal(nextSurface(thaw,1200000,clear,4,0).depth,0);
assert.equal(nextSurface(frosty,90000000,clear,-1).depth,null);
console.log('PASS daily listening, calendar, snow and rain');

const selectionIndex=JSON.parse(await readFile(new URL('../dist/data/quran-index.json',import.meta.url),'utf8'));
assert.deepEqual(dailySuggestions(radioOnly,selectionIndex),[]);
assert.deepEqual(dailySuggestions({...w,leader:['ar.kamilsamigullin',65]},selectionIndex),[]);
const picks=dailySuggestions(w,selectionIndex,5);
assert.equal(picks.length,2);
assert.equal(picks[0].reader.id,'ar.alafasy');
assert.notEqual(picks[0].reader.id,picks[1].reader.id);
assert.notEqual(picks[0].surah.number,picks[1].surah.number);
assert.ok(picks[0].surah.ayahs<=25);
assert.deepEqual(dailySuggestions(w,selectionIndex,5),picks);
for(const {reader,surah} of picks)assert.ok(reciterHasSurah(reader.id,surah.number));

const freshSnow={...snow,fresh:true},gap={fresh:false};
const stamp=20000000;
const covered=observeSurface('yard-a',stamp,freshSnow,-8,false,.08);
assert.equal(covered.depth,.08);
const brief=observeSurface('yard-a',stamp+30000,gap,undefined,false);
assert.equal(brief.depth,covered.depth,'snow survives a short weather gap');
assert.equal(brief.water,0);
assert.equal(observeSurface('yard-a',stamp+60000,freshSnow,undefined,false).depth,covered.depth);
assert.equal(observeSurface('yard-a',stamp+3600000,gap).depth||0,0);
assert.equal(observeSurface('yard-b',stamp+31000,gap).depth||0,0);
assert.equal(observeSurface('yard-b',stamp+32000,{kind:'clear',fresh:true},-5,false,0).depth,0);

