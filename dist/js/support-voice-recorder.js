import {MAX_SUPPORT_VOICE_BYTES,supportVoiceMime} from './support-media.js';

const formats=['audio/mp4','audio/webm;codecs=opus','audio/webm'];
const MAX_RECORD_MS=120000;

export function createSupportVoiceRecorder({
 nav=globalThis.navigator,mediaDevices=nav?.mediaDevices,Recorder=globalThis.MediaRecorder,
 onState=()=>{},onRecorded=()=>{},isActive=()=>true,now=Date.now,
 setClock=setInterval,clearClock=clearInterval,setDeadline=setTimeout,clearDeadline=clearTimeout,
}={}){
 const available=typeof Recorder==='function'&&typeof mediaDevices?.getUserMedia==='function';
 let restoreSession=null,recording=null,stream=null,parts=[],bytes=0,epoch=0,clock=null,deadline=null,state='idle';
 const stopTracks=source=>source?.getTracks().forEach(track=>track.stop());
 const publish=(next,details)=>{state=next;onState(next,details);};
 function clean(){
  epoch++;if(clock!==null)clearClock(clock);if(deadline!==null)clearDeadline(deadline);
  clock=deadline=null;
  const current=recording;recording=null;parts=[];bytes=0;
  if(current){current.ondataavailable=current.onstop=current.onerror=null;if(current.state!=='inactive')try{current.stop();}catch{}}
  stopTracks(stream);stream=null;
  restoreSession?.();restoreSession=null;
 }
 function cancel(){if(state!=='idle'){clean();publish('idle');}}
 function fail(reason){clean();publish('error',reason);}
 function stop(){
  if(state!=='recording'||!recording)return;
  const current=recording;publish('finishing');
  if(deadline!==null)clearDeadline(deadline);
  deadline=setDeadline(()=>{if(recording===current)fail('failed');},5000);
  if(current.state!=='inactive')try{current.stop();}catch{fail('failed');}
 }
 async function start(){
  if(!available||!isActive()||!['idle','error'].includes(state))return false;
  const ticket=++epoch;publish('requesting');
  // A paused player can retain a playback-only category. Let the OS select
  // its microphone route, restoring the old category only while we own it.
  try{
   const session=nav?.audioSession;
   if(session?.type==='playback'){
    session.type='auto';
    restoreSession=()=>{try{if(session.type==='auto')session.type='playback';}catch{}};
   }
  }catch{}
  const active=()=>ticket===epoch&&isActive();
  let acquired;
  try{
   const open=()=>mediaDevices.getUserMedia({audio:true,video:false});
   try{acquired=await open();}
   catch(error){
    if(!['AbortError','NotReadableError'].includes(error?.name)||!active())throw error;
    await new Promise(resolve=>setTimeout(resolve,250));
    if(!active()){if(ticket===epoch)cancel();return false;}
    acquired=await open();
   }
  }catch(error){
   if(ticket===epoch)fail(['NotAllowedError','SecurityError'].includes(error?.name)?'denied':'start');
   return false;
  }
  if(!active()){stopTracks(acquired);if(ticket===epoch)cancel();return false;}
  stream=acquired;
  let format;
  try{format=formats.find(type=>Recorder.isTypeSupported?.(type));}catch{}
  const started=now();
  function useDefaults(){
   if(recording)recording.ondataavailable=recording.onstop=recording.onerror=null;
   recording=null;parts=[];bytes=0;begin(false);
  }
  function begin(custom){
   const current=custom?new Recorder(stream,{mimeType:format,audioBitsPerSecond:64000}):new Recorder(stream);
   recording=current;
   const live=()=>ticket===epoch&&recording===current;
   current.ondataavailable=({data})=>{
    if(!live()||!data?.size)return;
    bytes+=data.size;if(bytes>MAX_SUPPORT_VOICE_BYTES){fail('failed');return;}
    parts.push(data);
   };
   for(const track of stream.getTracks())track.onended=()=>{if(live()&&state!=='finishing')fail('failed');};
   current.onerror=event=>{
    if(!live())return;
    const reason=event?.error?.name;
    // Some encoders reject their options only after start() has returned.
    // Never retry a stopped recording or discard any captured data.
    if(custom&&state==='recording'&&current.state==='inactive'&&!bytes&&now()-started<1000&&
       ['NotSupportedError','EncodingError','UnknownError'].includes(reason)&&active()&&
       stream.getTracks().every(track=>track.readyState!=='ended')){
     try{useDefaults();return;}catch{}
    }
    fail(['NotAllowedError','SecurityError'].includes(reason)?'denied':'failed');
   };
   current.onstop=()=>{
    if(!live())return;
    const mime=supportVoiceMime(current.mimeType)||supportVoiceMime(parts[0])||(!current.mimeType&&custom?format.split(';')[0]:null);
    const file=mime&&bytes>=16?new Blob(parts,{type:mime}):null;
    const allowed=isActive();clean();
    if(!allowed){publish('idle');return;}
    if(!file){publish('error','failed');return;}
    publish('idle');onRecorded(file);
   };
   if(custom)current.start(1000);else current.start();
  }
  try{
   if(format){
    try{begin(true);}
    catch(error){
     if(!active()||recording&&recording.state!=='inactive'||['SecurityError','NotAllowedError'].includes(error?.name))throw error;
     // Keep the permission grant and the same stream. A device may accept
     // the container but reject the bitrate or timeslice at start().
     useDefaults();
    }
   }else begin(false);
   if(ticket!==epoch||!recording)return false;
   publish('recording',{seconds:0});
   if(ticket!==epoch||!recording)return false;
   clock=setClock(()=>{if(ticket===epoch&&state==='recording')publish('recording',{seconds:Math.floor((now()-started)/1000)});},1000);
   deadline=setDeadline(stop,MAX_RECORD_MS);
   return true;
  }catch(error){if(ticket===epoch)fail(['SecurityError','NotAllowedError'].includes(error?.name)?'denied':'start');return false;}
 }
 return {available,start,stop,cancel,get state(){return state;}};
}

// Short taps still allow recording, preview and manual send, including keyboard activation.
// Only a deliberate, continuous hold may send on release.
export function bindVoiceHold(button,{start,stop,cancel,state,now=()=>Date.now()}){
 let touch=null,ignoreUntil=0;
 function reset(){
  const id=touch?.id;touch=null;
  delete button.dataset.voiceGesture;
  if(id!==undefined&&button.hasPointerCapture?.(id))button.releasePointerCapture(id);
 }
 const owns=e=>touch&&touch.id===e.pointerId;
 const abort=e=>{if(owns(e)){reset();ignoreUntil=now()+700;cancel();}};
 button.onpointerdown=e=>{
  if(!touch)ignoreUntil=0;
  if(!button.setPointerCapture||e.button!==0||e.isPrimary===false||touch||!['idle','error'].includes(state()))return;
  // Secure the gesture before opening the permission sheet. If capture is
  // unavailable, leave the normal click intact for manual start/stop.
  try{button.setPointerCapture(e.pointerId);}catch{return;}
  touch={id:e.pointerId,x:e.clientX,y:e.clientY,at:now(),ready:null};
  if(!start()){reset();return;}
  e.preventDefault();
  if(!touch)return;
  button.dataset.voiceGesture='hold';
 };
 button.onpointermove=e=>{
  if(!owns(e)||touch.locked)return;
  const left=touch.x-e.clientX,up=touch.y-e.clientY;
  if(left>=64&&left>up){abort(e);return;}
  if(up>=55){touch.locked=true;button.dataset.voiceGesture='lock';}
 };
 button.onpointerup=e=>{
  if(!owns(e))return;
  button.onpointermove(e);
  if(!owns(e))return;
  const {at,ready,locked}=touch;
  reset();ignoreUntil=now()+700;
  if(!locked&&now()-at>=400){
   if(state()==='recording'&&ready!==null&&now()-ready>=350)stop();
   else cancel();
  }else if(state()==='recording'||state()==='requesting')button.dataset.voiceGesture='lock';
 };
 button.onpointercancel=button.onlostpointercapture=abort;
 button.oncontextmenu=e=>e.preventDefault();
 button.onclick=e=>{
  if(touch||e.detail>0&&now()<=ignoreUntil){e.preventDefault();e.stopPropagation();}
 };
 return {changed(next){
  if(next==='recording'&&touch)touch.ready??=now();
  if(next==='idle'||next==='error'||next==='finishing'){
   if(touch)ignoreUntil=now()+700;
   reset();
  }
 }};
}

// Decode only an explicitly opened recording. Use the same blob for the player
// and its waveform, never a separate download for the visualisation.
export function enhanceVoice(audio,file){
 const doc=audio.ownerDocument,win=doc.defaultView;
 const box=doc.createElement('div'),speed=doc.createElement('button');
 box.className='support-voice-strip';box.dir='ltr';
 speed.type='button';speed.className='support-voice-speed';speed.textContent='1×';
 speed.onclick=()=>{
  const rate=audio.playbackRate===1?1.5:audio.playbackRate===1.5?2:1;
  audio.playbackRate=rate;speed.textContent=rate+'×';
 };
 box.append(speed);audio.after(box);
 const Offline=win.OfflineAudioContext||win.webkitOfflineAudioContext;
 if(!Offline||!file?.arrayBuffer||file.size>MAX_SUPPORT_VOICE_BYTES)return;
 async function draw(){
  const data=await file.arrayBuffer();
  if(!audio.isConnected||!box.isConnected)return;
  const decoded=await new Offline(1,1,12000).decodeAudioData(data);
  if(!audio.isConnected||!box.isConnected||!decoded.length)return;
  const signal=decoded.getChannelData(0),peaks=[];
  for(let i=0;i<42;i++){
   let peak=0;
   for(let j=Math.floor(i*signal.length/42);j<(i+1)*signal.length/42;j+=3)peak=Math.max(peak,Math.abs(signal[j]));
   peaks.push(peak);
  }
  const max=Math.max(.001,...peaks);
  const wave=doc.createElement('div');wave.className='support-voice-wave';wave.setAttribute('aria-hidden','true');
  for(const peak of peaks){
   const bar=doc.createElement('i');bar.style.height=(3+Math.round(23*Math.sqrt(peak/max)))+'px';wave.append(bar);
  }
  const duration=decoded.duration;
  const bars=[...wave.children];
  const paint=()=>bars.forEach((bar,i)=>bar.classList.toggle('played',i<bars.length*audio.currentTime/duration));
  audio.addEventListener('timeupdate',paint);
  paint();box.prepend(wave);
 }
 void draw().catch(()=>{}); // Native controls and speed work without a decoder.
}
