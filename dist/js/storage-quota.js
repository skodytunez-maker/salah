// Only disposable derived data belongs here. Never touch prayer calendars,
// downloads, personal records, account data or another app's keys.
function freeCache(storage,target,size){
 const candidates=[];
 for(let i=0;i<storage.length;i++){
  const key=storage.key(i);
  if(!key||key===target)continue;
  if(key.startsWith('salah:weather:')){
   try{
    const value=JSON.parse(storage.getItem(key));
    if(Number.isFinite(value?.fetchedAt)&&Date.now()-value.fetchedAt>2*60*60*1000)candidates.push(key);
   }catch{/* Leave unknown records alone. */}
  }
 }
 // Prefer expired weather. Only discard recomputable verse timings when a
 // non-cache save needs space. Timings are separate from the audio files.
 if(!/^salah:(weather:|quran-duration-v1:)/.test(target)){
  for(let i=0;i<storage.length;i++){
   const key=storage.key(i);
   if(/^salah:quran-duration-v1:.+:\d+$/.test(key))candidates.push(key);
  }
 }
 // A new entry consumes space for its key too. Replacing an entry reuses it.
 const existing=storage.getItem(target);
 const needed=Math.max(1024,Math.min(65536,size+(existing===null?target.length:-existing.length)));
 let freed=0;
 for(const key of candidates){
  const raw=storage.getItem(key);
  if(raw===null)continue;
  storage.removeItem(key);
  freed+=raw.length+key.length;
  if(freed>=needed)break;
 }
 return freed>0;
}

export function storeWithQuotaRetry(storage,key,raw){
 try{storage.setItem(key,raw)}
 catch(error){
  if(error?.name!=='QuotaExceededError'||!freeCache(storage,key,raw.length))throw error;
  storage.setItem(key,raw);
 }
}
