import assert from 'node:assert/strict';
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

