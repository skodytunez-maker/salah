import{checkAccountSession,OWNER_PROJECT_URL,OWNER_PUBLIC_KEY}from './owner-auth.js';
const eligible=actor=>actor&&actor.mfaRequired===false&&((actor.owner===true&&actor.role==='owner')||(actor.owner===false&&actor.role==='admin'));
export async function requestTeamPreviewActor(token,{signal,fetcher=globalThis.fetch}={}){
 const controller=new AbortController(),abort=()=>controller.abort(),timer=setTimeout(abort,10000);if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
 try{const response=await fetcher(OWNER_PROJECT_URL+'/functions/v1/staff-cabinet',{method:'POST',headers:{apikey:OWNER_PUBLIC_KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action:'gate',args:{}}),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal});
 if([401,403].includes(response.status))return null;
 if(!response.ok)throw Error('Не удалось проверить доступ команды.');
 const result=await response.json();return result.data;
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
export function createTeamPreviewAccess({checkSession=checkAccountSession,requestActor=requestTeamPreviewActor,now=Date.now,ttl=60000}={}){
 let actor=null,token=null,at=0,revision=0,pending=null,unavailable=false;
 const listeners=new Set(),emit=()=>{for(const fn of listeners)fn();};
 const clear=()=>{revision++;pending?.controller.abort();pending=null;const changed=Boolean(actor);actor=null;token=null;at=0;unavailable=false;if(changed)emit();};
 const verified=()=>Boolean(actor&&!unavailable&&now()>=at&&now()-at<ttl);
 // Navigation only. Keep the last confirmed identity in memory until clear()
 // (sign-out, changed account, denial or teardown). Never extend verified().
 const radioHint=()=>Boolean(actor&&now()>=at);
 const temporarilyUnavailable=()=>{if(unavailable)return;unavailable=true;if(actor)emit();};
 async function verify({force=false}={}){
  const began=revision;
  let checked=await checkSession({force});
  if(began!==revision)return false;
  // A concurrent SDK token change invalidates the first check. Require a fresh result and the same server gate.
  if(checked.state==='changed'){
   checked=await checkSession({force:true});
   if(began!==revision)return false;
  }
  if(checked.state==='unavailable'||checked.state==='changed'){temporarilyUnavailable();return false;}
  const session=checked.session;
  if(checked.state!=='valid'||!session?.access_token||!session.user?.id||!session.user.email_confirmed_at||session.user.is_anonymous){clear();return false;}
  if(actor&&actor.id!==session.user.id)clear();
  if(!force&&verified()&&actor.id===session.user.id&&token===session.access_token)return true;
  if(pending?.userId===session.user.id&&pending.token===session.access_token)return pending.task;
  pending?.controller.abort();
  const controller=new AbortController(),entry={controller,userId:session.user.id,token:session.access_token,task:null},ticket=revision;
  entry.task=(async()=>{
   try{
    const value=await requestActor(session.access_token,{signal:controller.signal});
    if(controller.signal.aborted||ticket!==revision||pending!==entry)return false;
    if(!eligible(value)||value.id!==session.user.id){clear();return false;}
    const changed=!verified()||actor?.id!==value.id||actor?.role!==value.role;
    actor=Object.freeze({id:value.id,owner:value.owner,role:value.role});token=session.access_token;at=now();unavailable=false;
    if(changed)emit();return true;
   }catch(error){const cancelled=controller.signal.aborted;if(ticket===revision&&pending===entry)temporarilyUnavailable();if(cancelled)return false;throw error;}
   finally{if(pending===entry)pending=null;}
  })();pending=entry;return entry.task;
 }
 return{verified,radioHint,verify,clear,actor:()=>verified()?actor:null,knownActor:()=>actor,unavailable:()=>unavailable,
  subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},
  async accessToken(){if(!await verify()||!verified()||!token)throw Error('Подтвердите защищённый вход команды.');return token;}
 };
}
const shared=createTeamPreviewAccess();
export const teamPreviewVerified=()=>shared.verified();
export const teamPreviewUnavailable=()=>shared.unavailable();
export const teamPreviewRadioHint=()=>shared.radioHint();
// Keep navigation stable for the same known account; protected mounts still require a current grant.
export const teamPreviewKnowledgeHint=userId=>Boolean(userId&&shared.knownActor()?.id===userId);
export const teamPreviewActor=()=>shared.actor();
export const verifiedTeamPreviewId=()=>shared.actor()?.id||null;
export const verifyTeamPreviewAccess=options=>shared.verify(options);
export const teamPreviewAccessToken=()=>shared.accessToken();
export const onTeamPreviewChange=listener=>shared.subscribe(listener);
function privateKnowledgeRoute(hash){
 const [route,query]=hash.split('?');
 if(route!=='#knowledge'||!query)return false;
 const params=new URLSearchParams(query);
 return ['online-lessons','muallim','live-stream','teacher-preview'].includes(params.get('preview')||params.get('view'));
}
let stopInit=null;
export function initTeamPreviewAccess({getAccount,isStudioPlaying=()=>false,onChange=()=>{},doc=document,win=window,interval=setInterval,cancel=clearInterval,scheduleRetry=setTimeout,cancelRetry=clearTimeout}={}){
 stopInit?.();
 let userId=null,lastAttempted=null,working=null,retryEligible=false,routeRetry=null;
 let lastRoute=(win.location?.hash||'#home').split('?')[0];
 // Only renew an existing grant for an actively playing studio. The public listener never needs this.
 const active=()=>doc.hidden?win.location?.hash==='#radio'&&shared.verified()&&isStudioPlaying():['#home','#knowledge','#radio','#more','#staff'].includes((win.location?.hash||'#home').split('?')[0]);
 const clearRouteRetry=()=>{
  if(routeRetry?.timer!=null)cancelRetry(routeRetry.timer);
  routeRetry=null;
 };
 function retryPrivateRoute(){
  const hash=win.location?.hash||'';
  const home=(hash||'#home').split('?')[0]==='#home';
  if(!active()||!userId||!shared.unavailable()||(!home&&hash!=='#radio'&&!privateKnowledgeRoute(hash))||routeRetry?.hash===hash)return;
  const attempt={hash,userId,timer:null};
  routeRetry=attempt;
  attempt.timer=scheduleRetry(()=>{
   attempt.timer=null;
   const account=getAccount();
   if(routeRetry===attempt&&account.signedIn&&account.userId===attempt.userId&&(win.location?.hash||'')===hash&&shared.unavailable())void refresh(true);
  },home?2000:750);
 }
 async function refresh(force=false){
  const state=getAccount(),id=state.signedIn?state.userId:null;
  if(id!==userId){clearRouteRetry();userId=id;lastAttempted=null;working=null;retryEligible=false;shared.clear();}
  if(!id||!active()||working||!force&&lastAttempted===id&&!shared.knownActor())return;
  lastAttempted=id;const job=shared.verify({force});working=job;
  try{
   const permitted=await job;
   if(working===job){retryEligible=permitted;if(permitted)clearRouteRetry();}
  }catch{}finally{
   if(working===job){working=null;retryPrivateRoute();}
  }
 }
 const account=()=>{const state=getAccount(),id=state.signedIn?state.userId:null;if(id!==userId){shared.clear();lastAttempted=null;}void refresh();};
 const resume=()=>{if(!doc.hidden)void refresh(true);};
 const route=()=>{
  const hash=win.location?.hash||'#home',next=hash.split('?')[0],changed=next!==lastRoute;
  lastRoute=next;
  if(routeRetry&&routeRetry.hash!==hash)clearRouteRetry();
  void refresh(changed&&!shared.knownActor());
  if(!working)retryPrivateRoute();
 };
 win.addEventListener('salah:counter-status',account);win.addEventListener('hashchange',route);win.addEventListener('online',resume);doc.addEventListener('visibilitychange',resume);
 const timer=interval(()=>{if(shared.knownActor()||retryEligible)void refresh(true);},45000),off=shared.subscribe(onChange);
 void refresh();
 stopInit=()=>{clearRouteRetry();working=null;cancel(timer);off();win.removeEventListener('salah:counter-status',account);win.removeEventListener('hashchange',route);win.removeEventListener('online',resume);doc.removeEventListener('visibilitychange',resume);shared.clear();};
 return stopInit;
}
