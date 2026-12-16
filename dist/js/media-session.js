// Lock-screen controls are optional; the HTML audio remains the playback source.
const actions=['play','pause','stop','seekto','previoustrack','nexttrack','seekbackward','seekforward'];
export function createMediaSession({nav=globalThis.navigator,Metadata=globalThis.MediaMetadata}={}){
 const session=nav?.mediaSession,registered=new Map();let owned=null,commandOwner=null,key='',playbackState='none',currentControls={};
 function clear(){if(session&&owned&&session.metadata===owned){for(const action of actions)try{session.setActionHandler(action,null)}catch{}try{session.playbackState='none';session.setPositionState?.();session.metadata=null}catch{}}owned=null;commandOwner=null;key='';playbackState='none';currentControls={};registered.clear();}
 function update(info,controls){if(!session)return;if(!info||info.status==='stopped'){clear();return;}
  const active=['loading','playing'].includes(info.status),retainsOwnership=!!owned&&session.metadata===owned;
  if(!active&&!retainsOwnership)return;
  const nextKey=JSON.stringify([info.title,info.artist,info.artwork]);
  if(!retainsOwnership||key!==nextKey){
   try{
    const metadata=Metadata?new Metadata({title:info.title,artist:info.artist,album:'SALAH',artwork:info.artwork?[{src:info.artwork}]:[]}):{title:info.title,artist:info.artist};
    session.metadata=metadata;owned=metadata;key=nextKey;
   }catch{return}
   if(!retainsOwnership){commandOwner={};registered.clear();}
  }
  currentControls=controls||{};
  // A chapter title does not replace the player that owns the OS controls.
  // A handoff to another player or Stop still invalidates queued commands.
  // On the iPhone Home Screen, skip-by-seconds can displace chapter buttons.
  // Keep the scrubber and fall back to offsets if track actions are unsupported.
  for(const action of actions){
   const preferChapters=info.preferChapters&&nav.standalone===true&&registered.get('nexttrack')&&registered.get('previoustrack');
   const enabled=typeof currentControls[action]==='function'&&!(preferChapters&&(action==='seekbackward'||action==='seekforward'));
   if(registered.get(action)===enabled)continue;const owner=commandOwner;try{session.setActionHandler(action,enabled?details=>{if(commandOwner===owner&&session.metadata===owned)return currentControls[action]?.(details);}:null);registered.set(action,enabled);}catch{}}
  // A loading chapter continues the same listening intent. A false paused hint
  // at every background boundary lets iOS suspend an otherwise active queue.
  // A lock-screen resume is different: keep the OS clock unpublished until media advances.
  playbackState=!info.awaitingAudioClock&&(info.status==='playing'||info.status==='loading'&&playbackState==='playing')?'playing':'paused';
  try{session.playbackState=playbackState;const duration=info.duration,position=info.position;if(!info.awaitingAudioClock&&Number.isFinite(duration)&&duration>0&&Number.isFinite(position))session.setPositionState?.({duration,position:Math.max(0,Math.min(position,duration)),playbackRate:1});else session.setPositionState?.();}catch{}
 }
 return{update,clear};
}
