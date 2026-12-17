import {precipitationField,sceneWind} from '../dist/js/precipitation.js';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const source=await readFile(new URL('../dist/js/weather.js',import.meta.url),'utf8');
const clip=(a,b)=>{const start=source.indexOf(a),end=source.indexOf(b,start);assert.ok(start>=0&&end>start);return source.slice(start,end)};
const rainCourt=vm.runInNewContext(clip('function rainCourt(','function layoutScene(')+';rainCourt');
const portrait={width:853,height:1844},wide={width:1536,height:1024};
for(const id of ['madinah','makkah']){
 for(const [w,h] of [[320,568],[390,844],[402,874],[430,932]]){
  const c=rainCourt(id,portrait,null,w,h);
  const floor=h/2+Math.max(h,w*1844/853)*(id==='madinah' ? .19 : .20);
  assert.ok(c.edge>=floor-.01&&c.edge+c.room<=h*.96+.01);
 }
 const tablet=rainCourt(id,wide,{height:1024,top:0},768,1024);
 assert.ok(tablet.edge>=1024*.88&&tablet.edge+tablet.room<=1024*.96);
 assert.equal(rainCourt(id,portrait,{height:1844,top:-722},853,400),null);
}
assert.equal(rainCourt('tyumen',portrait,null,402,874),null);
assert.equal(rainCourt('madinah',null,null,402,874),null);
for(const [id,floor] of [['tyumen',.84],['omsk',.886]]){
 const main={height:991,top:-151};
 const raised=rainCourt(id,portrait,null,402,874,{main,ground:true});
 assert.ok(raised.edge>=main.top+floor*main.height&&raised.edge+raised.room<=874*.96+.001);
 assert.equal(rainCourt(id,wide,null,1024,728,{main}),null);
}
const court=rainCourt('madinah',portrait,null,402,874);
const vector=(deg,lat=57,speed=3)=>sceneWind({wind_speed_10m:speed,wind_direction_10m:deg},lat);
assert.ok(vector(225).x<0&&vector(225).z<0);
assert.ok(vector(225,-12).x>0&&vector(225,-12).z>0);
assert.ok(vector(0).z>0&&vector(180).z<0&&vector(90).x>0&&vector(270).x<0);
for(const value of [undefined,null,361,-1,NaN])assert.deepEqual(vector(value),{x:0,z:0});
assert.deepEqual(vector(225,57,0),{x:0,z:0});
let seed=429;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const field=precipitationField(402,874,court,random);
function inspect(...args){assert.ok(args.every(Number.isFinite))}
const ctx={beginPath(){},arc:inspect,ellipse:inspect,stroke(){},fill(){},lineTo:inspect,moveTo:inspect,scale:inspect,clearRect:inspect};
const target={rain:.7,snow:0,wind:vector(225),day:0};
let drops=0,rings=0;const sites=new Set();
for(let i=0;i<420;i++){
 field.draw(ctx,1/60,target);
 for(const p of field.rain)if(p.age>=0&&p.age<1/60){
  assert.ok(p.y>=court.edge&&p.y<=court.edge+court.room&&p.y===p.yEnd);
  assert.ok(p.spray.length>=1&&p.spray.every(b=>2*b.up/9.81<.20));
  sites.add(Math.round(p.x));drops++;if(p.ring)rings++;
 }
}
assert.ok(drops>100&&rings>0&&rings<drops&&sites.size>70);
const snow={rain:0,snow:.65,wind:vector(225),day:0};
for(let i=0;i<200;i++)field.draw(ctx,1/60,snow);
assert.equal(field.rain.length,0);
assert.ok(field.snow.length>=60&&new Set(field.snow.map(p=>p.speed)).size===field.snow.length);
function drift(){
 const at=field.snow.map(p=>p.x);field.draw(ctx,1/60,snow);
 return field.snow.map((p,i)=>p.x-at[i]).filter(dx=>Math.abs(dx)<20).reduce((a,b)=>a+b,0);
}
assert.ok(drift()<0);snow.wind=vector(45);
assert.ok(drift()<0,'Wind cannot reverse in one frame');
for(let i=0;i<360;i++)field.draw(ctx,1/60,snow);
assert.ok(drift()>0);
for(let i=0;i<180;i++)field.draw(ctx,1/60,{...snow,snow:0});
assert.equal(field.snow.length,0);
let removed=0,appended=0,hidden=false,lost=false,now=0;
const effect={dataset:{},append(){appended++}};
let enabled=true;
const env={skyForeground:null,precipitationField,sceneWind,liveSkyActive:()=>enabled,settings:{city:{latitude:57},weatherAnimation:true},skyPageHidden:false,
 window:{devicePixelRatio:3,matchMedia:()=>({matches:false})},performance:{now:()=>now},weatherPreview:null,
 document:{body:{classList:{contains:()=>true}},get hidden(){return hidden}},
 createSkyCanvas:(width,height)=>({width,height,style:{},setAttribute(){},getContext:()=>({...ctx,isContextLost:()=>lost}),remove(){removed++}}),
 skyProjectionContext:{width:402,height:874,geometry:portrait},rainCourt};
vm.runInNewContext(clip('let precipitation=null','function sampleSkyWeather(')+clip('function precipitationActive(','function smoothPreview(')+';this.state=()=>precipitation',env);
const tick=()=>env.updatePrecipitation(effect,{dataset:{landmarkCity:'madinah'}},true,'rain',{precipitation:.7},{wind_speed_10m:3,wind_direction_10m:225},0);
tick();tick();assert.ok(env.precipitationActive());assert.equal(appended,1);
assert.ok(env.state().canvas.width*env.state().canvas.height<1002500);
assert.ok(env.state().target.wind.x<0);
hidden=true;assert.equal(env.precipitationActive(),false);assert.equal(removed,1);
hidden=false;tick();env.settings.motion=true;assert.equal(env.precipitationActive(),false);
env.settings.motion=false;tick();enabled=false;assert.equal(env.precipitationActive(),false);
tick();assert.equal(env.state(),null);
enabled=true;lost=true;tick();assert.equal(env.state(),null);assert.equal(effect.dataset.particles,undefined);
console.log('PASS: independent snow, wind, pavement, gradual reversal, transitions, canvas fallback and lifecycle',drops,'contacts',rings,'ripples');
