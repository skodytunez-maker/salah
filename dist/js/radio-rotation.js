// The generated Quran selection is a complete pass. Keep every surah together,
// including readers whose recordings come in multiple verse files.
export function makeRotation(readings, vocals){
 const out=[];
 if(!readings.length)return vocals.slice();
 const breaks=Math.min(vocals.length,Math.max(1,Math.floor(readings.length/3)));
 let j=0;
 for(let i=0;i<readings.length;i++){
  out.push(readings[i]);
  if(j<breaks&&i+1===Math.min(3,readings.length)+Math.floor(j*readings.length/breaks))out.push(vocals[j++]);
 }
 return out;
}

// Prefer a complete recording. A vocal can bridge a longer gap and resume
// after an announcement, but don't play a few seconds just to interrupt it.
export function fitTrack(queue,index,seconds){
 if(!Number.isFinite(seconds))return index<queue.length?index:-1;
 let filler=-1;
 for(let i=index;i<queue.length;i++){
  const item=queue[i];
  const budget=item.kind==='quran'?8+2*(item.urls?.length||1):3;
  if(Number.isFinite(item.duration)&&item.duration>0&&item.duration+budget<=seconds)return i;
  if(item.kind!=='quran'&&seconds>=30&&filler<0)filler=i;
 }
 return filler;
}

