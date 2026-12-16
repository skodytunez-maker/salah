import{registerPlayback}from './media-playback-focus.js';
import{foregroundAudioBusy,setForegroundAudio,subscribeAudioOwners,foregroundAudioBusyExcept}from './audio-focus.js';
import{teamLeaf}from './team-ui.js';

const voices=['off','warm','clear'];
const key='salah:radio-host-v1';
export function mountRadioHost(root,{allowed,readState,createAudio=()=>new Audio()}){
 const doc=root.ownerDocument,win=doc.defaultView;
 let voice='clear',active=null,closed=false;
 try{const saved=win.localStorage.getItem(key);if(voices.includes(saved))voice=saved;}catch{}
 const panel=doc.createElement('section');
 panel.className='radio-host';
 panel.innerHTML='<div class="radio-host-heading"><strong>'+teamLeaf('hostTitle')+'</strong><button type="button" data-host-play></button></div>'+
  '<div class="radio-host-options">'+voices.map((id,i)=>'<button type="button" data-host-voice="'+id+'">'+teamLeaf(['hostOff','hostWarm','hostClear'][i])+'</button>').join('')+'</div>'+
  '<small role="status" aria-live="polite"></small>';
 if(!root.classList.contains('radio-listener'))root.querySelector('.radio-pages').after(panel);
 const button=panel.querySelector('[data-host-play]'),hint=panel.querySelector('small');
 const heading=button.parentElement,choices=panel.querySelector('.radio-host-options');
 const replayOnly=root.classList.contains('rq-live');
 if(replayOnly)choices.remove();
 // Only the playback button follows the presenter to quiz rehearsal.
 function rehearsal(open){
  if(open)root.querySelector('.radio-pages').after(button);
  else if(button.parentElement!==heading)heading.append(button);
 }
 function update(message){
  for(const item of panel.querySelectorAll('[data-host-voice]'))item.setAttribute('aria-pressed',String(item.dataset.hostVoice===voice));
  button.disabled=voice==='off';
  button.innerHTML='<span aria-hidden="true">'+(active?'■':'▶')+'</span> '+teamLeaf(active?'hostStop':'hostListen');
  hint.innerHTML=message||!replayOnly?teamLeaf(message||'hostHint'):'';
 }
 function stop(message){
  const job=active;active=null;
  if(job){
   const el=job.audio;
   win.clearTimeout(job.timer);
   job.unregister?.();job.unsubscribe?.();
   el.onended=el.onerror=el.onpause=null;
   try{el.pause();el.removeAttribute('src');el.load();}catch{}
   setForegroundAudio(job,false);
  }
  if(!closed)update(message);
 }
 function play(){
  if(active)stop();
  if(closed||voice==='off'||doc.hidden||!allowed())return;
  if(foregroundAudioBusy())return update('hostBusy');
  const {tab,quiz}=readState();
  let clip='intro';
  if(tab==='quiz'&&quiz.round<5){
   if(['question','answers','locked'].includes(quiz.phase))clip='q'+(quiz.round+1);
   if(['review','scored'].includes(quiz.phase))clip='a'+(quiz.round+1);
  }
  let job;
  try{
   const audio=createAudio();
   job=active={audio};
   const end=()=>{if(active===job)stop();};
   const fail=()=>{if(active===job)stop('hostError');};
   job.unregister=registerPlayback(job,end);
   job.unsubscribe=subscribeAudioOwners(()=>{if(foregroundAudioBusyExcept(job))end();});
   audio.onended=audio.onpause=end;audio.onerror=fail;
   job.timer=win.setTimeout(fail,15000);
   audio.src='./assets/radio-host/'+voice+'-'+clip+'.mp3';
   setForegroundAudio(job,true);
   if(active!==job)return;
   update();
   Promise.resolve(audio.play()).catch(fail);
  }catch{if(!job||active===job)stop('hostError');}
 }
 function choose(event){
  const target=event.target.closest('button');
  if(!target||closed||!allowed())return;
  if(target===button){if(active)stop();else play();return;}
  const value=target.dataset.hostVoice;
  if(!voices.includes(value)||value===voice)return;
  voice=value;
  try{win.localStorage.setItem(key,value);}catch{}
  stop();
  if(voice!=='off')play();
 }
 const visibility=()=>{if(doc.hidden)stop();};
 choices.addEventListener('click',choose);button.addEventListener('click',choose);
 doc.addEventListener('visibilitychange',visibility);
 update();
 return {stop,play,rehearsal,voice:()=>voice,dispose(){
  closed=true;stop();choices.removeEventListener('click',choose);button.removeEventListener('click',choose);button.remove();doc.removeEventListener('visibilitychange',visibility);
 }};
}
