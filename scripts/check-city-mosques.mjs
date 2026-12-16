import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createLandmarkLoader} from '../dist/js/landmarks.js';
import {skyMatteEntry,decodeForegroundAlpha} from '../dist/js/sky-matte.js';
import {createHash} from 'node:crypto';
const weather=await readFile(new URL('../dist/js/weather.js',import.meta.url),'utf8');
const plan=new Function(weather.slice(weather.indexOf('function mosquePhoneFrame'),weather.indexOf('function foregroundRasterBounds'))+';return foregroundPhotoPlan')();
const photo={width:853,height:1844};
for(const [width,height]of [[320,568],[375,667],[393,852],[430,932]]){
 const frame={width,height,wallpaper:'landmark',landmark:'tyumen'};
 const day=plan(photo,frame);
 assert.deepEqual(day,plan(photo,frame,'night'));
 assert.ok(day.ground);
 assert.ok(day.main.top+.84*day.main.height<=Math.min(height*.779,height-164));
 assert.ok(day.main.top+.45*day.main.height>height*.16);
 const omsk=plan(photo,{...frame,landmark:'omsk'});
 assert.ok(omsk.ground);
 assert.ok(omsk.main.top+.88*omsk.main.height<=Math.min(height*.779,height-164));
 assert.ok(omsk.main.left<=0&&omsk.main.left+omsk.main.width>=width);
 assert.ok(day.main.left<=0&&day.main.left+day.main.width>=width);
 assert.equal(plan(photo,{...frame,landmark:'medina'}).ground,false);
 assert.equal(plan(photo,{...frame,width:height,height:width}).ground,false);
}
 // The tower's edges shift a few pixels between the two exposures.
for(const phase of ['day','night']){
 const {entry}=skyMatteEntry('wallpapers/tyumen/'+phase+'-mosque-v1.webp');
 const alpha=decodeForegroundAlpha(entry);
 const at=(x,y)=>alpha[y*entry.width+x];
 assert.equal(at(151,1100),0,phase+' sky at left of minaret');
 assert.equal(at(154,1100),phase==='day'?0:255,phase+' independent minaret edge');
 assert.equal(at(158,1100),255,phase+' left wall');
 assert.equal(at(229,1100),255,phase+' right wall');
 assert.equal(at(234,1100),0,phase+' sky at right of minaret');
 assert.equal(at(135,1019),255,phase+' loudspeaker');
}
const hash = data => createHash('sha256').update(Buffer.from(data)).digest('hex');
for(const [id,latitude,longitude] of [['tyumen',57.15,65.53],['omsk',54.99,73.36]]){
 const cache=new Map(),cacheStorage={open:async()=>({
  match:async key=>cache.get(key)?.clone(),put:async(k,v)=>cache.set(k,v.clone()),keys:async()=>[...cache.keys()].map(url=>({url})),delete:async key=>cache.delete(key.url||key)
 })};
 const fetcher=async url=>{
  const data=await readFile(new URL(url));
  return new Response(data,{headers:{'Content-Type':url.endsWith('json')?'application/json':url.endsWith('.svg')?'image/svg+xml':'image/webp'}});
 };
 const city={latitude,longitude};
 const online=await createLandmarkLoader({fetcher,cacheStorage})(city);
 assert.equal(online.entry.id,id);assert.match(online.entry.landmark,/мечеть/);
 assert.equal(cache.size,4);
 for(const tablet of [true,false]){
  const offline=await createLandmarkLoader({fetcher:async()=>{throw Error('offline')},cacheStorage})(null,{chosen:id,tablet});
  assert.equal(offline.status,'ready');assert.equal(offline.entry.id,id);
  for(const [i,key] of ['day','night','mask'].entries()){
   const file=offline.entry[key];
   assert.ok(file.includes('/'+id+'/')&&file.includes('-mosque-v1.'));
   const bytes=await offline.blobs[i].arrayBuffer();
   assert.equal(hash(bytes),hash(await online.blobs[i].arrayBuffer()));
   if(key!=='mask')assert.equal(hash(bytes),skyMatteEntry(file).entry.sourceSha256);
  }
 }
}
console.log('PASS: Tyumen and Omsk auto/manual selection, cached phone and tablet pairs with matching offline sky mattes');


import {wallpaperLayout} from '../dist/js/wallpaper-layout.js';
import {landmarkAssetSet} from '../dist/js/landmarks.js';
const {cities}=JSON.parse(await readFile(new URL('../dist/wallpapers/catalog.json',import.meta.url)));
for(const id of ['omsk','tyumen']){
 const geometry={...landmarkAssetSet(cities.find(c=>c.id===id),true),width:853,height:1844};
 for(const [width,height] of [[600,960],[768,1024],[1024,768],[1366,1024],[1600,900]]){
   const layout=wallpaperLayout({width,height,wallpaper:'landmark',geometry});
   for(const y of [.65,.855]){
     const sy=layout.top+layout.height*y;
     assert.ok(sy>=0&&sy<=height,'Keep dome and entrance visible on '+width+'x'+height+' '+id);
   }
 }
}
console.log('PASS: mosque tablet crop in both orientations');
