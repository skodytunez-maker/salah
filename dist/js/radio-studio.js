import {OWNER_PROJECT_URL,OWNER_PUBLIC_KEY,checkAccountSession} from './owner-auth.js';
import {teamPreviewAccessToken} from './team-preview-access.js';
import {allowMicrophoneInput} from './playback-audio-session.js';
import {registerPlayback} from './media-playback-focus.js';
import {foregroundAudioBusy,setForegroundAudio} from './audio-focus.js';
import {teamText,teamMessage} from './team-ui.js';

async function send(payload,signal){
 const headers={apikey:OWNER_PUBLIC_KEY,'Content-Type':'application/json'};
 if(['post','call','confirm'].includes(payload.action)){
  const session=await checkAccountSession();
  if(session.state!=='valid'||!session.session?.access_token)return {reason:'account'};
  headers.Authorization='Bearer '+session.session.access_token;
 }else if(!['view','listen','leave','pulse'].includes(payload.action))headers.Authorization='Bearer '+await teamPreviewAccessToken();
 const response=await fetch(OWNER_PROJECT_URL+'/functions/v1/radio-studio',{method:'POST',headers,body:JSON.stringify(payload),
  credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal,keepalive:payload.action==='leave'||payload.action==='pulse'&&!payload.audible});
 if(response.status===401||response.status===403)return {reason:'account'};
 if(!response.ok)throw Error('studio');
 return response.json();
}

// WebRTC is loaded only while a microphone is active. Only the two approved
// identity slots may be heard, even if a revoked publisher reconnects.
async function connect(info,track,container,blocked,disconnected){
 const {Room,RoomEvent,Track}=await import('./vendor/livekit.js');
 const room=new Room(),elements=new Set();
 let caller=info.caller,closed=false,muted=false;
 const wanted=p=>p.identity==='host'||!!caller&&p.identity===caller;
 function subscribe(publication,participant){
  if(publication.source===Track.Source.Microphone)publication.setSubscribed(wanted(participant));
 }
 function detach(t){for(const node of t.detach()){node.remove();elements.delete(node);}}
 room.on(RoomEvent.TrackPublished,subscribe);
 room.on(RoomEvent.TrackSubscribed,(t,p,user)=>{
  if(closed||!wanted(user)||t.kind!==Track.Kind.Audio){p.setSubscribed(false);return;}
  const node=t.attach();node.muted=muted;node.hidden=true;node.autoplay=true;elements.add(node);container.append(node);
  node.play().catch(blocked);
 });
 room.on(RoomEvent.TrackUnsubscribed,detach);
 room.on(RoomEvent.Disconnected,()=>{if(!closed)disconnected();});
 const update=who=>{
  caller=who;
  for(const user of room.remoteParticipants.values())for(const p of user.audioTrackPublications.values()){
   if(!wanted(user)&&p.track)detach(p.track);
   subscribe(p,user);
  }
 };
 const close=()=>{closed=true;for(const e of elements){e.pause();e.srcObject=null;e.remove();}elements.clear();void room.disconnect();};
 try{
  await room.connect(info.url,info.token,{autoSubscribe:false});
  update(caller);
  if(track)await room.localParticipant.publishTrack(track,{source:Track.Source.Microphone});
  return {close,update,mute(value){muted=value;for(const e of elements)e.muted=value;},play:()=>room.startAudio(),audible:()=>[...elements].some(e=>!e.paused&&!e.muted&&e.volume>0&&e.readyState>=2)};
 }catch(error){close();throw error;}
}

import {requestPicker} from './radio-features.js';
export function mountStudio(panel,{catalog,station,staff,id,allowed,listeners,request=send,transport=connect}){
 const doc=panel.ownerDocument,win=doc.defaultView,secret=win.crypto.randomUUID();
 const root=doc.createElement('section');root.className='rb-studio';
 const tr=k=>teamText(teamMessage('studio'+k));
 const el=(name,text='',cls='')=>{const e=doc.createElement(name);e.textContent=text;e.className=cls;return e;};
 const voice=el('div','','rb-voice'),queue=el('div','','rb-queue'),feed=el('div','','rb-feed'),toolbar=el('div','','rb-tools');
 const chat=el('details'),summary=el('summary',tr('Chat')),form=el('form'),input=el('input'),note=el('small'),media=el('div');
 chat.className='rb-chat';chat.open=true;
 const count=el('span','0','rb-chat-count'),heading=el('span',tr('Chat'));
 const symbol=(path)=>{
  const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const shape=doc.createElementNS(svg.namespaceURI,'path');shape.setAttribute('d',path);svg.append(shape);return svg;
 };
 summary.replaceChildren(symbol('M21 11.5a9 8.5 0 0 1-12.5 7.83L3 21l1.5-5A9 8.5 0 1 1 21 11.5ZM8 10h8m-8 4h5'),heading,count);
 const audience=el('div','','rb-audience'),audienceLabel=el('span'),total=el('bdi');
 let lastCount=null,countAt=0,studioCountAt=0;
 function setAudience(value){
  if(Number.isSafeInteger(value)&&value>=0){
   lastCount=value;countAt=Date.now();
  }
  audienceLabel.textContent=tr('Audience');
  total.textContent=lastCount!==null&&Date.now()-countAt<30000?String(lastCount):'…';
 }
 setAudience(listeners);
 audience.append(symbol('M3 16v-4a9 9 0 0 1 18 0v4M3 14h4v7H5a2 2 0 0 1-2-2ZM21 14h-4v7h2a2 2 0 0 0 2-2Z'),audienceLabel,total);
 const header=panel.querySelector('.rb-head');
 const restricted=el('details'),list=el('div');
 restricted.append(el('summary',tr('Restrictions')),list);
 input.dir='auto';input.enterKeyHint='send';input.type='text';input.maxLength=300;input.placeholder=tr('Write');input.setAttribute('aria-label',tr('Write'));input.autocomplete='off';
 note.setAttribute('role','status');feed.setAttribute('role','log');
 const submit=el('button','','rb-chat-send');submit.type='submit';submit.setAttribute('aria-label',tr('Send'));
 submit.append(symbol('M12 19V5m-6 6 6-6 6 6'));
 form.append(input,submit);
 const phrases=el('div','','rb-phrases');
 phrases.setAttribute('role','group');
 const withPhrase=phrase=>input.value+(input.value&&!/\s$/.test(input.value)?' ':'')+phrase;
 const shortcuts=['Greeting','Reply','Mashallah','Ameen','Praise','Thanks'].map(key=>{
  const choice=button(key,()=>{
   if(!valid()||!current?.chat||busy)return;
   const draft=withPhrase(tr(key));
   if(draft.length>input.maxLength)return;
   input.value=draft;
   input.focus();
   input.setSelectionRange(draft.length,draft.length);
   syncPhrases();
  });
  choice.dir='auto';phrases.append(choice);
  return {key,choice};
 });
 function syncPhrases(){
  for(const {choice} of shortcuts)choice.disabled=busy||!current?.chat||withPhrase(choice.textContent).length>input.maxLength;
 }
 input.oninput=syncPhrases;
 phrases.hidden=form.hidden=true;
 chat.append(summary,toolbar,feed);
 const requestBox=!staff&&catalog&&requestPicker(chat,input,catalog);
 chat.append(phrases,form);
 if(staff)chat.append(restricted);
 const unavailable=el('small','','rb-unavailable');
 unavailable.hidden=true;
 root.append(voice,queue,chat,note);
 // Keep inbound media connected while the radio page moves in and out of the DOM.
 media.hidden=true;doc.body.append(media);
 if(staff)voice.after(unavailable);
 const voiceNote=el('small','','rb-voice-note');
 voiceNote.setAttribute('role','status');voice.after(voiceNote);
 const controls=staff&&panel.querySelector('.rb-action,.rb-plan');
 if(controls)controls.before(root);else panel.append(root);
 const timing=staff&&panel.querySelector('.rb-timing');
 if(timing)timing.prepend(audience);else if(header)header.after(audience);else root.prepend(audience);
 let lastIdent=0,identPhase='idle',localIdent=0,finishedIdent=0;
 let parked=false,current=null,dead=false,busy=false,poll=null,session=null,mic=null,resume=false,silent=false;
 let lastOk=Date.now(),generation=0,unregister=null,attached=false,locked=false,signature='',chatSignature='',asked=false;
 const owner={};
 const valid=()=>!dead&&!parked&&allowed()&&root.isConnected&&!doc.hidden&&!root.closest('.radio-station')?.hidden;
 const api=(action,params={},signal=AbortSignal.timeout(11000))=>request({id,secret,action,...params},signal);
 let reported=false,lastPulse=0,receiving=false,muted=false;
 const canReceive=()=>receiving&&!dead&&!mic&&allowed();
 const receiver={
  paused:()=>muted||locked,
  toggle(){
   muted=!muted;
   if(locked){muted=false;locked=false;void session?.play().catch(()=>{locked=true;draw();});}
   session?.mute?.(muted);draw();
  }
 };
 let testTrack=null,testPending=false,testId=0,testTimer,clearLevel=null,pendingTrack=null,joining=null;
 const level=el('meter','','rb-mic-level');
 level.min=0;level.max=1;level.hidden=true;
 async function capture(audio,active){
  const open=()=>win.navigator.mediaDevices.getUserMedia({video:false,audio});
  try{return await open();}
  catch(error){
   if(!['AbortError','NotReadableError'].includes(error?.name)||!active())throw error;
   await new Promise(resolve=>win.setTimeout(resolve,250));
   if(!active())throw error;
   return open();
  }
 }
 function meter(stream,track,prepared=null,observe=null){
  clearLevel?.();
  const Context=win.AudioContext||win.webkitAudioContext;
  if(!Context)return;
  let context,timer;
  clearLevel=()=>{
   win.clearTimeout(timer);level.hidden=true;level.value=0;
   void context?.close().catch(()=>{});clearLevel=null;
  };
  try{
   context=prepared||new Context();
   const analyser=context.createAnalyser();
   analyser.fftSize=512;
   const samples=new Uint8Array(analyser.fftSize);
   // No destination or recorder. Only a local, short-lived input level.
   context.createMediaStreamSource(stream).connect(analyser);
   if(!prepared)void context.resume().catch(()=>{});
   level.setAttribute('aria-label',tr('Level'));level.hidden=false;
   const sample=()=>{
    analyser.getByteTimeDomainData(samples);
    let sum=0;
    for(const n of samples)sum+=(n-128)**2;
    level.value=track.enabled?Math.min(1,Math.sqrt(sum/samples.length)/24):0;
    observe?.(level.value);
    timer=win.setTimeout(sample,100);
   };
   sample();return true;
  }catch{clearLevel();return false;}
 }
 const testStatus=el('small');
 testStatus.dataset.micStatus='';testStatus.setAttribute('role','status');
 let restorePublisher=null,restoreInput=null,testContext=null,testResult='',heard=false;
 function showTest(key){
  testResult=key;
  testStatus.textContent=key?tr(key):'';testStatus.hidden=!key;
  testStatus.dataset.heard=String(key==='TestHeard');
 }
 function endTest(result=''){
  testId++;testPending=false;win.clearTimeout(testTimer);
  if(testTrack){testTrack.onended=null;testTrack.stop();testTrack=null;clearLevel?.();}
  if(testContext){void testContext.close().catch(()=>{});testContext=null;}
  restoreInput?.();restoreInput=null;
  showTest(result);
 }
 async function checkInput(){
  if(!staff||current?.room||!valid())return;
  if(testTrack||testPending){endTest(heard?'TestHeard':'');draw();return;}
  if(busy)return;
  const ticket=++testId;
  const active=()=>ticket===testId&&valid()&&!current?.room;
  const finish=result=>{if(ticket===testId){endTest(result);draw();}};
  voiceNote.textContent='';
  heard=false;testPending=true;showTest('TestStart');draw();
  testTimer=win.setTimeout(()=>finish('TestFailed'),30000);
  try{
   // Safari may still be in playback mode. Start the level meter within
   // the tap, before any permission prompt consumes user activation.
   restoreInput=allowMicrophoneInput(win.navigator);
   const Context=win.AudioContext||win.webkitAudioContext;
   testContext=new Context();
   const started=testContext.resume();
   void started.catch(()=>finish('TestFailed'));
   const stream=await capture(true,active);
   const track=stream.getAudioTracks()[0];
   if(!track||track.readyState==='ended')throw Error('mic');
   if(!active()){track.stop();finish('');return;}
   testTrack=track;track.onended=()=>finish('TestFailed');
   await started;
   if(active()&&testContext.state==='suspended')await testContext.resume();
   if(!active()){finish('');return;}
   const context=testContext;testContext=null;
   testPending=false;showTest('TestSpeak');
   if(!meter(stream,track,context,value=>{
    if(!heard&&value>0.04){heard=true;showTest('TestHeard');}
   })){finish('TestFailed');return;}
   win.clearTimeout(testTimer);
   testTimer=win.setTimeout(()=>finish(heard?'TestHeard':'TestSilent'),30000);
   draw();
  }catch(error){finish(['NotAllowedError','SecurityError'].includes(error?.name)?'TestDenied':'TestFailed');}
 }
 function sample(){
  reported=!!(session?!mic&&!muted&&!locked&&session.audible?.():station.audible?.(id));
  return reported;
 }
 // Serialize detached-player reports. A failed request is not an
 // acknowledgement, and a delayed start must never overtake a later pause.
 let sending=false,retryPulse=false;
 async function pulse(audible,changed=true){
  if(sending)return;
  sending=true;
  let ok=false;
  try{ok=(await api('pulse',{audible}))?.ok===true;}catch{}
  sending=false;retryPulse=!ok;
  if(ok)lastPulse=Date.now();
  if(dead){
   if(audible)void pulse(false);
   else if(ok)win.dispatchEvent(new win.Event('salah:radio-audience-change'));
   return;
  }
  if(valid()){void sync();return;}
  if(allowed()&&reported!==audible){void pulse(reported);return;}
  if(ok&&changed)win.dispatchEvent(new win.Event('salah:radio-audience-change'));
 }
 const name=row=>{
  const n=row.author??row.number;
  return n?(row.nickname||tr('Listener')+' '+n):tr('Host');
 };
 function button(key,run,cls=''){
  const b=el('button',tr(key),cls);b.type='button';b.onclick=run;return b;
 }
 function disconnect(restore){
  generation++;
  endTest();clearLevel?.();
  pendingTrack?.stop();pendingTrack=null;
  if(mic){mic.onended=null;mic.stop();mic=null;}
  restorePublisher?.();restorePublisher=null;
  session?.close();session=null;
  unregister?.();unregister=null;setForegroundAudio(owner,false);
  const back=restore&&resume&&(valid()||canReceive());
  // Autoplay rejection belongs to the departing WebRTC output, not the
  // listener's pause choice. Keep muted until the station reads it.
  receiving=false;locked=false;
  if(attached){attached=false;station.releaseSpeech(back);}
  if(restore)resume=false;
 }
 function leave(restore=true){
  if(joining){joining.abort();joining=null;busy=false;voiceNote.textContent='';}
  const tell=!!mic||asked||current?.mine||current?.host;
  asked=false;silent=true;disconnect(restore);
  if(tell)void api('leave').then(()=>{if(valid())void sync();}).catch(()=>{if(!dead)note.textContent=tr('Error');});
  if(current){current={...current,...(current.host?{room:null,queue:[]}:{}),mine:null,host:false};signature='';draw();}
 }
 function renderMessages(){
  const s=current;
  const next=JSON.stringify([s.chat,s.messages,s.blocked,doc.documentElement.lang]);
  if(chatSignature===next)return;
  chatSignature=next;toolbar.replaceChildren();
  heading.textContent=tr('Chat');count.textContent=String(s.messages.length);
  feed.setAttribute('aria-label',tr('Chat'));
  submit.setAttribute('aria-label',tr('Send'));
  if(staff)toolbar.append(button(s.chat?'Pause':'Enable',()=>act('chat',{enabled:!s.chat})));
  if(!s.chat)toolbar.append(el('small',tr('Paused')));
  phrases.hidden=form.hidden=!s.chat;
  if(requestBox)requestBox.hidden=!s.chat;
  phrases.setAttribute('aria-label',tr('Phrases'));
  for(const {key,choice} of shortcuts)choice.textContent=tr(key);
  const open=feed.querySelector('details[open]')?.dataset.id;
  const bottom=feed.scrollHeight-feed.scrollTop-feed.clientHeight<35,top=feed.scrollTop;
  feed.replaceChildren();
  for(const m of s.messages){
   const row=el('article'),text=el('p',m.body),author=el('strong',name(m));
   const initial=Array.from(author.textContent.trim())[0]||'•';
   const avatar=el('span',m.author?initial.toLocaleUpperCase():'S','rb-initial');
   avatar.setAttribute('aria-hidden','true');avatar.dir=author.dir=text.dir='auto';
   row.classList.toggle('rb-announcement',!m.author);
   row.append(avatar,author,text);
   if(staff){
    const menu=el('details');menu.dataset.id=String(m.id);menu.open=open===menu.dataset.id;
    const actions=el('div','','rb-moderation');
    menu.append(el('summary',tr('Manage')),actions);
    actions.append(button('Delete',()=>act('remove',{target:m.id})));
    if(m.author)for(const [label,action] of [['Hour','hour'],['Day','day'],['Ban','ban']]){
     actions.append(button(label,()=>act(action,{target:m.author})));
    }
    row.append(menu);
   }
   feed.append(row);
  }
  feed.scrollTop=bottom?feed.scrollHeight:top;
  if(staff){
   list.replaceChildren();restricted.hidden=!s.blocked.length;
   for(const user of s.blocked){
    const line=el('div',name(user)+' · '+(user.banned?tr('Banned'):new Date(user.until).toLocaleString()));
    line.append(button('Restore',()=>act('restore',{target:user.number})));list.append(line);
   }
  }
 }
 // The server holds a cue for 16 seconds so a second admin cannot duplicate
 // it. Only this device's audio events can say whether it is actually playing.
 function drawIdent(){
  if(!staff||!current||dead)return;
  const trigger=voice.querySelector('[data-ident]');
  if(!trigger)return;
  const local={queued:'Queued',loading:'IdentLoad',playing:'IdentPlaying'}[identPhase];
  const message=local||(current.ident?(current.ident===finishedIdent?'IdentDone':'IdentSent'):'Cue');
  const hint=voice.querySelector('.rb-ident small');
  const subtitle=tr(local||message==='IdentDone'?'IdentLocal':'Hourly');
  if(hint.textContent!==subtitle)hint.textContent=subtitle;
  const label=tr(message);
  if(trigger.textContent!==label)trigger.textContent=label;
  trigger.disabled=busy||message!=='Cue';
 }
 const offIdent=staff&&station.onIdentChange?.(phase=>{
  if(phase==='queued')localIdent=lastIdent;
  if(phase==='finished')finishedIdent=localIdent;
  if(phase==='idle'||phase==='finished')localIdent=0;
  identPhase=phase;
  drawIdent();
 });
 function draw(){
  if(!current||dead)return;
  const s=current;
  setAudience();
  const next=JSON.stringify([s.room,s.media,s.host,s.mine,s.queue,s.speaker,!!session,!!mic,mic?.enabled,!!joining,!!testTrack,testPending,locked,muted,busy,doc.documentElement.lang]);
  if(signature!==next){
   signature=next;voice.replaceChildren();queue.replaceChildren();
   if(s.room){
    if(!s.host||session)voice.append(el('strong',tr('Live')));
    if(s.speaker&&!staff)voice.append(el('strong',tr('onair')+' · '+name(s.speaker)));
    if(!s.host&&!session&&!mic)voice.append(button('Listen',()=>{silent=false;void act('listen');}));
    if(session&&!mic)voice.append(button('Stop',()=>leave(false)));
    if(muted&&session)voice.append(button('Sound',()=>receiver.toggle()));
    else if(locked&&session)voice.append(button('Sound',async()=>{try{await session?.play();locked=false;draw();}catch{}}));
   }
   if(staff){
    if(!s.room){
     const cue=el('div','','rb-ident');
     const label=el('div');
     label.append(el('b',tr('Ident')),el('small',tr('Hourly')));
     const trigger=button('Cue',()=>act('ident'));
     trigger.setAttribute('aria-live','polite');
     trigger.dataset.ident='';
     cue.append(label,trigger);voice.append(cue);
    }
    unavailable.hidden=!!s.media;
    unavailable.textContent=s.media?'':tr('Unavailable');
    if(!s.room){
     const check=button(testTrack||testPending?'StopTest':'Test',checkInput);
     check.dataset.micTest='';check.setAttribute('aria-pressed',String(!!testTrack||testPending));
     voice.append(check);
     if(testTrack||testPending)voice.append(el('small',tr('Private')),level);
     showTest(testResult);voice.append(testStatus);
    }
    if(s.media&&!s.room&&!testTrack&&!testPending)voice.append(button('Mic',()=>act('mic'),"rb-primary"),el('small',tr('Public')));
    else if(s.media&&s.room)voice.append(button('Close',()=>{
     if(s.host){leave(true);return;}
     void act('close');
    },'rb-danger'));
    for(const c of s.queue){
     const line=el('div');line.append(el('strong',name(c)+' · '+tr(c.phase)));
     if(s.host&&c.phase==='waiting'&&!s.queue.some(x=>x.phase!=='waiting'))line.append(button('Accept',()=>act('accept',{ticket:c.ticket})));
     line.append(button(c.phase==='waiting'?'Decline':'End',()=>act('decline',{ticket:c.ticket})));queue.append(line);
    }
   }else if(s.room){
    if(!s.mine)voice.append(button('Call',()=>act('call'),'rb-primary'));
    else{
     if(s.mine.phase!=='onair')voice.append(el('small',tr(s.mine.phase)+' · '+name(s.mine)));
     if(s.mine.phase==='invited')voice.append(el('small',tr('Public')),button('Join',()=>act('confirm',{ticket:s.mine.ticket}),'rb-primary'));
     voice.append(button(s.mine.phase==='onair'?'End':'Cancel',()=>leave(true),'rb-danger'));
    }
   }
   if(mic&&session){
    const toggle=button(mic.enabled?'Mute':'Unmute',()=>{
     if(!mic||!session||!valid())return;
     mic.enabled=!mic.enabled;draw();
    });
    toggle.dataset.micMute='';toggle.setAttribute('aria-pressed',String(!mic.enabled));
    voice.append(toggle,level);
   }
   if(joining&&!session&&!mic)voice.append(button('Cancel',()=>leave(true),'rb-danger'));
   for(const b of root.querySelectorAll('button'))b.disabled=busy&&!(b.classList.contains('rb-danger')&&!!joining);
  }
  if(testTrack||testPending){
   const check=voice.querySelector('[data-mic-test]');
   if(check)check.disabled=false;
  }
  drawIdent();
  renderMessages();
  syncPhrases();
 }
 function apply(s){
  if(s.ended){close();return;}
  if(s.reason){note.textContent=tr(s.reason);if(s.reason==='account'){endTest();if(mic||attached)leave(true);draw();}return;}
  if(s.room&&(testTrack||testPending))endTest();
  if(Number.isSafeInteger(s.ident)&&s.ident>lastIdent){
   // First sync establishes a baseline. Never replay a cue on late entry.
   lastIdent=s.ident;
   if(current&&!s.room)station.queueIdent(id);
  }
  lastOk=Date.now();
  if(Number.isSafeInteger(s.listeners)&&s.listeners>=0){
   studioCountAt=lastOk;setAudience(s.listeners);
  }
  if(current?.room!==s.room){silent=false;if(attached)disconnect(true);}
  if(mic&&!s.host&&s.mine?.phase!=='onair')disconnect(true);
  if(current?.caller!==s.caller)session?.update(s.caller);
  current=s;asked=!!s.mine||s.host;
  draw();
 }
 async function act(action,params={}){
  if(busy||!valid())return;
  busy=true;poll?.abort();note.textContent='';draw();
  const publish=action==='mic'||action==='confirm',join=publish||action==='listen';
  const task=join?(joining=new AbortController()):null;
  if(join)voiceNote.textContent=publish?tr('TestStart'):'';
  let token=generation,local,stream,timer,restorePending;
  const releasePending=()=>{restorePending?.();restorePending=null;};
  if(join){
   endTest();draw();
   timer=win.setTimeout(()=>{
    if(joining===task){leave(true);voiceNote.textContent=tr(publish?'MicError':'Error');}
   },20000);
  }
  try{
   if(publish){
    restorePending=allowMicrophoneInput(win.navigator);
    task.signal.addEventListener('abort',releasePending,{once:true});
    stream=await capture({echoCancellation:true,noiseSuppression:true,autoGainControl:true},
     ()=>valid()&&token===generation&&!task.signal.aborted);
    local=stream.getAudioTracks()[0];
    if(!local||local.readyState==='ended')throw Error('mic');
    if(!valid()||token!==generation)return;
    pendingTrack=local;
    local.enabled=false;asked=true;
   }
   if((publish||action==='call')&&(!valid()||token!==generation))return;
   const state=await api(action,params,task?.signal);
   if(!valid()||token!==generation){
    if((publish||action==='call')&&(!joining||joining===task)&&!mic)void api('leave').catch(()=>{});
    return;
   }
   if(state.reason||state.ended){
    if(action==='mic')asked=false;
    apply(state);
    if(join&&!dead){voiceNote.textContent=note.textContent;note.textContent='';}
    return;
   }
   if(action==='post'||action==='announce')input.value='';
   apply(state);
   if(join&&!state.token){if(publish)leave(true);voiceNote.textContent=tr('Error');return;}
   if(join&&state.token){
    pendingTrack=null;disconnect(false);token=generation;
    receiving=action==='listen';muted=false;
    resume=station.holdSpeech(receiving?receiver:null)||resume||receiving;attached=true;
    if(foregroundAudioBusy())throw Error('audio');
    unregister=registerPlayback(owner,()=>leave(false));setForegroundAudio(owner,true);
    mic=local;local=null;
    restorePublisher=restorePending;restorePending=null;
    if(mic){mic.onended=()=>leave(true);draw();}
    const link=await transport(state,mic,media,()=>{if(token===generation){locked=true;draw();}},()=>{if(token===generation)leave(true);});
    if(!(valid()||canReceive())||token!==generation){link.close();if(token===generation)leave(false);return;}
    session=link;voiceNote.textContent='';if(muted)session.mute?.(true);
    if(mic){
     if(mic.readyState==='ended')throw Error('mic');
     mic.enabled=true;meter(stream,mic);
    }
   }
  }catch(error){
   if(!dead&&token===generation){
    if(join)leave(true);
    const denied=publish&&!stream&&['NotAllowedError','SecurityError'].includes(error?.name);
    (join?voiceNote:note).textContent=tr(denied?'TestDenied':publish?'MicError':'Error');
   }
  }finally{
   win.clearTimeout(timer);
   if(pendingTrack===local)pendingTrack=null;
   if(local&&local.readyState!=='ended')local.stop();
   if(publish){task.signal.removeEventListener('abort',releasePending);releasePending();}
   if(!join||joining===task){
    if(join)joining=null;
    busy=false;draw();
   }
  }
 }
 form.onsubmit=e=>{e.preventDefault();const body=input.value.trim();if(body)void act(staff?'announce':'post',{body});};
 async function sync(){
  if(!dead)setAudience();
  if(!valid()){
   if(!canReceive()&&(session||mic||asked||attached||joining||testTrack||testPending))leave(false);
   // A live listener can keep hearing the stream in Programme or Quiz.
   if(!dead&&allowed()&&(parked||root.isConnected)){
    const was=reported;
    const audible=sample();
    if(retryPulse||audible!==was||audible&&Date.now()-lastPulse>=12000)
     void pulse(audible,retryPulse||audible!==was||!lastPulse);
   }
   return;
  }
  if(Date.now()-lastOk>20000&&attached&&!receiving)leave(true);
  if(poll||busy||sending)return;
  const task=poll=new AbortController(),timeout=win.setTimeout(()=>task.abort(),9000);
  try{
   const state=await api(staff?'desk':'view',{audible:sample()},task.signal);
   if(task.signal.aborted||!valid())return;
   apply(state);lastPulse=0;retryPulse=false;
   if(state.room&&state.media&&!silent&&!session&&station.listening())void act('listen');
  }catch{if(!task.signal.aborted&&!dead&&!busy)note.textContent=tr('Error');}
  finally{win.clearTimeout(timeout);if(task===poll)poll=null;}
 }
 chat.ontoggle=()=>{if(chat.open)feed.scrollTop=feed.scrollHeight;};
 const onHide=e=>{
  if(e.type==='pagehide'||doc.hidden&&!canReceive())leave(false);
  else void sync();
 };
 const tabs=new win.MutationObserver(()=>{if(!valid()&&!canReceive())leave(false);else void sync();});
 tabs.observe(panel.closest('.radio-station'),{attributes:true,attributeFilter:['hidden']});
 const timer=win.setInterval(sync,4000);
 doc.addEventListener('visibilitychange',onHide);win.addEventListener('pagehide',onHide);
 function close(){
  if(dead)return;dead=true;if(offIdent)offIdent();tabs.disconnect();poll?.abort();win.clearInterval(timer);
  doc.removeEventListener('visibilitychange',onHide);win.removeEventListener('pagehide',onHide);
  if(reported||retryPulse)void pulse(false);
  audience.remove();leave(false);media.remove();root.remove();
 }
 void sync();
 return {updateAudience(n){
  // The desk/chat refreshes more often than the public programme.
  if(!dead&&(!studioCountAt||Date.now()-studioCountAt>=8000))setAudience(n);
 },setParked(value){
  if(dead||value===parked)return;
  parked=value;
  if(parked){lastPulse=0;poll?.abort();if(!canReceive())leave(false);}
  else{silent=false;void sync();}
 },dispose:close};
}

