import assert from 'node:assert/strict';
import {readFile}from 'node:fs/promises';
import vm from 'node:vm';
import {Window}from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {layoutSkyObjects}from '../dist/js/sky-ui-layout.js';
import {skyGeometry,skyObjects,skyProjectionFrame,projectSkyObjects,moonAppearance}from '../dist/js/wallpapers.js';
const sample=Object.freeze({sunX:50,sunY:30,sun:1,moonX:42,moonY:45,moon:.42,horizonY:56,phase:.25});
for(const obstacles of [[],[{left:0,top:0,right:393,bottom:853}],[{left:100,top:100,right:320,bottom:700}]])assert.equal(layoutSkyObjects(sample,{frame:{left:0,top:0,width:393,height:853},viewport:{width:393,height:853},obstacles}),sample,'UI layouts may cover discs but cannot alter their coordinates/visibility');
const source=await readFile(new URL('../dist/js/weather.js',import.meta.url),'utf8'),start=source.indexOf('function paintSky('),end=source.indexOf('function skyNeedsAnimation()',start);assert.ok(start>=0&&end>start);const paintSource=source.slice(start,end);assert.doesNotMatch(paintSource,/getBoundingClientRect|querySelectorAll|layoutSkyObjects/,'Sky painting must not read UI geometry');
const moonPaint=source.slice(source.indexOf('function paintMoon('),source.indexOf('function paintSceneLight('));
const moonStyle=new Map();
let fraction=0;
const moonContext=vm.createContext({moonPaintKey:null,settings:{city:{}},moonAppearance:()=>({fraction,rotation:15,textureRotation:20}),moonPhasePath:String});
vm.runInContext(moonPaint,moonContext);
const moonTarget={querySelector:()=>null,style:{setProperty:(key,value)=>moonStyle.set(key,Number(value))},dataset:{}};
moonContext.paintMoon(moonTarget,0);assert.equal(moonStyle.get('--sky-moon-glow'),0);
fraction=.5;moonContext.paintMoon(moonTarget,60000);assert.ok(moonStyle.get('--sky-moon-glow')>0&&moonStyle.get('--sky-moon-glow')<.1);
fraction=1;moonContext.paintMoon(moonTarget,120000);assert.equal(moonStyle.get('--sky-moon-glow'),1);
const glowCSS=await readFile(new URL('../dist/day-night.css',import.meta.url),'utf8');
assert.match(glowCSS,/#home-scene\[data-live-sky="on"\] \.scene-moon::before\{[^}]*radial-gradient[^}]*--scene-day[^}]*--scene-direct-light/);
const w=new Window({url:'https://fixture.invalid/#home'}),doc=w.document;doc.body.className='home-page';doc.body.innerHTML='<div id="home-scene"></div><div class="app-home-top">SALAH</div><div class="central-prayer timetable"><output id="countdown" tabindex="0">00:21:41</output></div><div class="quran-global-player"></div>';const scene=doc.getElementById('home-scene'),table=doc.querySelector('.central-prayer'),timer=doc.getElementById('countdown');timer.focus();for(const node of doc.querySelectorAll('.app-home-top,.central-prayer,.quran-global-player'))node.getBoundingClientRect=()=>{throw Error('No UI-derived celestial displacement');};
const city={latitude:57.153,longitude:65.5343};let renders=0,foundSun=false,foundMoon=false;
for(const viewport of [{width:393,height:853},{width:844,height:390},{width:768,height:1024}])for(const stamp of ['2026-11-17T12:53:00Z','2026-11-19T06:00:00Z']){
 const instant=Date.parse(stamp),raw=skyObjects(instant,null,'auto',null,city),appearance=moonAppearance(instant,city),projectionContext={...viewport,wallpaper:'landmark',landmark:'al-aqsa'},projected=projectSkyObjects(raw,projectionContext);foundSun ||=raw.sun>0;foundMoon ||=raw.moon>0;
 const ctx=vm.createContext({liveSkyActive:()=>true,document:doc,window:w,settings:{wallpaper:'landmark',landmarkCity:'al-aqsa',backgroundMode:'auto',city},skyProjectionContext:projectionContext,skyProjectionPlane:skyProjectionFrame(projectionContext),skyProjectionKey:'fixture',projectSkyObjects,layoutSkyObjects:()=>{throw Error('No obsolete UI solver');},landmarkEntry:{id:'al-aqsa'},lastSkySample:null,lastSkyStamp:null,skyProjected:null,previousSkyContext:null,previousSkyTime:null,previousSky:null,previewOverride:null,previewStarted:null,lastSkyHorizon:58,renderUnifiedSky:()=>renders++});vm.runInContext(paintSource,ctx);
 ctx.paintSky(scene,raw,instant,false);
 const portrait=viewport.width<600&&viewport.height>viewport.width;
 const offset=parseFloat(scene.style.getPropertyValue('--sky-sun-offset'));
 assert.equal(ctx.skyProjected.sunLift,portrait?.07*viewport.height-offset:0);
 if(!portrait)assert.equal(offset,0);
 if(portrait){
  ctx.skyProjectionContext={width:390,height:844,wallpaper:'mosque'};
  ctx.skyProjectionPlane=skyProjectionFrame(ctx.skyProjectionContext);
  const winter=Date.parse('2026-12-15T07:09:00Z');
  ctx.paintSky(scene,skyObjects(winter,null,'auto',null,city),winter,false);
  const center=ctx.skyProjected.sunY-100*ctx.skyProjected.sunLift/844;
  assert.ok(center>34&&center<36,'Tyumen low winter sun clears the focus countdown');
  ctx.skyProjectionContext={width:390,height:844,wallpaper:'landmark',landmark:'madinah'};
  ctx.skyProjectionPlane=skyProjectionFrame(ctx.skyProjectionContext);
  const later=Date.parse('2026-12-15T07:29:00Z');
  ctx.paintSky(scene,skyObjects(later,null,'auto',null,city),later,false);
  const medina=ctx.skyProjected.sunY-100*ctx.skyProjected.sunLift/844;
  assert.ok(medina>34&&medina<36.5,'12:29 in Tyumen on the Medina photo clears the next prayer label');
  ctx.skyProjectionContext={width:393,height:852,wallpaper:'landmark',landmark:'tyumen'};
  ctx.skyProjectionPlane=skyProjectionFrame(ctx.skyProjectionContext);
  const sunset=Date.parse('2026-12-16T16:05:00+05:00');
  const actual=skyObjects(sunset,null,'auto',null,city);
  ctx.paintSky(scene,actual,sunset,false);
  const y=ctx.skyProjectionPlane.top+ctx.skyProjected.moonY*.01*ctx.skyProjectionPlane.height-ctx.skyProjected.moonLift;
  assert.ok(y>110&&y<191,'Tyumen Moon clears both the timer and the title');
  assert.equal(ctx.skyProjected.moon,actual.moon);
  assert.equal(ctx.skyProjected.moonLift,.07*852-parseFloat(scene.style.getPropertyValue('--sky-moon-offset')));
  // Tyumen, winter, 13:22 local. Verify the displayed center, not just the raw projection.
  for(const [width,height] of [[393,852],[402,874],[430,932],[440,956]]){
   const frame={width,height,wallpaper:'landmark',landmark:'tyumen',geometry:{width:853,height:1844}};
   const plane=skyProjectionFrame(frame);
   ctx.skyProjectionContext=frame;ctx.skyProjectionPlane=plane;
   const at=Date.parse('2026-12-24T13:22:00+05:00');
   const sample=skyObjects(at,null,'auto',null,city);
   ctx.paintSky(scene,sample,at,false);
   const screenY=body=>(plane.top+plane.height*ctx.skyProjected[body+'Y']/100-ctx.skyProjected[body+'Lift'])/height;
   const solarCenter=screenY('sun');
   assert.ok(solarCenter>.365&&solarCenter<.405,'Tyumen winter Sun should be between the activity row and the prayer label. Got '+solarCenter);
   const projected=projectSkyObjects(sample,frame);
   assert.equal(ctx.skyProjected.sunX,projected.sunX);
   assert.equal(ctx.skyProjected.sunY,projected.sunY);
   assert.equal(ctx.skyProjected.sun,sample.sun);
   const commonLift=Math.min(72,Math.max(24,.07*height));
   for(const body of ['sun','moon']){
    const cssOffset=parseFloat(scene.style.getPropertyValue('--sky-'+body+'-offset'));
    assert.ok(Math.abs(ctx.skyProjected[body+'Lift']-(commonLift-cssOffset))<1e-8,'Cloud sampling follows the visible disc');
   }
   let previous=1;
   for(let i=0;i<=90;i++){
    const y=skyGeometry.horizon/skyGeometry.height*100-i*50/90;
    ctx.paintSky(scene,{...sample,sunY:y,moonY:y},at,false);
    assert.ok(Math.abs(screenY('sun')-screenY('moon'))<1e-8,'Equal elevations share an arc');
    assert.ok(screenY('sun')<previous,'Ascending arc remains continuous and strictly monotone');
    previous=screenY('sun');
   }
  }
  ctx.skyProjectionContext=projectionContext;
  ctx.skyProjectionPlane=skyProjectionFrame(projectionContext);
 }
 for(const mode of ['timetable','focus','transparent-timetable','opaque-timetable']){table.className='central-prayer '+(mode==='focus'?'focus':'timetable');table.style.background=mode==='transparent-timetable'?'transparent':'#101c2d';doc.documentElement.dataset.glassMode=mode==='transparent-timetable'?'on':'off';ctx.paintSky(scene,raw,instant);for(const key of ['sunX','sunY','sun','moonX','moonY','moon']){assert.equal(ctx.skyProjected[key],projected[key],key+' remains the projected astronomical value in '+mode);assert.equal(Number(scene.style.getPropertyValue('--sky-'+key)),projected[key]);}assert.equal(ctx.skyProjected.horizonY,projected.horizonY);assert.equal(moonAppearance(instant,city).fraction,appearance.fraction);assert.equal(doc.activeElement,timer);assert.equal(timer.textContent,'00:21:41');}
}
assert.equal(foundSun,true);assert.equal(foundMoon,true);assert.equal(renders,24);await w.happyDOM.close();console.log('PASS: real Sun/Moon projection stays unchanged behind timetable/focus/glass/player UI;no geometry reads or obstacle solver,phase/horizon/visibility/source crop/timer/focus retained across phone/landscape/tablet. Owner/public gating is checked separately. No physical phone claim.');

// Exercise the actual CSS cascade. This is a style-contract fixture,not Safari rendering.
const dayNightCSS=await readFile(new URL('../dist/day-night.css',import.meta.url),'utf8'),weatherCSS=await readFile(new URL('../dist/weather.css',import.meta.url),'utf8');
const priorCSS=dayNightCSS.slice(0,dayNightCSS.indexOf('/* Owner-requested portrait composition:'));
assert.ok(priorCSS.length>1000);
function activeStyle(win,rules){return [...rules].map(rule=>rule.type===4?(win.matchMedia(rule.conditionText).matches?activeStyle(win,rule.cssRules):''):rule.cssText).join('\n');}
for(const [width,height]of [[390,844],[393,853],[375,667],[844,390],[768,1024]]){
 const cw=new Window({width,height}),cd=cw.document;cd.body.className='home-page';cd.body.innerHTML='<div id="home-scene" data-live-sky="on" data-wallpaper="landmark"><div class="scene-sky"><div class="scene-sky-plane"><span class="scene-sun"></span><span class="scene-moon"></span></div></div></div><div class="app-home-top">SALAH · city</div><button class="central-prayer focus"><output id="countdown">00:21:41</output></button><div class="quran-global-player"></div>';
 const ss=cd.createElement('style');cd.head.append(ss);const apply=css=>{ss.textContent=(css+'\n'+weatherCSS).replaceAll('@media(','@media (');ss.textContent=activeStyle(cw,ss.sheet.cssRules);};const discs=[cd.querySelector('.scene-sun'),cd.querySelector('.scene-moon')],transforms=()=>discs.map(d=>cw.getComputedStyle(d).transform),parent=cd.getElementById('home-scene');
 apply(priorCSS);const before=transforms();apply(dayNightCSS);const lifted=transforms(),portraitPhone=width<600&&height>width;
 if(portraitPhone){assert.ok(lifted.every(value=>value.includes('translateY(')),'Both real discs receive the requested visual lift');assert.equal(lifted[0],lifted[1],'Sun and Moon receive identical presentation transforms');}else assert.deepEqual(lifted,before,'Unrequested tablet/landscape retains its original celestial framing');
 for(const mode of ['focus','timetable'])for(const glass of ['on','off'])for(const player of [true,false]){cd.querySelector('.central-prayer').className='central-prayer '+mode;cd.documentElement.dataset.glassMode=glass;cd.querySelector('.quran-global-player').hidden=player;assert.deepEqual(transforms(),lifted,'Home view,glass and player do not change the path offset');assert.equal(cd.getElementById('countdown').textContent,'00:21:41');assert.equal(cw.getComputedStyle(parent).zIndex,'-1','No foreground stacking change');assert.equal(cw.getComputedStyle(parent).pointerEvents,'none');}
 // HappyDOM caches complex descendant selector lists after ancestor mutation;use a fresh document for the off-state cascade.
 parent.setAttribute('data-live-sky','off');assert.ok(discs.every(d=>!d.matches('#home-scene[data-live-sky=on] .'+d.className)));const ow=new Window({width,height}),od=ow.document;od.body.className='home-page';od.body.innerHTML=cd.body.innerHTML;const os=od.createElement('style');os.textContent=dayNightCSS+'\n'+weatherCSS;od.head.append(os);os.textContent=activeStyle(ow,os.sheet.cssRules);assert.deepEqual([...od.querySelectorAll('.scene-sun,.scene-moon')].map(d=>ow.getComputedStyle(d).transform),before,'Basic mode keeps its original transform;no private-sky styling leaks');assert.equal(ow.getComputedStyle(od.querySelector('.scene-sky')).display,'none');await ow.happyDOM.close();await cw.happyDOM.close();
}
console.log('PASS: real portrait CSS lifts both displayed paths together across focus/table/glass/player states;source projection stays independent,other orientations/basic mode/stacking/pointer handling retained. No phone rendering claim.');
