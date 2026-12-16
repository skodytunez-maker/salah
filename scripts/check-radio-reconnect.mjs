import assert from 'node:assert/strict';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {mountRadioStation} from '../dist/js/radio-station.js';
import {foregroundAudioBusy,setForegroundAudio} from '../dist/js/audio-focus.js';
import {claimPlayback} from '../dist/js/media-playback-focus.js';

const win=new Window({url:'https://example.test/'}),doc=win.document;
doc.body.innerHTML='<main><div class="radio-pages"></div></main>';
let tick,online=true,allowed=true,begin=true;
Object.defineProperty(win.navigator,'onLine',{get:()=>online});
const set=win.setInterval.bind(win),clear=win.clearInterval.bind(win);
win.setInterval=fn=>{tick=fn;return 101;};win.clearInterval=()=>{};
const session={type:'auto'};
Object.defineProperty(win.navigator,'standalone',{value:true});
Object.defineProperty(win.navigator,'audioSession',{value:session});
const hide=value=>{
 Object.defineProperty(doc,'hidden',{value,configurable:true});
 doc.dispatchEvent(new win.Event('visibilitychange'));tick();
};
const at=Date.UTC(2026,11,16,15,0);
let t=at-600000;
const clock={times:{Isha:at},date:'2026-12-16',city:'Тюмень',format:String};
const track=n=>({title:'Surah '+n,kind:'quran',duration:55,src:'https://example.test/'+n,artist:'reader'});
const initial=[track(1),track(2),track(3),track(4)];
initial[0].urls=[initial[0].src,'https://example.test/verse-2'];
const plays=[],el=s=>doc.querySelector(s);
const audio={duration:30,currentTime:0,pause(){},removeAttribute(){},load(){this.currentTime=0;},
 play(){plays.push(this.src);if(begin)this.onplaying();return Promise.resolve();}};
const radio=mountRadioStation(el('main'),{initial,listener:true,host:{voice:()=>'warm',stop(){}},
 allowed:()=>allowed,readClock:()=>clock,now:()=>t,createAudio:()=>audio});
const stream=el('[data-track=stream]'),status=el('.rs-status');
const recover=()=>{online=true;win.dispatchEvent(new win.Event('online'));};
const drop=()=>{online=false;audio.onerror();assert.equal(foregroundAudioBusy(),false);assert.ok(status.textContent);};
const started=()=>stream.getAttribute('aria-pressed')==='true';
try{
 hide(true);stream.click();assert.equal(plays.length,0,'Do not start a programme in the background');
 hide(false);stream.click();
 assert.equal(session.type,'playback');
 audio.currentTime=11;hide(true);tick();tick();
 assert.equal(session.type,'playback');assert.equal(audio.currentTime,11);assert.equal(plays.length,1);
 audio.onended();
 assert.equal(session.type,'playback');assert.equal(plays.length,2);
 hide(false);assert.equal(plays.length,2);
 const verse=initial[0].urls[1];
 assert.equal(audio.src,verse);
 audio.currentTime=12.5;audio.ontimeupdate();
 const stale=audio.onended;
 audio.currentTime=0;drop();stale();tick();
 assert.equal(plays.length,2);
 assert.ok(started());recover();recover();
 assert.equal(plays.length,3);assert.equal(audio.src,verse);assert.equal(status.textContent,'');
 audio.onloadedmetadata();assert.equal(audio.currentTime,12.5);
 // Retry a transient online failure once. A failed reload before metadata must not lose position.
 audio.currentTime=14;audio.onerror();assert.equal(audio.src,verse);assert.equal(plays.length,4);
 audio.onerror();assert.equal(plays.length,4);assert.ok(!started());
 stream.click();audio.onloadedmetadata();assert.equal(audio.currentTime,14);
 drop();t=at-1000;tick();t=at;tick();assert.ok(audio.src.endsWith('adhan-mansour.mp3'));
 recover();assert.ok(audio.src.endsWith('adhan-mansour.mp3'));
 audio.onended();assert.equal(audio.src,verse);audio.onloadedmetadata();assert.equal(audio.currentTime,14);
 audio.onended();assert.equal(audio.src,initial[1].src);stream.click();
 for(const cancel of [
  ()=>stream.click(),
  ()=>{radio.tab('program');radio.tab('air');},
  ()=>{allowed=false;tick();allowed=true;},
  ()=>{setForegroundAudio('other',true);setForegroundAudio('other',false);},
  ()=>claimPlayback({}),
  ()=>radio.setProgram(initial)
 ]){
  stream.click();drop();const count=plays.length;cancel();recover();tick();
  assert.equal(plays.length,count);assert.ok(!started());assert.equal(foregroundAudioBusy(),false);
 }
 const count=plays.length;begin=false;stream.click();
 for(let i=0;i<3;i++)audio.onerror();
 assert.equal(plays.length,count+3);assert.ok(!started());
 radio.setProgram(initial);stream.click();audio.onerror({name:'NotAllowedError'});assert.ok(!started());
 stream.click();drop();const before=plays.length;radio.dispose();recover();assert.equal(plays.length,before);
 assert.equal(session.type,'auto');
 console.log('PASS radio offline, exact verse and offset, bounded retry, local adhan, stale events, focus, stop, tabs, permission and disposal');
}finally{
 win.setInterval=set;win.clearInterval=clear;await win.happyDOM.abort();
}
