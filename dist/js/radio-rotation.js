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
// The programme clock is shared. Only the server's published durations affect
// slot boundaries. Local buffering, pauses and prayer calls never move them.
export const RADIO_OPENING_MS=4833,RADIO_IDENT_MS=2403;
// One episode closes each complete 24/7 day. The last two columns are
// Arabic and translation durations in ms, from the MP3 frame and padding tags.
export const minuteReadings=[
 [94,5,6095,4425,3834],
 [2,152,159,10356,6611],
 [93,11,6090,5826,2543],
 [55,60,4961,8395,2555],
 [20,8,2356,10042,6417],
 [3,139,432,12790,8094],
 [2,153,160,14498,9043],
 [16,128,2029,12861,4912],
 [29,69,3409,16693,8906],
 [17,53,2082,19469,10382],
 [51,55,4730,9700,4204],
 [14,7,1757,15513,12587],
 [59,24,5150,22865,12303],
 [13,28,1735,18470,7792]
];
export const MINUTE_INTRO_MS=3449;
export function minuteLength(episode){
 const entry=Number.isInteger(episode)&&minuteReadings[episode];
 return entry?MINUTE_INTRO_MS+entry[3]+entry[4]:0;
}
export function radioTimeline(queue,limit=86400000+300000,episode){
 const closeLength=minuteLength(episode);
 const close=limit-closeLength;
 const closing=[];
 if(closeLength){
  const [,,,reading,translation]=minuteReadings[episode];
  let from=close;
  for(const [stage,length] of [MINUTE_INTRO_MS,reading,translation].entries()){
   closing.push({key:'minute',index:0,episode,stage,from,until:from+length});
   from+=length;
  }
 }
 const lengths=queue.map(track=>Math.round(track.duration*1000));
 if(!lengths.length||lengths.some(ms=>!Number.isSafeInteger(ms)||ms<1))throw Error('radio duration');
 const slots=[];
 let end=0,index=0,hour=3600000;
 function add(key,ms){
  slots.push({key,index,from:end,until:end+ms});
  end+=ms;
 }
 add('opening',RADIO_OPENING_MS);
 return seconds=>{
  const ms=Math.round(Math.max(0,seconds)*1000);
  if(!Number.isFinite(ms)||ms>limit)return null;
  if(closeLength&&ms>=close)return closing.find(slot=>ms<slot.until)??null;
  // Extend once per boundary, even across many passes of a short programme.
  while(end<=ms){
   if(end>=hour){
    // Coalesce missed IDs after a multi-hour recitation.
    hour=(Math.floor((end+RADIO_IDENT_MS)/3600000)+1)*3600000;
    add('station',RADIO_IDENT_MS);
   }else{
    add('stream',lengths[index]);
    index=(index+1)%queue.length;
   }
  }
  let lo=0,hi=slots.length-1;
  while(lo<hi){
   const mid=(lo+hi)>>1;
   if(ms<slots[mid].until)hi=mid;else lo=mid+1;
  }
  return slots[lo];
 };
}


