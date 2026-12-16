import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {mountRadioStation,nextRadioEvent} from '../dist/js/radio-station.js';
import {fitTrack} from '../dist/js/radio-rotation.js';
import {setForegroundAudio,foregroundAudioBusy} from '../dist/js/audio-focus.js';
import {setInterfaceLanguage} from '../dist/js/i18n.js';
setInterfaceLanguage('ru');

const surah={kind:'quran',duration:92,title:'Surah',artist:'Reader',src:'reading'};
const long={kind:'vocal',duration:155},short={kind:'vocal',duration:18};
assert.equal(fitTrack([long,surah],0,102),1);
assert.equal(fitTrack([long,short],0,21),1);
assert.equal(fitTrack([long,short],0,20),-1);
assert.equal(fitTrack([long],0,29.999),-1);
assert.equal(fitTrack([long],0,30),0);
assert.equal(fitTrack([{...surah,urls:['a','b']}],0,103),-1);
assert.equal(fitTrack([surah,long],1,150),1);
assert.equal(fitTrack([surah,short],1,5),-1);
const time=Date.UTC(2026,11,18,16,30),min=60000;
const clock={times:{Isha:time},date:'2026-12-18',city:'Тюмень',format:t=>new Date(t).toISOString().slice(11,16)};
assert.equal(nextRadioEvent(clock,time-6*min,'warm').key,'before-isha');
assert.equal(nextRadioEvent(clock,time-6*min,'off').key,'Isha');
assert.equal(nextRadioEvent({...clock,times:{Asr:time-120*min,Maghrib:time}},time-61*min,'clear').key,'friday');
assert.equal(nextRadioEvent({...clock,times:{Maghrib:time}},time+min,'warm').key,'evening');
assert.equal(nextRadioEvent({...clock,times:{},tomorrow:{Fajr:time+2*min},tomorrowDate:'2026-12-19'},time-4*min,'clear').key,'before-fajr');

const win=new Window({url:'https://example.test/'}),doc=win.document;
doc.body.innerHTML='<main><div class="radio-pages"></div></main>';
let tick,voice='warm',t=time-5*min-9000;
const el=s=>doc.querySelector(s),played=[];
const set=win.setInterval.bind(win),clear=win.clearInterval.bind(win);
win.setInterval=fn=>{tick=fn;return 101;};win.clearInterval=()=>{};
const realTimeout=win.setTimeout.bind(win),realClear=win.clearTimeout.bind(win);
 let nextTick;
 win.setTimeout=(fn,ms)=>{if(ms>1000)return realTimeout(fn,ms);nextTick=fn;return fn;};
 win.clearTimeout=id=>{if(typeof id!=='function')return realClear(id);if(id===nextTick)nextTick=null;};
 let unavailable=false;
 const audio={currentTime:0,pause(){},removeAttribute(){},load(){this.currentTime=0;},play(){played.push(this.src);if(!unavailable||!this.src.includes('Muhammad_Ramadan'))this.onplaying();return Promise.resolve();}};
const radio=mountRadioStation(el('main'),{initial:[surah],host:{voice:()=>voice,stop(){}},allowed:()=>true,readClock:()=>clock,now:()=>t,createAudio:()=>audio});
const stream=el('[data-track=stream]');
try{
 stream.click();tick();assert.equal(played.length,0);
 assert.equal(el('[role=timer]').textContent,'0:09');
 assert.match(el('[data-artist]').textContent,/16:25/);assert.match(el('[data-title]').textContent,/Иша/);
 assert.equal(el('progress').hidden,true);assert.match(el('[data-upcoming]').textContent,/Surah/);
 t+=4100;nextTick();assert.equal(el('[role=timer]').textContent,'0:05');
 t+=4900;nextTick();assert.equal(nextTick,null);assert.match(audio.src,/before-isha/);tick();assert.equal(played.length,1);assert.equal(el('[role=timer]'),null);
 t+=5000;audio.onended();assert.equal(audio.src,'reading');assert.ok(!el('progress').hidden);
 t=time-7000;audio.onended();tick();
 assert.equal(el('[role=timer]').textContent,'0:07');
 assert.equal(played.length,2,'no new nasheed in the last seven seconds');
 assert.match(el('[data-artist]').textContent,/Иша · 16:30/);
 assert.match(el('[data-upcoming]').textContent,/يا منان/);
 t=time;tick();assert.match(audio.src,/Muhammad_Ramadan/);tick();assert.equal(played.length,3);
 assert.equal(el('[data-upcoming]').hidden,false);assert.match(el('[data-upcoming]').textContent,/يا منان/);
 audio.onended();assert.match(audio.src,/ya-mannan/);stream.click();
 radio.setProgram([surah]);clock.times.Isha=t+10000;tick();stream.click();
 const n=played.length;
 setForegroundAudio('other',true);setForegroundAudio('other',false);
 assert.equal(stream.getAttribute('aria-pressed'),'false');assert.equal(el('[role=timer]'),null);
 assert.equal(played.length,n);
 stream.click();stream.click();t+=10000;tick();assert.equal(played.length,n);
 clock.times.Isha=t+5*min+9000;tick();stream.click();assert.equal(played.length,n);
 voice='off';tick();assert.equal(played.length,n+1);assert.equal(audio.src,'reading');stream.click();
 clock.times.Isha=t+9000;tick();stream.click();el('[data-auto]').click();
 assert.equal(played.length,n+2);assert.equal(audio.src,'reading');stream.click();
 assert.ok(!foregroundAudioBusy());
 // A browser reminder with no prior audio gesture used to cancel the live call.
 radio.dispose();doc.body.innerHTML='<main><div class="radio-pages"></div></main>';
 const at=Date.parse('2026-12-16T17:59:00+05:00');
 function startLive(station,id,playedSeconds){
  // The host greeting has just ended. Advance one 50-second rotation before the call.
  station.setBroadcast({id,elapsed:4.833,vocals:[],tracks:[{...surah,duration:50}]});
  const play=el('[data-track=stream]');
  play.click();audio.duration=50;audio.onloadedmetadata();
  t+=playedSeconds*1000;audio.currentTime=playedSeconds;audio.ontimeupdate();
  t=at-40000;audio.currentTime=50;audio.onended();audio.onloadedmetadata();
  assert.equal(audio.src,'reading');assert.equal(audio.currentTime,0);
  return play;
 }
 function finishCall(seconds){
  // The prayer call is local. Other listeners keep hearing the programme.
  t+=120000;audio.currentTime=120;audio.onended();assert.equal(audio.src,'reading');audio.onloadedmetadata();
  assert.ok(Math.abs(audio.currentTime-seconds)<0.001,`Expected ${seconds}s, got ${audio.currentTime}s`);
 }
 for(const mode of ['radio-first','reminder-first','delayed','native','stopped','late-schedule']){
  win.localStorage.clear();t=at-90000;
  const settings={date:'2026-12-16',city:'Тюмень',times:mode==='late-schedule'?{}:{Isha:at},format:String,
   reminders:{enabled:true,prayers:{Isha:{adhan:true}}},nativeAdhan:mode==='native'};
  const live=mountRadioStation(el('main'),{listener:true,host:{voice:()=>'off',stop(){}},
   allowed:()=>true,readClock:()=>settings,now:()=>t,createAudio:()=>audio});
  const play=startLive(live,'salah-'+mode,17);
  if(mode==='stopped')play.click();
  settings.times={Isha:at};t=at-(mode==='delayed'?22000:1000);
  if(mode!=='stopped')audio.currentTime=(t-at+40000)/1000;
  tick();
  const prior=played.length,event={key:'Isha',at};t=at+300;
  if(mode==='reminder-first')assert.equal(live.handleAdhan(event),true);
  tick();tick();
  if(mode==='native'||mode==='stopped'){
   assert.equal(played.length,prior);assert.equal(live.handleAdhan(event),false);
  }else{
   assert.equal(played.length,prior+1,'One automatic Isha in '+mode);
   assert.match(audio.src,/Muhammad_Ramadan/);
   assert.equal(live.handleAdhan(event),true);
   assert.equal(played.length,prior+1,'A second timer cannot duplicate the call');
   finishCall(10.3);assert.equal(live.handleAdhan(event),true);
   assert.equal(played.length,prior+2);
  }
  live.dispose();
 }
 // A new daily grid can arrive while a city-specific adhan is playing.
 win.localStorage.clear();t=at-90000;
 const call=mountRadioStation(el('main'),{listener:true,host:{voice:()=>'off',stop(){}},
  allowed:()=>true,readClock:()=>({date:'2026-12-16',city:'Тюмень',times:{Isha:at},format:String}),now:()=>t,createAudio:()=>audio});
 const base={id:'continuous-adhan',continuous:true,vocals:[],hours:24};
 call.setBroadcast({...base,startedAt:t-4833,elapsed:4.833,dayUntil:at+10000,tracks:[{...surah,duration:100}]});
 el('[data-track=stream]').click();audio.duration=100;audio.onloadedmetadata();
 t=at-1000;audio.currentTime=89;tick();
 t=at+300;tick();assert.match(audio.src,/Muhammad_Ramadan/);
 const during=played.length;
 t=at+20000;
 call.setBroadcast({...base,startedAt:at+10000,elapsed:10,dayUntil:at+314833,tracks:[{...surah,duration:300}]},false,true);
 assert.match(audio.src,/Muhammad_Ramadan/);assert.equal(played.length,during);
 audio.duration=300;finishCall(125.167);call.dispose();
 console.log('PASS local Isha continues across the programme change, then rejoins the new clock');
 // A host can reopen the on-air studio without losing a manual setting.
 win.localStorage.clear();t=at-90000;
 const stationClock={...clock,times:{Isha:at}};
 const mountStudio=()=>{
  const station=mountRadioStation(el('main'),{host:{voice:()=>'clear',stop(){}},
   allowed:()=>true,readClock:()=>stationClock,now:()=>t,createAudio:()=>audio});
  station.setBroadcast({id:'reopen',elapsed:4.833,vocals:[],tracks:[{...surah,duration:150}]});
  return station;
 };
 const enabled=()=>el('[data-auto]').getAttribute('aria-checked');
 let studio=mountStudio();
 if(enabled()==='false')el('[data-auto]').click();
 else{el('[data-auto]').click();el('[data-auto]').click();}
 assert.equal(enabled(),'true');studio.dispose();
 studio=mountStudio();
 assert.equal(enabled(),'true','Reopening an active studio must remember the enabled adhan');
 const quiet=played.length;
 t=at-1000;tick();t=at;tick();assert.equal(played.length,quiet,'Remembered preference never autoplays audio');
 t=at-90000;
 el('[data-track=stream]').click();el('[data-track=stream]').click();
 assert.equal(enabled(),'true','Stopping the local player cannot clear the switch');
 stationClock.times={};tick();assert.equal(enabled(),'true');
 stationClock.times={Isha:at};tick();studio.syncBroadcast('reopen',5);
 assert.equal(enabled(),'true');
 el('[data-auto]').click();assert.equal(enabled(),'false');studio.dispose();
 studio=mountStudio();el('[data-track=stream]').click();tick();
 assert.equal(enabled(),'false','Explicit off survives remount and live startup');
 t=at-1000;tick();const mutedCount=played.length;t=at;tick();
 assert.equal(played.length,mutedCount,'No disabled adhan');
 el('[data-auto]').click();assert.equal(enabled(),'true');
 t+=1000;stationClock.times={Isha:t+2000};tick();t+=2000;tick();
 assert.match(audio.src,/Muhammad_Ramadan/,'The enabled adhan actually starts');
 studio.dispose();
 // Local Tahajjud follows the city even during a long shared reading.
 const nightFile=await readFile(new URL('../dist/assets/radio-host/clear-tahajjud.mp3',import.meta.url));
 assert.ok(nightFile.length>40000);
 for(const mode of ['overnight','already','off','missing','late','before','evening','error']){
  if(mode!=='already')win.localStorage.clear();
  const early=mode==='evening',zone=early?'-04:00':'+05:00';
  const sunset=Date.parse('2026-12-31T'+(early?'15:00:00':'18:00:00')+zone);
  const dawn=Date.parse('2027-01-01T'+(early?'03:00:00':'06:00:00')+zone);
  const cue=sunset+8*60*min;
  const settings={city:'Test',date:early?'2026-12-31':'2027-01-01',format:String,
   yesterday:mode==='missing'?{}:{Maghrib:sunset},times:early?{Fajr:dawn-86400000,Maghrib:sunset,Isha:sunset+90*min}:{Fajr:dawn},
   tomorrow:early?{Fajr:dawn}:null,reminders:{enabled:false},showTahajjud:false};
  t=cue-20000+(mode==='late'?300000:mode==='before'?-35000:0);
  const live=mountRadioStation(el('main'),{listener:true,host:{voice:()=>mode==='off'?'off':'warm',stop(){}},
   allowed:()=>true,readClock:()=>settings,now:()=>t,createAudio:()=>audio});
  const id='night-'+mode;
  live.setBroadcast({id,elapsed:4.833,vocals:[],tracks:[{...surah,duration:50}]});
  const play=el('[data-track=stream]');play.click();audio.duration=50;audio.onloadedmetadata();
  const initial=played.length;
  t+=18000;audio.currentTime=18;tick();
  t+=2000;audio.currentTime=20;tick();
  if(['overnight','evening','error'].includes(mode)){
   assert.match(audio.src,/clear-tahajjud.mp3$/,mode);
   assert.match(el('[data-title]').textContent,/Тахаджуд/);
   if(mode==='error')audio.onerror();
   else{
    t+=6100;audio.currentTime=6.1;audio.onended();audio.onloadedmetadata();
    assert.ok(Math.abs(audio.currentTime-26.1)<.01,'Rejoin current live audio after the local cue');
    live.syncBroadcast(id,30.933);tick();assert.ok(Math.abs(audio.currentTime-26.1)<.01);
    t+=23900;audio.currentTime=50;audio.onended();
    assert.equal(played.slice(initial).filter(s=>s.includes('tahajjud')).length,1);
    play.click();play.click();audio.onloadedmetadata();
    assert.ok(Math.abs(audio.currentTime)<.01,'Rejoin actual live position on restart');
   }
  }
  assert.equal(audio.src,'reading',mode);
  live.dispose();
 }
 console.log('PASS local Tahajjud before/after midnight, disabled voice, missing data, duplicate, error and live rejoin');
 // Same broadcast instant and MP3, different local calendars. Synthetic city schedules.
 const stamp=Date.parse('2026-12-18T10:00:00Z');
 for(const [key,times,pattern] of [
  ['friday',{Asr:stamp-20*min,Maghrib:stamp+60*min},/clear-friday/],
  ['before',{Isha:stamp+5*min},/warm-before-isha/],
  ['morning',{Fajr:stamp-5*min},/warm-morning/],
  ['evening',{Maghrib:stamp-5*min},/warm-evening/],
  ['adhan',{Isha:stamp},/Muhammad_Ramadan/],
  ['tahajjud',{Fajr:stamp+6*60*min},/clear-tahajjud/]
 ]){
  for(const [zone,shift] of [['Asia/Yekaterinburg',0],['Europe/Moscow',120*min]]){
   win.localStorage.clear();t=stamp-1000;
   const local={date:'2026-12-18',city:zone,zone,format:String,
    yesterday:{Maghrib:stamp-12*60*min+shift},
    times:Object.fromEntries(Object.entries(times).map(([k,v])=>[k,v+shift]))};
   const live=mountRadioStation(el('main'),{listener:true,host:{voice:()=>'warm',stop(){}},
    allowed:()=>true,readClock:()=>local,now:()=>t,createAudio:()=>audio});
   live.setBroadcast({id:'common',elapsed:1204.833,vocals:[],tracks:[{...surah,duration:7600}]});
   el('[data-track=stream]').click();audio.duration=7600;audio.onloadedmetadata();
   assert.equal(audio.src,'reading');const count=played.length;
   t=stamp;audio.currentTime=1201;tick();tick();
   if(shift){assert.equal(audio.src,'reading');assert.equal(played.length,count);}
   else{
    assert.match(audio.src,pattern,key);assert.equal(played.length,count+1);
    t+=6000;audio.currentTime=6;audio.onended();audio.onloadedmetadata();
   }
   assert.equal(audio.src,'reading');
   assert.ok(Math.abs(audio.currentTime-(shift?1201:1207))<.01,key);
   live.dispose();
  }
 }
 console.log('PASS city-specific announcements on a shared long surah and immediate rejoin');
 // The ordinary alarm preference must not silence any of the five live calls.
 for(const key of ['Fajr','Dhuhr','Asr','Maghrib','Isha']){
  win.localStorage.clear();t=at-90000;
  const settings={...clock,times:{[key]:at},reminders:{enabled:true,prayers:{[key]:{adhan:true}}}};
  const live=mountRadioStation(el('main'),{listener:true,host:{voice:()=>'off',stop(){}},
   allowed:()=>true,readClock:()=>settings,now:()=>t,createAudio:()=>audio});
  startLive(live,'salah-'+key,16);
  unavailable=key==='Isha';
  const n=played.length;t=at-1000;audio.currentTime=39;tick();t=at;tick();
  assert.equal(played.length,n+1);assert.notEqual(audio.src,'reading');
  if(key==='Isha'){audio.onerror();assert.equal(audio.src,'./assets/audio/adhan-mansour.mp3');}
  finishCall(10);
  live.dispose();
 }
 console.log('PASS Isha during live radio, both reminder orders, native priority, short timer delay, stop and late schedule');
 console.log('PASS automatic gaps, intact readings, event labels, local timing, order after adhan, voice off, stop and audio focus');
}finally{radio.dispose();win.setTimeout=realTimeout;win.clearTimeout=realClear;win.setInterval=set;win.clearInterval=clear;await win.happyDOM.abort();}

