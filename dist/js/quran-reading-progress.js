import{read,write}from './storage.js';
import{validPosition}from './quran-data.js';
export const READING_POSITIONS_KEY='quran-reading-positions';
export function readingPositions(index,storage={read},unreadable={}){
 const stored=storage.read(READING_POSITIONS_KEY,{},null),positions={};
 if(stored===null)return unreadable;
 if(stored&&typeof stored==='object'&&!Array.isArray(stored))for(const [key,ayah]of Object.entries(stored))if(/^[1-9]\d{0,2}$/.test(key)&&validPosition(index,{surah:Number(key),ayah}))positions[key]=ayah;
 return positions;
}
export function readReadingPosition(index,surah=null,storage={read}){
 const last=storage.read('quran-last-position',null),validLast=validPosition(index,last)?{surah:last.surah,ayah:last.ayah}:null;
 if(surah===null)return validLast;
 if(!Number.isInteger(surah)||surah<1||surah>114)return null;
 const ayah=readingPositions(index,storage)[surah];return ayah?{surah,ayah}:validLast?.surah===surah?validLast:null;
}
export function saveReadingPosition(index,position,storage={read,write}){
 if(!validPosition(index,position))return false;
 // A denied or malformed read must never become an empty overwrite.
 const positions=readingPositions(index,storage,null),unreadable=Symbol();
 const legacy=storage.read('quran-last-position',null,unreadable);
 if(!positions||legacy===unreadable)return false;
 const next={surah:position.surah,ayah:position.ayah};
 if(validPosition(index,legacy)&&!positions[legacy.surah])positions[legacy.surah]=legacy.ayah;
 positions[next.surah]=next.ayah;
 // Preserve a legacy-only position until its per-surah copy has been saved.
 return storage.write(READING_POSITIONS_KEY,positions)&&storage.write('quran-last-position',next);
}

// A visible checkpoint is separate from completed coverage. Count each section
// only after it has actually been on screen. Never extrapolate between pages.
export function mountPageCoverage(shell,{surah=null,page=null,edition,canTrack,win=window,doc=document}){
 const paper=page!==null;
 const nodes=paper?[shell]:Array.from(shell.querySelectorAll('.quran-verse'));
 const visible=new Set(),samples=new Map();
 let interval=null,disposed=false,lastPage=null,candidate=null;
 function reset(){samples.clear();lastPage=candidate=null;}
 function pause(){if(interval!==null)win.clearInterval(interval);interval=null;}
 function resume(){
  pause();candidate=null;if(!disposed&&!doc.hidden&&visible.size)interval=win.setInterval(sample,1000);
 }
 function sample(){
  if(disposed||doc.hidden||!shell.isConnected||!canTrack()||doc.querySelector('dialog[open],.mushaf-options[open],.quran-reading-options[open]')){candidate=null;return;}
  const top=Math.max(0,doc.querySelector(paper?'.mushaf-top':'.quran-reader-top')?.getBoundingClientRect().bottom||0);
  const bottom=Math.min(win.innerHeight,doc.querySelector('.quran-global-player:not([hidden])')?.getBoundingClientRect().top??win.innerHeight);
  const line=top+Math.min(40,(bottom-top)*.2);
  let first=Infinity,current=null;
  for(const node of visible){
   const rect=node.getBoundingClientRect();
   if(rect.height<=0||rect.bottom<=top||rect.top>=bottom)continue;
   const verse=paper?null:surah.verses[Number(node.dataset.ayah)-1];
   if(!paper&&!verse)continue;
   if(!paper&&rect.bottom>line&&rect.top<first){first=rect.top;current=verse.page;}
   const state=samples.get(node)||{ticks:0,mask:0};
   if(state.done)continue;
   let mask=0;
   for(let i=0;i<5;i++){
    const y=rect.top+(i+.5)*rect.height/5;
    if(y>=top&&y<=bottom)mask|=1<<i;
   }
   if(!mask)continue;
   state.mask|=mask;state.ticks++;samples.set(node,state);
   const seconds=paper?15:Math.min(25,Math.max(4,Math.ceil(verse.arabic.trim().split(/\s+/).length/2)));
   if(state.mask!==31||state.ticks<seconds)continue;
   state.done=true;
   const detail={page:paper?page:verse.page,edition:edition(),...(paper?{wholePage:true}:{surah:surah.number,ayah:verse.ayah,coverageOnly:true})};
   win.dispatchEvent(new win.CustomEvent('salah:reading-checkpoint',{detail}));
  }
  // Keep the reading line independent of other short verses lower on screen.
  if(current&&current===candidate&&current!==lastPage){
   lastPage=current;
   win.dispatchEvent(new win.CustomEvent('salah:reading-checkpoint',{detail:{page:current,edition:edition()}}));
  }
  candidate=current;
 }
 const observer=win.IntersectionObserver?new win.IntersectionObserver(entries=>{
  if(disposed)return;
  for(const entry of entries)if(entry.isIntersecting)visible.add(entry.target);else visible.delete(entry.target);
  if(!visible.size)pause();else if(interval===null)resume();
 }):null;
 for(const node of nodes)if(observer)observer.observe(node);else visible.add(node);
 if(!observer)resume();
 doc.addEventListener('visibilitychange',resume);win.addEventListener('salah:account-context-ready',reset);
 return ()=>{disposed=true;pause();observer?.disconnect();doc.removeEventListener('visibilitychange',resume);win.removeEventListener('salah:account-context-ready',reset);};
}

// Observe the verse at the reading line, including long ayat and fast scrolling.
// Restore the requested anchor through font reflow until the reader interacts.
export function mountReadingProgress(shell,{initialAyah,onPosition,onFlush,canTrack=()=>true,win=window,doc=document}){
 const verses=[...shell.querySelectorAll('.quran-verse')],byAyah=new Map(verses.map(e=>[Number(e.dataset.ayah),e]));
 let disposed=false,restoring=true,navigating=false,anchor=initialAyah,last=initialAyah,frame=null;
 const report=ayah=>{if(ayah!==last){last=ayah;onPosition(ayah);}};
 function capture(){
  if(disposed||navigating||!shell.isConnected||!canTrack())return;
  if(restoring){report(anchor);return;}
  const header=shell.querySelector('.quran-reader-top'),line=Math.min(win.innerHeight*.45,Math.max(96,(header?.getBoundingClientRect().bottom||0)+20)),bottom=win.innerHeight-80;
  let below=null,final=null;
  for(const verse of verses){const rect=verse.getBoundingClientRect();if(rect.height<=0)continue;final=verse;if(rect.top<=line&&rect.bottom>line){report(Number(verse.dataset.ayah));return;}if(!below&&rect.top>line&&rect.top<bottom)below=verse;}
  if(below)report(Number(below.dataset.ayah));else if(final&&final.getBoundingClientRect().bottom<=line)report(Number(final.dataset.ayah));
 }
 function schedule(){if(disposed||frame!==null)return;frame=win.requestAnimationFrame(()=>{frame=null;capture();});}
 function restore(){if(!disposed&&restoring&&canTrack()&&shell.isConnected&&anchor>1)byAyah.get(anchor)?.scrollIntoView({block:'start',behavior:'instant'});}
 function layout(){if(restoring)restore();else schedule();}
 function interact(event){if(!shell.contains(event.target)&&!(event.type==='keydown'&&(event.target===doc.body||event.target===doc.documentElement)))return;if(event.type==='keydown'&&!['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key))return;if(event.type==='keydown'&&event.target?.closest?.('a,button,input,select,textarea,[contenteditable]'))return;navigating=false;restoring=false;schedule();}
 function flush(){if(frame!==null){win.cancelAnimationFrame(frame);frame=null;}capture();onFlush();}
 function navigate(event){if(event.type==='keydown'&&event.key!=='Enter')return;const link=event.target?.closest?.('a[href]');if(!link?.getAttribute('href')?.startsWith('#'))return;if(event.type==='pointerdown')flush();else onFlush();navigating=true;}
 function visibility(){if(doc.hidden)flush();else layout();}
 win.addEventListener('scroll',schedule,{passive:true});win.addEventListener('resize',layout);win.addEventListener('pagehide',flush);
 doc.addEventListener('pointerdown',navigate,{capture:true,passive:true});doc.addEventListener('keydown',navigate,true);
 for(const name of ['wheel','touchmove','keydown'])doc.addEventListener(name,interact,{capture:true,passive:true});doc.addEventListener('visibilitychange',visibility);
 const Resize=win.ResizeObserver,resize=Resize?new Resize(layout):null;resize?.observe(shell.querySelector('.quran-verses')||shell);
 restore();
 return{follow(ayah){if(byAyah.has(ayah)){anchor=ayah;last=ayah;}},dispose(){if(disposed)return;flush();disposed=true;if(frame!==null)win.cancelAnimationFrame(frame);resize?.disconnect();win.removeEventListener('scroll',schedule);win.removeEventListener('resize',layout);win.removeEventListener('pagehide',flush);for(const name of ['wheel','touchmove','keydown'])doc.removeEventListener(name,interact,true);doc.removeEventListener('pointerdown',navigate,true);doc.removeEventListener('keydown',navigate,true);doc.removeEventListener('visibilitychange',visibility);}};
}
