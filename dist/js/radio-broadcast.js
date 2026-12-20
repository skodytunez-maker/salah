import {uiLeaf} from './ui.js';
import {mountStudio} from './radio-studio.js';
import {OWNER_PROJECT_URL,OWNER_PUBLIC_KEY} from './owner-auth.js';
import {teamPreviewAccessToken} from './team-preview-access.js';
import {teamLeaf,teamAttr} from './team-ui.js';

const hours=[3,6,12,24,0],draftKey='salah:radio-show-draft',alertKey='salah:radio-show-alerts';
function read(win,key){
 try{return JSON.parse(win.localStorage.getItem(key));}catch{return null;}
}
function save(win,key,value){
 try{win.localStorage.setItem(key,JSON.stringify(value));}catch{}
}
async function send(payload,signal){
 const headers={'Content-Type':'application/json',apikey:OWNER_PUBLIC_KEY};
 if(['start','stop','duration','shuffle'].includes(payload.action))headers.Authorization='Bearer '+await teamPreviewAccessToken();
 const response=await fetch(OWNER_PROJECT_URL+'/functions/v1/radio-program?catalogue=648',{
  method:'POST',headers,body:JSON.stringify(payload),signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'
 });
 if(!response.ok)throw Object.assign(Error('broadcast'),{status:response.status});
 return response.json();
}
// Fetch the public clock and programme while the listener's catalogue loads.
export function prepareRadioState(win,request=send){
 const task=new AbortController(),timer=win.setTimeout(()=>task.abort(),13000);
 const result=request({action:'state'},task.signal)
  .then(state=>({state,at:Date.now()}),error=>({error})).finally(()=>win.clearTimeout(timer));
 return {result,cancel:()=>task.abort()};
}
export function packRadioDay(tracks){
 const voices=[...new Set(tracks.map(t=>t.reciter))];
 return {voices,slots:tracks.map(t=>[voices.indexOf(t.reciter),t.surah,Math.round(t.duration*1000)])};
}
import {radioFeatures} from './radio-features.js';
export function mountBroadcast(root,{catalog,station,staff,allowed,restoreTracks,prepareDay,stationZone,advanceDay,request=send,studioFactory=mountStudio,opening=null}){
 const doc=root.ownerDocument,win=doc.defaultView;
 const panel=doc.createElement('section'),items=station.vocals();
 const draft=staff&&read(win,draftKey);
 let clockOffset=0;
 let duration=hours.includes(draft?.hours)?draft.hours:24;
 const vocalsPaused=true; // Staff can still preview recordings. Preserve the saved selection.
 const selected=new Set(items.map(t=>t.id).filter(id=>!Array.isArray(draft?.vocals)||draft.vocals.includes(id)));
 const get=s=>panel.querySelector(s);
 panel.className='rs-broadcast';
 panel.innerHTML='<div class="rb-head"><strong data-heading></strong><span data-end hidden>'+teamLeaf('rbUntil')+' <time></time></span><bdi data-continuous dir="ltr" hidden>24/7</bdi><span data-draft-length hidden></span></div>'+
  (staff?'<div class="rb-timing"><span data-left hidden>'+teamLeaf('rbLeft')+' <bdi dir="ltr"></bdi></span></div>'+
  '<details class="rb-plan" open><summary>'+teamLeaf('rbSettings')+'</summary><div class="rb-options"><small>'+teamLeaf('rbDuration')+'</small><div class="rb-hours" role="group" '+teamAttr('rbDuration')+'>'+hours.map(h=>'<button type="button" data-hours="'+h+'">'+(h?h+' '+teamLeaf('rbHours'):'<bdi dir="ltr">24/7</bdi>')+'</button>').join('')+'</div>'+
  items.map((item,i)=>'<div class="rb-song"><button type="button" data-rs-preview="'+i+'" aria-pressed="false" '+teamAttr('rbPreview')+'><i class="rs-play"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 5L20 12 8 19Z"/></svg></i><span><bdi dir="rtl" lang="ar"></bdi><small>'+teamLeaf('rbPreview')+'</small></span></button>'+
   '<label><input type="checkbox" data-vocal-id="'+i+'">'+teamLeaf('rbInclude')+'</label></div>').join('')+
  '<button type="button" class="rb-shuffle" data-shuffle hidden>'+uiLeaf('player.shuffleSurahs')+'</button></div></details><button class="rb-action" type="button" data-broadcast></button>':'')+
  '<label class="rb-alerts"><input type="checkbox" data-alerts>'+teamLeaf('rbAlerts')+'</label>'+
  '<small data-alert-status role="status"></small><small data-rb-status role="status"></small>';
 const stationPanel=root.querySelector('.radio-station');
 if(staff)stationPanel.classList.add('rs-studio');
 if(staff)stationPanel.prepend(panel);else stationPanel.querySelector('.rs-stream').after(panel);
 const button=get('[data-broadcast]'),alerts=get('[data-alerts]'),status=get('[data-rb-status]');
 const retry=doc.createElement('button');
 retry.type='button';retry.className='button secondary';retry.dataset.rbRetry='';
 retry.innerHTML=teamLeaf('rbRetry');retry.hidden=true;
 retry.onclick=()=>sync('state');
 const alertsNotice=get('[data-alert-status]');
 const plan=get('.rb-plan'),player=staff&&stationPanel.querySelector('.rs-stream');
 const footer=doc.createElement('div');
 footer.className='rb-listener-alerts';
 footer.append(get('.rb-alerts'),alertsNotice);
 if(staff){
  const deck=doc.createElement('div');
  deck.className='rb-deck';
  deck.append(get('.rb-head'),get('.rb-timing'));
  panel.prepend(deck);
  if(player){
   button.after(player);
   const credit=player.querySelector('.rs-credit');
   if(credit)get('.rb-options').append(credit);
  }
  plan.before(status);
  stationPanel.append(footer);
 }else root.append(footer);
 status.after(retry);
 const removeExtras=catalog&&radioFeatures(footer,catalog,station,stationZone,staff);
 let parked=false,studio=null,live=null,closed=false,pending=false,controller,expiry,deadline=0,known=false,startError=null;
 const valid=()=>!closed&&allowed();
 const snapshot=()=>({hours:duration,vocals:[...selected]});
 function showTiming(){
  if(!staff||closed)return;
  const length=get('[data-draft-length]');
  length.hidden=!!live;
  if(!live&&length.dataset.draftHours!==String(duration)){
   length.dataset.draftHours=String(duration);
   length.innerHTML=duration?duration+' '+teamLeaf('rbHours'):'<bdi dir="ltr">24/7</bdi>';
  }
  get('[data-left]').hidden=!live||!!live.continuous;
  const msLeft=live?Math.max(0,deadline-Date.now()):0;
  if(live&&!live.continuous){
   const seconds=Math.ceil(msLeft/1000);
   get('[data-left] bdi').textContent=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
  }
  for(const option of panel.querySelectorAll('[data-hours]')){
   const h=Number(option.dataset.hours);
   option.disabled=pending||!!live&&(!known||live.continuous||!h||msLeft+(h-live.hours)*3600000<=0);
   option.setAttribute('aria-pressed',String(h===(live?.continuous?0:live?.hours??duration)));
  }
 }
 function draw(){
  const unavailable=!known&&!!status.textContent;
  retry.hidden=!unavailable;
  retry.disabled=!!controller;
  get('[data-heading]').innerHTML=staff?teamLeaf('rbTitle'):live?uiLeaf('quranUi.broadcastLive'):teamLeaf(known?'rbLocal':unavailable?'rbTitle':'opening');
  if(staff&&panel.classList.contains('on-air')!==!!live){
   plan.open=!live;
   if(live){
    if(player)get('.rb-deck').append(player);
    plan.before(button);
   }else{
    plan.after(button);
    if(player)button.after(player);
   }
  }
  panel.classList.toggle('on-air',!!live);
  get('[data-continuous]').hidden=!live?.continuous;
  get('[data-end]').hidden=!live||!!live.continuous;
  if(live&&!live.continuous)get('time').textContent=new Date(live.endsAt).toLocaleString(doc.documentElement.lang||'ru',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  if(!staff)return;
  const shuffle=get('[data-shuffle]');
  shuffle.hidden=!live||(!live.continuous&&!live.mixed)||!!live.vocals.length;
  shuffle.disabled=pending||!known;
  button.disabled=pending||!known;
  button.innerHTML=teamLeaf(live?'rbStop':'rbStart');
  button.setAttribute('aria-busy',String(pending));
  showTiming();
  items.forEach((item,i)=>{
   const box=get('[data-vocal-id="'+i+'"]'),preview=get('[data-rs-preview="'+i+'"]');
   preview.querySelector('bdi').textContent=item.title;
   box.checked=live?live.vocals.includes(item.id):!vocalsPaused&&selected.has(item.id);
   preview.disabled=pending||!!live;
   box.disabled=preview.disabled||vocalsPaused;
   box.closest('label').hidden=vocalsPaused;
  });
 }
 function expire(){
  if(!live||closed||live.continuous)return;
  win.clearTimeout(expiry);
  if(Date.now()<deadline){expiry=win.setTimeout(expire,deadline-Date.now());return;}
  studio?.dispose();studio=null;station.setBroadcast(null);live=null;draw();
 }
 // Audio completion may precede the next network poll, especially when
 // the host has left the studio. Continue on the same server-anchored grid.
 function roll(current){
  if(!valid()||!current.continuous||current.id!==live?.id||!advanceDay)return null;
  // A poll may have delivered the new rollover policy without changing today's tracks.
  const cursor=live.startedAt===current.startedAt&&live.nextCursor?.at===current.dayUntil
   ?live.nextCursor:current.nextCursor;
  const plan=advanceDay(current.originAt,current.zone,cursor);
  const tracks=restoreTracks(plan.tracks);
  if(!tracks.length||tracks.length!==plan.tracks.length)return null;
  live={...live,startedAt:cursor.at,dayUntil:plan.until,episode:plan.episode,nextCursor:plan.next,tracks:plan.tracks};
  return {...live,tracks,roll};
 }
 function apply({live:next,now},monitor,roundTrip=0){
  if(!Number.isFinite(now))throw Error('clock');
  clockOffset=now-Date.now();
  if(next&&next.endsAt<=now)next=null;
  if(live?.continuous&&next?.id===live.id&&next.startedAt<live.startedAt&&now<live.startedAt)return;
  const elapsed=next&&Math.max(0,(now-next.startedAt)/1000);
  const changedShow=next?.id!==live?.id;
  // A programme can be revised while the chat, deadline and show ID survive.
  const revised=!changedShow&&next&&(
   next.startedAt!==live.startedAt||next.episode!==live.episode||next.vocals.join()!==live.vocals.join()||
   next.tracks.length!==live.tracks.length||next.tracks.some((t,i)=>{
    const old=live.tracks[i];
    return t.reciter!==old.reciter||t.surah!==old.surah||t.duration!==old.duration;
   }));
  if(changedShow||revised){
   if(changedShow){studio?.dispose();studio=null;}
   const tracks=next&&restoreTracks(next.tracks);
   if(next&&(!tracks.length||tracks.length!==next.tracks.length)){
    studio?.dispose();studio=null;win.clearTimeout(expiry);live=null;known=false;station.setBroadcast(null);status.innerHTML=teamLeaf('rbUnavailable');
    return;
   }
   station.setBroadcast(next&&{...next,tracks,elapsed,...(next.continuous?{roll}:{})},monitor,!!revised);
   if(next&&changedShow)studio=studioFactory(panel,{catalog,station,staff,id:next.id,listeners:next.listeners,allowed:valid});
  }else if(next)station.syncBroadcast?.(next.id,elapsed,roundTrip,next.hours);
  // An updated deadline for the same show must not restart audio.
  if(next&&!changedShow)studio?.updateAudience?.(next.listeners);
  live=next;
  known=true;win.clearTimeout(expiry);
  if(live&&!live.continuous){deadline=Date.now()+live.endsAt-now;expiry=win.setTimeout(expire,deadline-Date.now());}
  if(live)startError=null;
  if(startError)status.innerHTML=teamLeaf(startError);
  else status.replaceChildren();
 }
 async function sync(action='state',hoursToSet){
  if(!valid()||pending||action==='state'&&(controller||doc.hidden)||parked&&action!=='state')return;
  const body={action};
  if(action!=='state'){
   if(!staff||!known)return;
   if(action==='start'&&duration===0){
    Object.assign(body,{hours:24,continuous:true,zone:stationZone?.()||Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'});
   }else if(action==='start'&&prepareDay){
    try{Object.assign(body,{hours:duration},packRadioDay(prepareDay(Date.now()+clockOffset,duration)));}
    catch{status.innerHTML=teamLeaf('checkFailed');return;}
   }else if(action==='start')Object.assign(body,{hours:duration,vocals:vocalsPaused?[]:[...selected],tracks:station.readings().map(({reciter,surah,duration})=>({reciter,surah,duration}))});
   else {
    if(!live)return;
    body.id=live.id;
    if(action==='shuffle'){
     body.revision=live.revision??0;
     body.zone=live.zone||stationZone?.()||Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
    }
    if(action==='duration'){
     if(live.continuous||!hoursToSet||live.hours===hoursToSet||deadline+(hoursToSet-live.hours)*3600000<=Date.now())return;
     body.previousHours=live.hours;body.hours=hoursToSet;
    }
   }
   startError=null;status.replaceChildren();pending=true;controller?.abort();draw();
  }
  retry.disabled=true;
  const sent=Date.now(),task=controller=new AbortController(),timer=win.setTimeout(()=>task.abort(),13000);
  try{
   let state;
   if(opening&&action==='state'&&!parked){
    const first=opening;opening=null;
    task.signal.addEventListener('abort',first.cancel,{once:true});
    const sample=await first.result;
    if(task!==controller||!valid())return;
    if(sample.error)throw sample.error;
    const age=Date.now()-sample.at;
    if(age>=0&&age<5000)state={...sample.state,now:sample.state.now+age};
   }
   const headlineOnly=parked&&(!live?.continuous||Date.now()+clockOffset<live.dayUntil-30000);
   if(!state)state=await request(headlineOnly?{action:'headline'}:body,task.signal);
   if(task!==controller||!valid())return;
   if(parked&&headlineOnly&&live&&state.live?.id===live.id&&(state.live.revision??0)>(live.revision??0)){
    state=await request({action:'state'},task.signal);
    if(task!==controller||!valid())return;
    apply({now:state.now,live:state.live?.id===live.id?state.live:null},false,Date.now()-sent);
   }else if(parked&&live?.continuous&&!headlineOnly){
    apply({now:state.now,live:state.live?.id===live.id?state.live:null},false,Date.now()-sent);
   }else if(parked){
    // Only monitor the current public show's identity and deadline off screen.
    // Never start the replacement show or run staff actions in the background.
    const same=live&&state.live?.id===live.id;
    if(!same||!live.continuous||state.now<live.dayUntil)
     apply({now:state.now,live:same?{...live,endsAt:state.live.endsAt,listeners:state.live.listeners}:null},false,Date.now()-sent);
   }else apply(state,action==='start',Date.now()-sent);
  }catch(error){
   if(task!==controller||!valid())return;
   const code=error?.status;
   const message=code===409?'rbChanged':code===401||code===403?'verifyAgain':action==='start'&&code>=400?'rbStartFailed':'rbError';
   // A read after a lost response must not retry the start or erase its failure.
   if(action==='start')startError=message;
   status.innerHTML=teamLeaf(message);
   if(action!=='state'){
    known=false;
    win.setTimeout(()=>sync(),600);
   }
  }finally{
   win.clearTimeout(timer);
   if(task===controller){controller=null;pending=false;if(valid())draw();}
  }
 }
 const device=()=>read(win,'salah:push-install-v1');
 alerts.checked=!!device()?.id&&read(win,alertKey)===device().id;
 let alertTask;
 alerts.onchange=async()=>{
  if(parked||!valid())return;
  const state=device(),enable=alerts.checked,notice=alertsNotice;
  notice.replaceChildren();
  if(!state?.saved||!state.token||state.pendingRemoval||enable&&win.Notification?.permission!=='granted'){
   alerts.checked=false;notice.innerHTML=teamLeaf('rbEnable');return;
  }
  alerts.disabled=true;alertTask=new AbortController();
  const timer=win.setTimeout(()=>alertTask.abort(),13000);
  try{
   if(!valid())return;
   await request({action:'alerts',id:state.id,token:state.token,enabled:enable},alertTask.signal);
   save(win,alertKey,enable?state.id:null);
  }catch{alerts.checked=!enable;notice.innerHTML=teamLeaf('rbError');}
  finally{win.clearTimeout(timer);alerts.disabled=false;}
 };
 if(staff){
  get('[data-shuffle]').onclick=()=>sync('shuffle');
  button.onclick=()=>sync(live?'stop':'start');
  for(const option of panel.querySelectorAll('[data-hours]'))option.onclick=()=>{
   if(live)return sync('duration',+option.dataset.hours);
   duration=+option.dataset.hours;save(win,draftKey,snapshot());draw();
  };
  for(const box of panel.querySelectorAll('[data-vocal-id]'))box.onchange=()=>{
   const {id}=items[+box.dataset.vocalId];if(box.checked)selected.add(id);else selected.delete(id);
   save(win,draftKey,snapshot());
  };
 }
 const check=()=>{if(!doc.hidden){expire();sync();}};
 doc.addEventListener('visibilitychange',check);win.addEventListener('online',check);
 draw();sync();
 const clock=staff?win.setInterval(()=>{if(live&&!doc.hidden&&!stationPanel.hidden)showTiming();},1000):null;
 const timer=win.setInterval(check,30000);
 return {draftHours:()=>duration,setParked(value){
  if(closed||parked===value)return;
  parked=value;controller?.abort();controller=null;pending=false;
  studio?.setParked?.(value);
  if(!parked){draw();check();}
 },dispose(){
  closed=true;removeExtras?.();opening?.cancel();studio?.dispose();controller?.abort();alertTask?.abort();win.clearInterval(clock);win.clearInterval(timer);win.clearTimeout(expiry);
  doc.removeEventListener('visibilitychange',check);win.removeEventListener('online',check);footer.remove();
  if(player){
   const credit=get('.rs-credit');
   if(credit)player.append(credit);
   panel.after(player);
  }
  panel.remove();
 }};
}

// A single, silent, tappable notice on the home screen, independent of Web Push.
export function watchRadioHome(host,request=send){
 const doc=host.ownerDocument,win=doc.defaultView,key='salah:radio-show-seen';
 let task,link,hide,closed=false,dirty=false,last=null,expiry;
 function repaint(){showAudience(last&&Date.now()<last.until?last.value:undefined);}
 function remember(value){
  win.clearTimeout(expiry);last=null;
  if(Number.isSafeInteger(value)&&value>=0){
   last={value,until:Date.now()+30000};
   expiry=win.setTimeout(()=>{last=null;showAudience();},30000);
  }
  repaint();
 }
 function remove(){link?.remove();link=null;}
 function showAudience(n){
  const button=host.querySelector('.home-radio-beacon');
  if(!button)return;
  let badge=button.querySelector('.radio-audience-count');
  if(!Number.isSafeInteger(n)||n<0){badge?.remove();return;}
  if(!badge){
   badge=doc.createElement('bdi');badge.className='radio-audience-count';
   badge.innerHTML='<small>'+teamLeaf('studioAudience')+' </small><bdi></bdi>';
   button.append(badge);
  }
  badge.lastElementChild.textContent=String(n);
 }
 async function check(){
  if(closed||doc.hidden||!host.isConnected||task)return;
  dirty=false;task=new AbortController();
  const timeout=win.setTimeout(()=>task.abort(),10000);
  try{
   const {live,now}=await request({action:'headline'},task.signal);
   if(closed||doc.hidden||!host.isConnected||dirty||task.signal.aborted)return;
   if(!live||live.endsAt<=now){remove();remember();return;}
   remember(live.listeners);
   if(now-live.startedAt>300000||read(win,key)===live.id)return;
   const device=read(win,'salah:push-install-v1');
   if(device?.saved&&device.id===read(win,alertKey)&&win.Notification?.permission==='granted')return;
   remove();save(win,key,live.id);
   link=doc.createElement('a');link.className='rs-announcement';link.href='#radio?listen=1';
   link.innerHTML=teamLeaf('radioTitle')+' · '+teamLeaf('rbLive')+' <strong>'+teamLeaf('rbListen')+'</strong>';
   doc.body.append(link);win.clearTimeout(hide);hide=win.setTimeout(remove,9000);
  }catch{if(!closed)repaint();}finally{
   win.clearTimeout(timeout);task=null;
   if(dirty&&!closed)void check();
  }
 }
 // Re-read the public total after the server acknowledges a playback change.
 // Coalesce updates while another request is in flight. Never add a local +1.
 function refresh(){if(task)dirty=true;else void check();}
 const timer=win.setInterval(check,15000);
 doc.addEventListener('visibilitychange',refresh);
 win.addEventListener('online',refresh);win.addEventListener('salah:radio-audience-change',refresh);
 void check();
 function close(){
  closed=true;remember();task?.abort();win.clearInterval(timer);win.clearTimeout(hide);remove();
  doc.removeEventListener('visibilitychange',refresh);
  win.removeEventListener('online',refresh);win.removeEventListener('salah:radio-audience-change',refresh);
 }
 close.repaint=repaint;
 return close;
}
