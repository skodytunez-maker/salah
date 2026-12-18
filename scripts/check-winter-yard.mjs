import assert from 'node:assert/strict';
import {paintSurface} from '../dist/js/weather-surface.js';

// Inspect the generated RGBA layer before the browser scales it to the photo.
function makeCanvas(){
 const canvas={width:853,height:1844,ownerDocument:{createElement:makeCanvas}};
 const ctx={canvas,createImageData:(width,height)=>({data:new Uint8ClampedArray(width*height*4)}),
  getImageData:(x,y,w,h)=>ctx.createImageData(w,h),clearRect(){},
  putImageData:image=>{canvas.image=image;canvas.writes=(canvas.writes||0)+1;},
  drawImage:(layer,x,y)=>{canvas.layer=layer;canvas.top=Math.round(y);}};
 canvas.getContext=()=>ctx;
 return canvas;
}
for(const city of ['tyumen','omsk']){
 const canvas=makeCanvas(),base=city==='omsk'?1615:1518;
 const render=(day,depth,diffuse=0)=>paintSurface(canvas,'/wallpapers/'+city+'/day-mosque-v1.webp',
  {main:{left:0,top:0,width:853,height:1844}},{left:0,top:0,scaleX:1,scaleY:1},day,{snow:0,water:0,depth,diffuse});
 render(1,0);assert.equal(canvas.layer,undefined);
 render(1,.08);
 const at=(x,y,ch=3)=>canvas.layer.image.data[4*((y-canvas.top)*853+x)+ch];
 const edge=x=>{let y=base-59;while(y<base+50&&at(x,y)<128)y++;return y;};
 assert.ok(edge(64)<base-4&&edge(787)<base-4);
 assert.ok(edge(420)>=base,'Entrance remains clear');
 for(let y=base+24;y<1844;y+=9)for(let x=0;x<853;x+=5)assert.equal(at(x,y),255,'Full cover');
 const original=canvas.layer.image.data.slice();
 render(1,.08);assert.equal(canvas.layer.writes,1);
 render(0,.08);assert.ok(at(420,base+50,0)<140);
 for(let i=3;i<original.length;i+=4)assert.equal(canvas.layer.image.data[i],original[i],'Same silhouette in both exposures');
 render(.35,.012);assert.ok(at(420,base+100)<120);
 render(1,.08);assert.deepEqual(canvas.layer.image.data,original,'No shimmer on re-render');
 // The same relief under diffuse daylight should have softer shadows,
 // with no movement of the drifts or change in coverage.
 const clear=canvas.layer.image.data.slice();
 const contrast=()=>{
  let hi=0,lo=255,total=0,n=0;
  for(let y=base+32;y<base+139;y++)for(let x=45;x<806;x+=5){
   const value=at(x,y,0);
   hi=Math.max(hi,value);lo=Math.min(lo,value);total+=value;n++;
  }
  return {range:hi-lo,mean:total/n};
 };
 const sun=contrast();
 render(1,.08,1);const grey=contrast();
 assert.ok(grey.range<sun.range,city+' shadow contrast under clouds');
 assert.ok(Math.abs(grey.mean-sun.mean)<9,'Snow remains light');
 const diffuse=canvas.layer.image.data;
 let changed=0;
 for(let i=3;i<clear.length;i+=4){
  assert.equal(diffuse[i],clear[i]);
  if(i<4*60*853&&diffuse[i-3]!==clear[i-3])changed++;
 }
 assert.ok(changed>200,'Drifts respond to cloud cover');
 const draws=canvas.layer.writes;
 render(1,.08,1);assert.equal(canvas.layer.writes,draws);
 render(0,.08,1);const lamps=canvas.layer.image.data.slice();
 render(0,.08,0);assert.deepEqual(canvas.layer.image.data,lamps,'Cloud cover must not alter artificial lights at night');
 console.log(city,'clear',sun,'diffuse',grey);
}
console.log('PASS winter courtyards, accumulation, full cover, light, stable relief and reuse');
