// The portal publishes one embed per language. Only IDs and dates cross this boundary.
const portals={
 makkah:['https://services.prh.gov.sa/ar/khotab_makka.php?mode=makkah','المسجد الحرام'],
 madinah:['https://services.prh.gov.sa/ar/khotab_madina.php?mode=madina','المسجد النبوي']
};
const languages={
 ru:'ru',en:'en',fr:'fr',lt:'lt',ard:'ur',ben:'bn',trk:'tr',chi:'zh',far:'fa',mal:'ms',hos:'ha',ind:'id',amh:'am',es:'es',bsh:'ps',tml:'ta',
 az:'az',tg:'tg',uz:'uz',kk:'kk',de:'de',ar:'ar'
};
export function extractSermons(mosque,html){
 const heading=html.match(/<h1\b[^>]*>([^<]*)<\/h1>/i)?.[1]?.replace(/\s+/g,' ');
 if(!Object.hasOwn(portals,mosque)||!heading?.includes(portals[mosque][1]))throw Error('wrong mosque');
 const rows=new Map();
 for(const [,attributes,body] of html.matchAll(/<div\b([^>]*\bclass=["'][^"']*\bBlkVid\b[^"']*["'][^>]*)>([\s\S]*?)<\/div>/gi)){
  const key=attributes.match(/\bid=["']([a-z]{2,3})["']/)?.[1];
  if(!Object.hasOwn(languages,key))continue;
  const lang=languages[key],date=body.match(/<h2\b[^>]*>[^<]*?\b(14\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|30))\s*<\/h2>/i)?.[1];
  const video=body.match(/<iframe\s+[^>]*?\bsrc=["']https:\/\/www\.youtube(?:-nocookie)?\.com\/embed\/([a-zA-Z0-9_-]{11})(?:\?[^"']*)?["']/i)?.[1];
  if(video&&date&&(!rows.has(lang)||rows.get(lang).date<date))rows.set(lang,{lang,date,video});
 }
 if(!rows.size)throw Error('missing entries');
 return [...rows.values()];
}
async function readPortal(response){
 if(!response.ok||!response.body)throw Error('portal unavailable');
 const reader=response.body.getReader(),decoder=new TextDecoder();
 let html='',bytes=0;
 for(;;){
  const {done,value}=await reader.read();
  if(done)return html+decoder.decode();
  if((bytes+=value.length)>300000){await reader.cancel();throw Error('portal too large');}
  html+=decoder.decode(value,{stream:true});
 }
}
export function makeHandler({request=fetch,now=Date.now}={}){
 const cache=new Map(),pending=new Map();
 async function load(mosque){
  const res=await request(portals[mosque][0],{redirect:'error',signal:AbortSignal.timeout(6000),headers:{Accept:'text/html'}});
  const rows=extractSermons(mosque,await readPortal(res));
  const result={mosque,checked:now(),rows};
  cache.set(mosque,result);return result;
 }
 return async req=>{
  const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Allow-Headers':'apikey, authorization, x-client-info','Cache-Control':'no-store'};
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  const mosque=new URL(req.url).searchParams.get('mosque');
  if(req.method!=='GET'||!Object.hasOwn(portals,mosque))return Response.json({error:'request'},{status:400,headers});
  try{
   let result=cache.get(mosque);
   if(!result||now()-result.checked>=45000){
    if(!pending.has(mosque))pending.set(mosque,load(mosque).finally(()=>pending.delete(mosque)));
    result=await pending.get(mosque);
   }
   return Response.json(result,{headers});
  }catch{return Response.json({error:'unavailable'},{status:503,headers});}
 };
}
