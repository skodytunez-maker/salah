import assert from 'node:assert/strict';
import {createSupportVoiceRecorder,bindVoiceHold} from '../dist/js/support-voice-recorder.js';

const records=[],states=[],engines=[];
class Recorder {
 static isTypeSupported(mime){return mime==='audio/mp4';}
 constructor(stream,options){this.state='inactive';this.mimeType=options.mimeType;engines.push(this);}
 start(block){assert.equal(block,1000);this.state='recording';}
 stop(){this.state='inactive';this.ondataavailable?.({data:new Blob(['0123456789abcdef'],{type:this.mimeType})});this.onstop?.();}
}
const source=()=>{
 let stopped=0;
 return {getTracks:()=>[{stop(){stopped++}}],get stopped(){return stopped;}};
};
let current=source(),active=true,permission,now=0;
const deadlines=new Map(),clocks=new Map();let count=0;
const timer=(map,fn,ms)=>{map.set(++count,{fn,ms});return count;};
const capture=createSupportVoiceRecorder({
 Recorder,mediaDevices:{getUserMedia:async options=>{assert.deepEqual(options,{audio:true,video:false});if(permission)return permission;return current;}},
 onState:(state,details)=>states.push([state,details]),onRecorded:file=>records.push(file),isActive:()=>active,now:()=>now,
 setClock:(fn,ms)=>timer(clocks,fn,ms),clearClock:id=>clocks.delete(id),setDeadline:(fn,ms)=>timer(deadlines,fn,ms),clearDeadline:id=>deadlines.delete(id),
});
assert(capture.available);
assert(await capture.start());assert.equal(capture.state,'recording');
now=1740;[...clocks.values()][0].fn();assert.deepEqual(states.at(-1),['recording',{seconds:1}]);
capture.stop();assert.equal(current.stopped,1);assert.equal(records.length,1);
assert.equal(records[0].type,'audio/mp4');assert.equal(records[0].size,16);
assert.equal(capture.state,'idle');assert.equal(clocks.size,0);assert.equal(deadlines.size,0);

current=source();assert(await capture.start());const late=engines.at(-1).onstop;capture.cancel();late();
assert.equal(current.stopped,1);assert.equal(records.length,1,'Cancel cannot leave even a late draft');
let grant;permission=new Promise(resolve=>{grant=resolve;});const deniedAfterLeaving=capture.start();
capture.cancel();current=source();grant(current);assert.equal(await deniedAfterLeaving,false);
assert.equal(current.stopped,1,'A permission granted after leaving cannot activate the microphone');
permission=null;
active=false;assert.equal(await capture.start(),false);active=true;
current=source();assert(await capture.start());
const max=[...deadlines.values()][0];assert.equal(max.ms,120000);max.fn();assert.equal(records.length,2);
assert.equal(current.stopped,1,'Limit ends recording and leaves a local draft');
current=source();assert(await capture.start());engines.at(-1).onerror();assert.deepEqual(states.at(-1),['error','failed']);
assert.equal(current.stopped,1);
const denied=createSupportVoiceRecorder({Recorder,mediaDevices:{getUserMedia:async()=>{throw new DOMException('Denied','NotAllowedError');}},onState:(state,details)=>states.push([state,details])});
assert.equal(await denied.start(),false);assert.deepEqual(states.at(-1),['error','denied']);

// A retained playback session and rejected encoding options must not prevent a short tap.
{
 const nav={audioSession:{type:'playback'}},mic=source(),saved=[];
 let calls=0,deviceStarts=0;
 class NativeRecorder extends Recorder{
  constructor(stream,options){
   if(options)throw new DOMException('Unsupported settings','NotSupportedError');
   super(stream,{mimeType:'audio/mp4; codecs=mp4a.40.2'});
  }
  start(...args){assert.equal(args.length,0);deviceStarts++;this.state='recording';}
 }
 const fallback=createSupportVoiceRecorder({nav,Recorder:NativeRecorder,mediaDevices:{async getUserMedia(){
  calls++;if(nav.audioSession.type==='playback')throw new DOMException('Playback only','NotReadableError');return mic;
 }},onRecorded:blob=>saved.push(blob)});
 assert(await fallback.start(),'Recording should start with device defaults');
 fallback.stop();assert.equal(deviceStarts,1);assert.equal(calls,1);
 assert.equal(saved[0].type,'audio/mp4');assert.equal(nav.audioSession.type,'playback');assert.equal(mic.stopped,1);
}
{
 const nav={audioSession:{type:'playback'}},mic=source();
 let attempts=0;
 const unavailable=createSupportVoiceRecorder({nav,Recorder,mediaDevices:{async getUserMedia(){
  if(!attempts++)throw new DOMException('Busy','NotReadableError');return mic;
 }}});
 assert(await unavailable.start());assert.equal(attempts,2);unavailable.cancel();
 assert.equal(nav.audioSession.type,'playback');assert.equal(mic.stopped,1);
}
{
 const mic=source();let attempts=0,saved=null;
 class Strict extends Recorder{
  constructor(stream,options){super(stream,options||{mimeType:'audio/mp4'});}
  start(...args){attempts++;if(args.length)throw new DOMException('No chunks','NotSupportedError');this.state='recording';}
 }
 const fallback=createSupportVoiceRecorder({Recorder:Strict,mediaDevices:{getUserMedia:async()=>mic},onRecorded:file=>saved=file});
 assert(await fallback.start());fallback.stop();assert.equal(attempts,2);assert.equal(saved.type,'audio/mp4');
 assert.equal(mic.stopped,1);
}

{
 const mic=source();let attempts=0,saved=null;
 class Deferred extends Recorder{
  constructor(stream,options){super(stream,options||{mimeType:'audio/mp4'});}
  start(){attempts++;this.state='recording';}
 }
 const fallback=createSupportVoiceRecorder({Recorder:Deferred,mediaDevices:{getUserMedia:async()=>mic},onRecorded:file=>saved=file});
 assert(await fallback.start());
 const first=engines.at(-1),lateStop=first.onstop;
 first.state='inactive';first.onerror({error:{name:'NotSupportedError'}});lateStop();
 assert.equal(attempts,2);assert.equal(fallback.state,'recording');
 fallback.stop();assert.equal(saved.type,'audio/mp4');assert.equal(mic.stopped,1);
}
console.log('PASS Support microphone: permission, timer, maximum duration, local audio, cancellation, late grants, error cleanup.');

{
 const mic={dataset:{},setPointerCapture(){}};
 let tick=1000,status='idle',sent=0,cancelled=0;
 const set=s=>{status=s;hold.changed(s);};
 const hold=bindVoiceHold(mic,{now:()=>tick,state:()=>status,start(){set('requesting');return true;},stop(){sent++;set('finishing');},cancel(){cancelled++;set('idle');}});
 const down={button:0,pointerId:7,clientX:200,clientY:100,preventDefault(){}};
 function begin(){set('idle');mic.onpointerdown(down);set('recording');tick+=800;}
 begin();mic.onpointerup(down);mic.onpointerup(down);assert.equal(sent,1);
 begin();mic.onpointermove({...down,clientX:105});mic.onpointerup(down);assert.equal(cancelled,1);
 begin();mic.onpointermove({...down,clientY:33});mic.onpointerup(down);assert.equal(mic.dataset.voiceGesture,'lock');
 begin();mic.onpointercancel(down);mic.onpointerup(down);
 begin();mic.onlostpointercapture(down);mic.onpointerup(down);
 set('idle');mic.onpointerdown(down);tick+=1200;mic.onpointerup(down);
 assert.equal(cancelled,4);assert.equal(sent,1);
 mic.onpointerdown(down);tick+=50;mic.onpointerup(down);assert.equal(mic.dataset.voiceGesture,'lock');
 set('idle');mic.onpointerdown(down);tick+=500;set('recording');tick+=40;mic.onpointerup(down);
 assert.equal(sent,1);assert.equal(cancelled,5);
}

// No pointer capture: use the same explicit click as a keyboard or a
// device without capture. Never arm automatic send on a failed hold.
{
 let status='idle',cancelled=0,sent=0,starts=0;
 const mic={dataset:{},setPointerCapture(){throw new DOMException('Unavailable','NotFoundError');}};
 const start=()=>{starts++;status='requesting';return true;};
 bindVoiceHold(mic,{state:()=>status,start,stop(){sent++;},cancel(){cancelled++;status='idle';}});
 const down={button:0,pointerId:8,clientX:10,clientY:20,preventDefault(){assert.fail('native click must be preserved');}};
 mic.onpointerdown(down);mic.onpointerup(down);
 assert.equal(starts,0);
 let suppressed=false;
 mic.onclick({detail:1,preventDefault(){},stopPropagation(){suppressed=true;}});
 if(!suppressed)start(); // delegated click on the reply form
 assert.equal(starts,1);assert.equal(cancelled,0);assert.equal(sent,0);
 assert.equal(mic.dataset.voiceGesture,undefined);
}
