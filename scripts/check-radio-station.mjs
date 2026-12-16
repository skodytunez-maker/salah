import assert from 'node:assert/strict';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {radioDay,dueEvent,mountRadioStation} from '../dist/js/radio-station.js';
import {setForegroundAudio,foregroundAudioBusy} from '../dist/js/audio-focus.js';
import {readFile} from 'node:fs/promises';
const win=new Window({url:'https://example.test/'}),doc=win.document;
const keys=['Fajr','Dhuhr','Asr','Maghrib','Isha'];
const base=Date.UTC(2026,11,15),minute=60000;
const times=Object.fromEntries(keys.map((k,i)=>[k,base+[419,757,823,955,1079][i]*minute]));
const tomorrow=Object.fromEntries(keys.map(k=>[k,times[k]+86400000]));
const clock={times,tomorrow,date:'2026-12-15',city:'Тюмень',format:t=>new Date(t).toISOString().slice(11,16)};
const rows=radioDay(clock);
const radioDue=(_,p,n)=>dueEvent(clock,p,n)?.key;
assert.deepEqual(rows.map(r=>r.id),['mansour-fajr','nafees','qatami','mulla','saad']);
assert.equal(new Set(rows.map(r=>r.en)).size,5);
assert.equal(new Set(rows.map(r=>r.src)).size,5);
const approved='https://raw.githubusercontent.com/Kiwifu/adhan-mp3/b9180a2bb769f74cff8e378ef2cc7aaf8db5cd5b/';
assert.ok((await readFile(new URL('../dist/index.html',import.meta.url),'utf8')).includes('media-src '+approved+' '));
for(const row of rows){
 assert.equal(radioDue(rows,row.at-1000,row.at),row.key);
 assert.equal(radioDue(rows,row.at,row.at+2000),undefined);
 assert.equal(radioDue(rows,row.at-20000,row.at),undefined);
 assert.equal(radioDue(rows,null,row.at),undefined);
 if(row.key!=='Fajr'){
  assert.ok(row.src.startsWith(approved)&&row.src.endsWith('.mp3'));
  assert.ok(decodeURIComponent(row.src).includes(({nafees:'Ahmad_Al_Nafees',qatami:'Nasser_Al_Qatami',mulla:'Ali_Ibn_Ahmad_Mala',saad:'Muhammad_Ramadan_Saad'})[row.id]));
 }
 const b=await readFile(new URL('../dist/'+(row.key==='Fajr'?row.src:'assets/audio/adhan-mansour.mp3'),import.meta.url));
 assert.ok(b.length>1000000);
}
for(const v of ['warm','clear'])for(const k of ['morning','evening']){
 assert.ok((await readFile(new URL('../dist/assets/radio-host/'+v+'-'+k+'.mp3',import.meta.url))).length>30000);
}
doc.body.innerHTML='<main><div class="radio-pages"></div></main>';
let tick,stopped=false,allowed=true,t=times.Fajr-2000,voice='warm';
const played=[];
const set=win.setInterval.bind(win),clear=win.clearInterval.bind(win);
win.setInterval=fn=>{tick=fn;return 101;};win.clearInterval=id=>{assert.equal(id,101);stopped=true;};
function createAudio(){return {pause(){this.paused=true;},removeAttribute(){},load(){this.currentTime=0;},play(){played.push(this);this.onplaying();return Promise.resolve()}};}
const mount=()=>mountRadioStation(doc.querySelector('main'),{host:{stop(){},voice:()=>voice},readClock:()=>clock,now:()=>t,allowed:()=>allowed,createAudio});
const radio=mount(),el=s=>doc.querySelector(s),last=()=>played.at(-1),toggle=()=>el('[data-auto]').click();
const end=()=>last().onended();
assert.equal(el('.rs-hero time').textContent,'06:59');
assert.equal(played.length,0);toggle();
t+=2000;tick();assert.ok(last().src.endsWith('mansour-fajr.mp3'));
tick();assert.equal(played.length,1);end();
t+=299000;tick();t+=2000;tick();assert.ok(last().src.endsWith('warm-morning.mp3'));end();
clock.reminders={enabled:true,prayers:{Dhuhr:{adhan:true}}};
const at=stamp=>{t=stamp-1000;tick();t+=2000;tick();};
at(times.Dhuhr);assert.equal(played.length,2,'existing adhan takes priority');
setForegroundAudio('Quran',true);at(times.Asr);assert.equal(played.length,2);setForegroundAudio('Quran',false);
at(times.Maghrib);assert.equal(last().src,rows[3].src);end();
voice='clear';at(times.Maghrib+300000);assert.ok(last().src.endsWith('clear-evening.mp3'));end();
at(times.Maghrib+300000);assert.equal(played.length,4,'no duplicate');
radio.tab('quiz');at(times.Isha);radio.tab('air');tick();assert.equal(played.length,4);
assert.equal(el('.rs-hero time').textContent,'06:59');
el('[data-track="Isha"]').click();assert.equal(last().src,rows[4].src);
const stale=last().onended;el('[data-track="Asr"]').click();stale();assert.ok(last().src===rows[2].src&&!last().paused);
last().onerror();assert.equal(foregroundAudioBusy(),false);
voice='off';clock.date='2026-12-16';at(times.Fajr+300000);assert.equal(played.length,6);
toggle();at(times.Isha);assert.equal(played.length,6);
el('[data-track="Dhuhr"]').click();assert.equal(last().src,rows[1].src);
allowed=false;tick();assert.ok(last().paused);
radio.dispose();assert.ok(stopped);assert.equal(foregroundAudioBusy(),false);
import {dateKey,formatTime,addDays} from '../dist/js/prayers.js';
import {localTimestamp} from '../dist/js/reminder-events.js';
const nasheeds=Array.from({length:16},(_,i)=>({src:'blob:track-'+i}));
// The browser zone for these tests may differ from every selected city.
for(const [zone,date,sunset,expected] of [
 ['Asia/Riyadh','2026-12-03','17:38','2026-12-03T14:38:00Z'],
 ['Asia/Yekaterinburg','2026-12-18','15:55','2026-12-18T10:55:00Z'],
 ['Asia/Kathmandu','2026-12-18','17:30','2026-12-18T11:45:00Z'],
 ['America/New_York','2026-03-06','17:30','2026-03-06T22:30:00Z'],
 ['America/New_York','2026-03-13','17:30','2026-03-13T21:30:00Z'],
 ['Pacific/Kiritimati','2026-12-18','17:30','2026-12-18T03:30:00Z'],
 ['Pacific/Honolulu','2026-12-18','17:30','2026-12-19T03:30:00Z']
]){
 const at=localTimestamp(date,sunset,zone);
 assert.equal(at,Date.parse(expected));assert.equal(formatTime(at,zone),sunset);
 const city={date:dateKey(new Date(at),zone),zone,times:{Maghrib:at,Asr:at-120*minute}};
 assert.equal(city.date,date);
 for(const [delta,key] of [[-60,date==='2026-12-03'?undefined:'friday'],[-5,'before-maghrib'],[0,'Maghrib'],[5,'evening']]){
  const n=at+delta*minute;
  assert.equal(dueEvent(city,n-1000,n)?.key,key,zone+' '+date+' '+delta);
 }
 city.times.Asr=at-40*minute;
 assert.equal(dueEvent(city,at-60*minute-1000,at-60*minute),undefined);
}
const midnight=Date.parse('2026-12-18T00:00:00+05:00');
const thu='2026-12-17',fri=addDays(thu,1);
assert.equal(dueEvent({date:thu,tomorrowDate:fri,tomorrow:{Fajr:midnight+2*minute}},midnight-3*minute-1000,midnight-3*minute).key,'before-fajr');
assert.equal(dueEvent({date:fri,yesterdayDate:thu,yesterday:{Maghrib:midnight-2*minute}},midnight+3*minute-1000,midnight+3*minute).key,'evening');
for(const row of rows){
 assert.equal(dueEvent(clock,row.at-300001,row.at-300000).key,'before-'+row.key.toLowerCase());
}
for(const v of ['warm','clear'])for(const k of [...keys.map(k=>'before-'+k.toLowerCase()),'friday']){
 assert.ok((await readFile(new URL('../dist/assets/radio-host/'+v+'-'+k+'.mp3',import.meta.url))).length>20000);
}
let revoked=0;
win.URL.revokeObjectURL=()=>revoked++;
function selectFiles(){
 const input=el('input[type="file"]');
 assert.ok(input.multiple);
 assert.ok(el('.rs-stream').hidden);
 const files=nasheeds.map((item,i)=>({name:i+'.mp3',type:'audio/mpeg',src:item.src}));
 Object.defineProperty(input,'files',{value:files,configurable:true});
 win.URL.createObjectURL=f=>f.src;
 input.dispatchEvent(new win.Event('change'));
 assert.equal(el('.rs-stream').hidden,false);
 assert.equal(el('[data-title]').textContent,'0.mp3');
}
win.localStorage.clear();allowed=true;voice='warm';clock.date=fri;clock.reminders=null;
t=times.Fajr-301000;
const session=mount(),stream=el('[data-track="stream"]'),skip=el('[data-skip]');
selectFiles();stream.click();assert.equal(el('[data-auto]').getAttribute('aria-checked'),'true');
const device=last();assert.equal(device.src,nasheeds[0].src);
device.currentTime=41;device.duration=280;
t+=2000;tick();assert.ok(device.src.endsWith('warm-before-fajr.mp3'));
assert.equal(skip.disabled,true);
device.currentTime=0;end();assert.equal(device.src,nasheeds[0].src);
device.onloadedmetadata();assert.equal(device.currentTime,41);
at(times.Fajr);assert.ok(device.src.endsWith('mansour-fajr.mp3'));
end();assert.equal(device.src,nasheeds[0].src);
const old=device.onended;end();assert.equal(device.src,nasheeds[1].src);old();assert.equal(device.src,nasheeds[1].src);
skip.click();assert.equal(device.src,nasheeds[2].src);
assert.equal(nasheeds.length,16);
assert.equal(new Set(nasheeds.map(s=>s.src)).size,16);
assert.equal(revoked,0);
for(let n=3;n<nasheeds.length;n++){end();assert.equal(device.src,nasheeds[n].src);}
end();assert.equal(device.src,nasheeds[0].src);
at(times.Maghrib-60*minute);assert.ok(device.src.endsWith('clear-friday.mp3'));
end();assert.equal(device.src,nasheeds[0].src);
at(times.Maghrib-5*minute);assert.ok(device.src.endsWith('warm-before-maghrib.mp3'));
end();assert.equal(device.src,nasheeds[0].src);
toggle();at(times.Isha);assert.equal(device.src,nasheeds[0].src);
setForegroundAudio('Quran',true);assert.equal(stream.getAttribute('aria-pressed'),'false');setForegroundAudio('Quran',false);
stream.click();assert.equal(el('[data-auto]').getAttribute('aria-checked'),'false');
for(let n=0;n<nasheeds.length;n++)device.onerror();assert.equal(foregroundAudioBusy(),false);
stream.click();device.onerror({name:'NotAllowedError'});assert.equal(stream.getAttribute('aria-pressed'),'false');
stream.click();const late=device.onended;stream.click();late();assert.equal(foregroundAudioBusy(),false);
session.dispose();
win.localStorage.clear();voice='off';t=times.Maghrib-61*minute;
const muted=mount(),beforeFriday=played.length;
toggle();at(times.Maghrib-60*minute);assert.equal(played.length,beforeFriday,'Friday respects presenter off');
voice='warm';
el('[data-track="friday"]').click();assert.ok(last().src.endsWith('clear-friday.mp3'));end();
el('[data-track="before-maghrib"]').click();assert.ok(last().src.endsWith('warm-before-maghrib.mp3'));end();
muted.dispose();
// Simulate a full hour of music in chunks on one player, including stale callbacks.
win.localStorage.clear();voice='warm';t=times.Fajr-10*minute;
const hourly=mount(),music=el('[data-track="stream"]');
selectFiles();music.click();const player=last();
const complete=seconds=>{player.currentTime=player.duration=seconds;player.ontimeupdate();end();};
player.currentTime=180;player.onseeked();player.ontimeupdate();
player.currentTime=0;player.onseeked();
for(let i=0;i<nasheeds.length;i++)complete(3592/nasheeds.length);
assert.equal(player.src,nasheeds[0].src);
player.currentTime=12;player.duration=230;player.ontimeupdate();
assert.equal(player.src,nasheeds[0].src,'do not cut a track');
end();assert.ok(player.src.endsWith('warm-station.mp3'));
assert.equal(el('progress').hidden,true);
const oldStation=player.onended;
at(times.Fajr-5*minute);assert.ok(player.src.endsWith('warm-before-fajr.mp3'));
oldStation();assert.ok(player.src.endsWith('warm-before-fajr.mp3'));
end();assert.equal(player.src,nasheeds[1].src);
at(times.Fajr);assert.ok(player.src.endsWith('mansour-fajr.mp3'));
assert.match(el('[data-artist]').textContent,/Mansour/);
end();assert.equal(el('progress').hidden,false);
voice='clear';complete(3600);assert.ok(player.src.endsWith('clear-station.mp3'));
player.onerror();assert.equal(player.src,nasheeds[2].src,'recover from ID failure');
voice='off';complete(3600);assert.equal(player.src,nasheeds[3].src);
music.click();assert.equal(el('[data-auto]').getAttribute('aria-checked'),'false');
const stoppedCount=played.length;at(times.Isha);assert.equal(played.length,stoppedCount);
hourly.dispose();assert.equal(revoked,32);
console.log('PASS: hourly station ID between tracks, prayer priority, presenter off, Isha, stop and recovery.');
console.log('PASS: 6 cities, DST, local Friday, short Asr, midnight, five advance announcements, queue, focus, resume, stop, bounded errors.');
let offline;
const backup=mountRadioStation(doc.querySelector('main'),{host:{stop(){},voice:()=>voice},readClock:()=>clock,now:()=>t,allowed:()=>true,createAudio:()=>offline={...createAudio(),play(){return Promise.resolve()}}});
el('[data-track="Isha"]').click();assert.equal(offline.src,rows[4].src);
offline.onerror();assert.equal(offline.src,'./assets/audio/adhan-mansour.mp3');
assert.match(el('[data-artist]').textContent,/Mansour/);offline.onerror();assert.equal(foregroundAudioBusy(),false);
el('[data-track="Asr"]').click();offline.onerror({name:'NotAllowedError'});assert.equal(foregroundAudioBusy(),false);
backup.dispose();
win.setInterval=set;win.clearInterval=clear;await win.happyDOM.abort();
console.log('PASS: five adhan assignments, 4 adhkar files, city times, next day, reminders, off, focus, deduplication, navigation, errors and teardown.');

