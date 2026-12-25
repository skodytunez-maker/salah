// Bound Auth requests without logging credentials or abandoning an uncancelled request.
export function createAuthTransport({request=(...args)=>fetch(...args),timeout=15000,now=Date.now}={}){
 let refreshAfter=0;
 // The bundled client treats HTTP 503 as retryable. Never turn a temporary
 // refusal into a successful login or replace an explicit Auth revocation.
 const unavailable=()=>Response.json({message:'Session refresh unavailable'},{status:503});
 return async(input,options={})=>{
  let renewal=false;
  if((options.method||input?.method||'').toUpperCase()==='POST'){
   const url=new URL(input?.url||input,'https://local.invalid');
   renewal=url.pathname==='/auth/v1/token'&&url.searchParams.get('grant_type')==='refresh_token';
  }
  if(renewal&&now()<refreshAfter)return unavailable();
  const controller=new AbortController();
  const upstream=options.signal||(typeof Request!=='undefined'&&input instanceof Request?input.signal:null);
  const cancel=()=>controller.abort(upstream.reason);
  if(upstream?.aborted)cancel();else upstream?.addEventListener('abort',cancel,{once:true});
  const timer=setTimeout(()=>controller.abort(new DOMException('Auth request timed out','TimeoutError')),timeout);
  try{
   const response=await request(input,{...options,signal:controller.signal});
   if(!renewal)return response;
   // Project quota restrictions do not revoke the current refresh token.
   const limited=response.status===429||response.status===402;
   if(limited){
    const retry=response.headers.get('retry-after')?.trim(),at=now();
    const delay=retry&&/^\d+$/.test(retry)?Number(retry)*1000:Date.parse(retry)-at;
    refreshAfter=at+(Number.isFinite(delay)&&delay>0?delay:60000);
   }
   if(limited||response.status===408||response.status>=500||
      (response.ok&&/^text\/html\b/i.test(response.headers.get('content-type')||''))){
    void response.body?.cancel().catch(()=>{});
    return unavailable();
   }
   return response;
  }
  finally{clearTimeout(timer);upstream?.removeEventListener('abort',cancel);}
 };
}

// Keep profile/MFA writes and refresh-token rotation in one queue. The pinned
// SDK otherwise permits a late profile response to restore pre-refresh tokens.
// A busy browser lock is temporary unavailability: never steal it and run two
// session writers at once. Browsers without Web Locks use the SDK process queue.
export function createAuthLock({locks=globalThis.navigator?.locks,TimeoutError=Error,fallbackLock,setTimer=setTimeout,clearTimer=clearTimeout}={}){
 if(!locks?.request)return fallbackLock;
 return async(name,acquireTimeout,fn)=>{
  const controller=new AbortController();let timer;
  const unavailable=()=>new TimeoutError('Account session is busy. Retry later.');
  if(acquireTimeout>0)timer=setTimer(()=>controller.abort(),acquireTimeout);
  try{
   return await locks.request(name,acquireTimeout===0?{mode:'exclusive',ifAvailable:true}:{mode:'exclusive',signal:controller.signal},async lock=>{
    clearTimer(timer);if(!lock)throw unavailable();
    return await fn();
   });
  }catch(error){if(controller.signal.aborted)throw unavailable();throw error;}
  finally{clearTimer(timer);}
 };
}
