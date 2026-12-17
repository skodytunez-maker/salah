// Single audio owner shared by the dock and the radio page. A reading's
// identity changes on each source handoff, even for adjacent verse files.
let current=null,serial=0;
const observers=new Set();
export function subscribeRadioListening(fn){
 observers.add(fn);
 return ()=>observers.delete(fn);
}
export function radioListeningState(){
 if(!current)return null;
 const {audio,track,id}=current;
 const skip=audio.seeking||audio.muted||audio.volume===0;
 return {
  reciter:track.reciter,surah:{number:track.surah},recordingId:id,
  positionSeconds:skip?NaN:audio.currentTime,
  status:skip||audio.paused||audio.ended||current.stopping?'paused':'playing'
 };
}
function notify(event){
 for(const fn of observers)try{fn(event);}catch{} // Statistics must never stop audio.
}
export function radioReading(audio,track){
 if(track?.kind!=='quran'||!track.reciter||!Number.isInteger(track.surah))return;
 const reading={audio,track,id:null,stopping:false};
 function stop(discard=false,handoff=false){
  if(current!==reading)return;
  reading.stopping=true;
  const event=handoff?{handoff:true}:{stopped:true};
  if(!discard)notify(event);
  current=null;
  notify(event);
 }
 return {
  start(){
   if(audio.seeking||audio.paused||audio.ended||audio.muted||audio.volume===0)return;
   if(current!==reading){
    reading.id='radio-'+(++serial);reading.stopping=false;current=reading;
   }
   notify();
  },
  progress(){if(current===reading)notify(audio.ended?{handoff:true}:undefined);},
  stop
 };
}

