import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createLandmarkLoader} from '../dist/js/landmarks.js';
import {skyMatteEntry,decodeForegroundAlpha} from '../dist/js/sky-matte.js';
import {createHash} from 'node:crypto';
const weather=await readFile(new URL('../dist/js/weather.js',import.meta.url),'utf8');
const plan=new Function(weather.slice(weather.indexOf('function mosquePhoneFrame'),weather.indexOf('function foregroundRasterBounds'))+';return foregroundPhotoPlan')();
const haze=new Function(weather.slice(weather.indexOf('function seaHazeAmount'),weather.indexOf('function paintSeaHaze'))+';return seaHazeAmount')();
const sea='wallpapers/derbent/day-v1.webp';
assert.equal(haze(sea,1,{clouds:1}),1);
assert.equal(haze(sea,0,{clouds:1}),0);
assert.equal(haze(sea,1,{clouds:.2}),0);
assert.equal(haze(sea,1,{clouds:.6}),.5);
assert.equal(haze('wallpapers/madinah/day-v1.webp',1,{clouds:1}),0);
const homeStyle=await readFile(new URL('../dist/home-selected.css',import.meta.url),'utf8');
for(const [,selector,body] of homeStyle.matchAll(/([^{}]+)\{([^{}]*)\}/g)){
 if(selector.includes('data-raised-mosque="tyumen"')&&/\.central-(?:prayer|next|digits)/.test(selector))
  assert.doesNotMatch(body,/(?:^|;)\s*(?:left|right|inset[\w-]*|transform|translate)\s*:/,'Tyumen must use the same center line for the title and countdown');
}
const photo={width:853,height:1844};
for(const [width,height]of [[320,568],[375,667],[393,852],[430,932]]){
 const frame={width,height,wallpaper:'landmark',landmark:'tyumen'};
 const day=plan(photo,frame);
 assert.deepEqual(day,plan(photo,frame,'night'));
 assert.ok(day.ground);
 assert.ok(day.main.top+.84*day.main.height<=Math.min(height*.779,height-164));
 assert.ok(day.main.top+.45*day.main.height>height*.16);
 // At source row 1340 the left and right walls are visible in both exposures.
 const rect=day.main;
 assert.ok(Math.abs(rect.width/rect.height-853/1844)<1e-6);
 for(const [x1,x2] of [[65,739],[62,740]]){
  const left=rect.left+rect.width*x1/853,right=width-(rect.left+rect.width*x2/853);
  assert.ok(Math.abs(left-right)<width*.01&&Math.min(left,right)>0&&right<width*.085);
 }
 assert.ok(rect.left+rect.width*253/853<width*.32,'minaret must leave the clock clear');
 const omsk=plan(photo,{...frame,landmark:'omsk'});
 assert.ok(omsk.ground);
 assert.ok(omsk.main.top+.88*omsk.main.height<=Math.min(height*.779,height-164));
 assert.ok(omsk.main.left<=0&&omsk.main.left+omsk.main.width>=width);
 assert.ok(day.main.left<=0&&day.main.left+day.main.width>=width);
 assert.equal(plan(photo,{...frame,landmark:'madinah'}).ground,false);
 const fortress={...frame,landmark:'khujand'},source={width:851,height:1847};
 const panorama=plan(source,fortress);
 assert.deepEqual(panorama,plan(source,fortress,'night'));
 assert.equal(panorama.panorama,true);
 assert.equal(panorama.main.height,Math.max(height,width*1847/851));
 assert.equal(panorama.main.top,(height-panorama.main.height)/2-2-Math.round(height*.045));
 assert.equal(plan(source,{...fortress,width:height,height:width}).ground,false);
 assert.equal(plan(source,{...fortress,layout:{left:0,top:0,width,height}}).ground,false);
 assert.equal(plan(source,{...fortress,landmark:'derbent'}).ground,false);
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
