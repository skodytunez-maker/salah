import{canonicalAccountLocation}from './account-location.js';
import{MUSHAF_PAGES}from './quran-mushaf-pages.js';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function readingContext(value,now=Date.now()){
 if(!value||!Number.isInteger(value.page)||value.page<1||value.page>604||!['madani','tajweed'].includes(value.edition)||typeof value.observedAt!=='string')return null;
 const time=Date.parse(value.observedAt);if(!Number.isFinite(time)||time<0||time>now+300000)return null;
 return{page:value.page,edition:value.edition,observedAt:new Date(time).toISOString()};
}
// A checkpoint belongs to the account viewing a successfully rendered page.
// Never backfill another account's or an anonymous device's local bookmark.
export function createReadingContext({storage,now=()=>Date.now()}={}){
 let account=null,memory=new Map();const key=id=>'salah:reading-context-v1:'+id;
 // Only the aggregate leaves this device. Keep incomplete page coverage local.
 const coverage=new Map(),progressKey=id=>'salah:reading-coverage-v1:'+id;
 function pages(id){
  if(!coverage.has(id)){
   const saved={};
   try{
    const raw=JSON.parse(storage.getItem(progressKey(id)));
    for(const [k,v]of Object.entries(raw||{})){
     if(!/^[1-9]\d{0,2}$/.test(k)||Number(k)>604)continue;
     if(v===true||typeof v==='string'&&/^[01]{1,100}$/.test(v))saved[k]=v;
    }
   }catch{}
   coverage.set(id,saved);
  }
  return coverage.get(id);
 }
 function cover(id,{page,wholePage,surah,ayah}){
  const saved=pages(id);if(saved[page]===true)return;
  if(wholePage===true)saved[page]=true;
  else{
   const ranges=MUSHAF_PAGES[page-1];let size=0,offset=-1;
   for(const [chapter,start,end]of ranges){
    if(chapter===surah&&Number.isInteger(ayah)&&ayah>=start&&ayah<=end)offset=size+ayah-start;
    size+=end-start+1;
   }
   if(offset<0)return;
   const bits=saved[page]?.length===size?saved[page]:'0'.repeat(size);
   if(bits[offset]==='1')return;
   const next=bits.slice(0,offset)+'1'+bits.slice(offset+1);
   saved[page]=next.includes('0')?next:true;
  }
  try{storage.setItem(progressKey(id),JSON.stringify(saved));}catch{}
 }
 function checkpoint(id){
  const value=load(id);if(!value)return null;
  const count=Object.values(pages(id)).filter(v=>v===true).length;
  return count?{...value,pagesRead:count}:value;
 }
 const load=id=>{if(!UUID.test(id||''))return null;if(memory.has(id))return memory.get(id);try{return readingContext(JSON.parse(storage.getItem(key(id))),now());}catch{return null;}};
 return{
  activate(id){account=UUID.test(id||'')?id:null;},
  record(value){if(!account)return false;const next=readingContext({...value,observedAt:new Date(now()).toISOString()},now());if(!next)return false;
   if(value.wholePage===true||value.ayah!==undefined)cover(account,value);
   if(value.coverageOnly===true)return true;
   memory.set(account,next);try{storage.setItem(key(account),JSON.stringify(next));}catch{}return true;},
  snapshot(city,id=account,country=null){const name=typeof city==='string'?city.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,160):'';const nation=name&&typeof country==='string'?country.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,160):'';const resolved=canonicalAccountLocation(name,nation);return{city:resolved.city,reading:checkpoint(id),...(resolved.country?{country:resolved.country}:{})};}
 };
}
