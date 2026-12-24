import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import{Window}from '../tests/staff/node_modules/happy-dom/lib/index.js';
import{t}from '../dist/js/i18n.js';
import{mountGlassSettings}from '../dist/js/glass-settings.js';

const html=await fs.readFile(new URL('../dist/index.html',import.meta.url),'utf8');
const relevant=new Set(['style.css','home-selected.css','day-night.css','quran.css','iphone.css','quran-player.css','soft-depth.css','css/interface-language.css']);
const paths=[...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="\.\/([^\"]+)"[^>]*>/g)].map(x=>x[1]).filter(x=>relevant.has(x));
assert.equal(paths.length,relevant.size,'Exercise the actual stylesheet order of both approved surfaces');
const css=(await Promise.all(paths.map(p=>fs.readFile(new URL('../dist/'+p,import.meta.url),'utf8')))).join('\n').replaceAll('@media(','@media (');
// Check the viewport policy in installed-app dimensions. Native bounce needs device QA.
for(const page of ['', 'menu-page', 'settings-page', 'home-page']){
 const w=new Window({width:402,height:874}),d=w.document;
 d.body.className=page;
 const style=d.createElement('style');style.textContent=css;d.head.append(style);
 for(const root of [d.documentElement,d.body]){
  const c=w.getComputedStyle(root),where=(page||'regular tab')+' '+root.tagName;
  assert.equal(c.getPropertyValue('overscroll-behavior-y'),'none',where+' stays at vertical boundaries');
  if(page!=='home-page'){
   assert.doesNotMatch(c.overflowY,/^(hidden|clip)$/,where+' allows long content');
   assert.notEqual(c.getPropertyValue('touch-action'),'none',where+' preserves gestures');
  }
 }
 await w.happyDOM.close();
}
// Model a stale dynamic viewport unit independently of the fixed containing block.
// This tests the CSS contract, not the native WebKit compositor or network.
for(const [width,height,previous] of [[402,874,440],[390,844,390],[440,956,440],[844,390,844]]){
 const w=new Window({width,height}),d=w.document;
 const style=d.createElement('style');
 style.textContent=css.replace(/\b100dvh\b/g,previous+'px');
 d.head.append(style);
 d.body.innerHTML='<main id="app"></main><div id="app-bottom-dock"><nav id="mobile-nav"></nav><section class="quran-global-player"></section></div>';
 const read=selector=>w.getComputedStyle(d.querySelector(selector));
 for(const mint of [true,false]){
  d.documentElement.toggleAttribute('data-home-mint',mint);
  for(const state of ['loading','error','ready']){
   d.body.classList.toggle('has-quran-audio',state==='ready');
   d.querySelector('#app').innerHTML='<section class="competition-page"><div class="competition-'+state+'"></div></section>';
   const dock=read('#app-bottom-dock'),nav=read('#mobile-nav'),player=read('.quran-global-player');
   assert.equal(dock.position,'fixed');
   assert.equal(parseFloat(dock.top),0);
   const stretched=(!dock.height||dock.height==='auto')&&parseFloat(dock.bottom)===0;
   const edge=stretched?height:parseFloat(dock.height);
   assert.equal(edge,height,'Dock should follow the current fixed viewport at '+width+'×'+height+' during '+state);
   for(const child of [nav,player]){
    assert.equal(child.position,'absolute');
    assert.equal(child.pointerEvents,'auto');
   }
  }
 }
 await w.happyDOM.close();
}
// The full ranking must not leak scrolling to the underlying day board.
// Happy DOM caches ancestor styles across descendant attribute changes.
for(const state of ['open','closed','other']){
 const w=new Window({width:402,height:874}),d=w.document;
 const style=d.createElement('style');style.textContent=css;
 d.body.innerHTML='<main class="competition-page"></main><dialog id="modal"><div id="modal-content"><div class="competition-full-panel"><div class="modal-head"></div><div class="competition-full-list"></div></div></div></dialog>';
 const modal=d.querySelector('#modal'),list=d.querySelector('.competition-full-list');
 const read=node=>w.getComputedStyle(node);
 modal.showModal();
 if(state==='closed')modal.close();
 if(state==='other')modal.querySelector('#modal-content').textContent='Other dialog';
 d.head.append(style);
 for(const root of [d.documentElement,d.body]){
  assert.equal(read(root).overflow==='hidden',state==='open','Background lock for '+state);
 }
 if(state==='open'){
  assert.equal(read(modal).position,'fixed');
  assert.equal(read(modal).overflow,'hidden');
  assert.equal(read(list).overflowY,'auto');
  assert.equal(read(list).getPropertyValue('overscroll-behavior-y'),'contain');
 }
 await w.happyDOM.close();
}
// About and Sources share the same shell. The footer must not position the dock.
for(const width of [320,390,402,430,844]){
 const w=new Window({width,height:width===844?390:852}),d=w.document;
 const style=d.createElement('style');style.textContent=css;d.head.append(style);
 d.body.innerHTML='<div class="workspace"><main id="app"></main><footer class="author-footer">SALAH</footer></div><div id="app-bottom-dock"><nav id="mobile-nav"></nav><section class="quran-global-player"></section></div>';
 const read=selector=>w.getComputedStyle(d.querySelector(selector));
 for(const audio of ['', ' has-quran-audio']){
  d.body.className='about-screen'+audio;
  const dock=read('#app-bottom-dock'),nav=read('#mobile-nav'),player=read('.quran-global-player');
  assert.equal(dock.position,'fixed','Viewport dock on About at '+width);
  assert.equal(nav.position,'absolute');
  assert.equal(nav.marginLeft,'auto');
  assert.equal(nav.marginRight,'auto');
  assert.equal(nav.maxWidth,'350px');
  assert.equal(nav.pointerEvents,'auto');
  assert.equal(player.position,'absolute');
  assert.equal(player.pointerEvents,'auto');
 }
 await w.happyDOM.close();
}
const bar=await fs.readFile(new URL('../dist/js/quran-player-bar.js',import.meta.url),'utf8'),expression=bar.match(/^\s*panel\.innerHTML=(.*);$/m)?.[1];assert.ok(expression);
const playerMarkup=vm.runInNewContext(expression,{t,icon:()=>'',actionIcon:()=>'',previous:'',next:'',play:''});
const surfaces=['.central-prayer.timetable','#quran-global-player'];
const geometry=['display','position','top','right','bottom','left','transform','width','height','minHeight','maxWidth','padding','margin','gap','gridTemplateColumns','gridTemplateRows','borderRadius','overflow','fontSize','fontWeight','lineHeight','direction','color','opacity'];
const shape=(w,node)=>Object.fromEntries(geometry.map(p=>[p,w.getComputedStyle(node)[p]]));
const surface=(w,node)=>{const c=w.getComputedStyle(node);return{...shape(w,node),background:c.background,backgroundColor:c.backgroundColor,border:c.border,boxShadow:c.boxShadow,backdrop:c.getPropertyValue('backdrop-filter'),webkit:c.getPropertyValue('-webkit-backdrop-filter')};};
const rgba=value=>{if(/^#[\da-f]{6,8}$/i.test(value))return{rgb:[1,3,5].map(i=>parseInt(value.slice(i,i+2),16)),alpha:value.length===9?parseInt(value.slice(7,9),16)/255:1};const nums=value.match(/[\d.]+/g)?.map(Number);assert.ok(nums?.length>=3,'Expected concrete computed RGB surface: '+value);return{rgb:nums.slice(0,3),alpha:nums[3]??1};};

// Happy DOM has no physical GPU/capability or accessibility-setting model.
// Expand the REAL CSSOM branches using explicit device fixtures; selectors and
// declarations still pass through its real cascade/computed-style engine.
// System colors use an explicit black/white fixture because Happy DOM has no
// OS high-contrast palette. The shipped source must retain the real keywords.
function activeCSS(w,rules,env){return Array.from(rules).map(rule=>{
 if(rule.type===4){const condition=rule.conditionText.replace(/\((prefers-reduced-motion|prefers-reduced-transparency|prefers-contrast|forced-colors)\s*:\s*([^\)]+)\)/g,(_all,key,value)=>env[key]===value.trim()?'(min-width:0px)':'(max-width:-1px)');return condition.split(',').some(query=>w.matchMedia(query.trim()).matches)?activeCSS(w,rule.cssRules,env):'';}
 if(rule.type===12){const supported=/backdrop-filter/.test(rule.conditionText)?env.backdrop||env.webkit:w.CSS.supports(rule.conditionText);return supported?activeCSS(w,rule.cssRules,env):'';}
 return rule.type===7?'':rule.cssText;
 }).join('\n');}
function setup(width,height,options={}){
 const env={backdrop:true,webkit:true,...options},w=new Window({width,height,url:'https://salah.invalid/#home'}),d=w.document,style=d.createElement('style');style.textContent=env['forced-colors']==='active'?css.replace(/\bCanvasText\b/g,'rgb(255,255,255)').replace(/\bCanvas\b/g,'rgb(0,0,0)'):css;d.head.append(style);style.textContent=activeCSS(w,style.sheet.cssRules,env);
 d.body.className='home-page';d.body.innerHTML='<div id="home-scene" data-live-sky="off"><div class="scene-day"></div></div><div class="workspace"><main id="app"><div class="app-home-shell"><div class="home-prayer-center"><section class="central-prayer timetable"><div class="central-table"><div class="central-row"><span>Фаджр</span><time>06:23</time></div><div class="central-row" data-prayer="Sunrise"><span>Восход</span><time>08:26</time></div><div class="central-row tahajjud-row"><span>Тахаджуд</span><time>01:43</time></div></div></section><section class="central-prayer focus"><div class="central-next"><span>До намаза</span><strong>01:23:45</strong></div></section></div></div></main></div><div id="app-bottom-dock"><section id="quran-global-player" class="quran-global-player"></section><nav id="mobile-nav"></nav></div><div id="glass-settings"></div>';
 d.querySelector('#quran-global-player').innerHTML=playerMarkup;
 const disposePreview=mountGlassSettings(d.querySelector('#glass-settings'),{doc:d,win:w});
 return{w,d,env,disposePreview,table:d.querySelector('.central-prayer.timetable'),player:d.querySelector('#quran-global-player'),counter:d.querySelector('.central-prayer.focus'),photo:d.querySelector('.scene-day')};
}

// Independent CSS-state fixtures avoid claiming that HappyDOM models browser
// style invalidation or GPU compositing. Runtime updates are exercised separately.
function enable(f,level=80){const alpha=String(Number((1-.82*level/100).toFixed(4)));f.d.documentElement.dataset.glassMode='on';f.d.documentElement.style.setProperty('--glass-table-alpha',alpha);f.d.documentElement.style.setProperty('--glass-player-alpha',alpha);f.d.documentElement.style.setProperty('--glass-blur',(14-.12*level).toFixed(2)+'px');}
for(const[width,height]of [[375,667],[393,852],[768,1024],[1440,900]]){
 const off=setup(width,height),baseline=surfaces.map(s=>surface(off.w,off.d.querySelector(s))),counter=surface(off.w,off.counter),photo=surface(off.w,off.photo),controlStyles=[...off.player.querySelectorAll('button,input,select,strong,small,img')].map(n=>surface(off.w,n));
 assert.deepEqual(rgba(baseline[0].backgroundColor),{rgb:[7,15,29],alpha:.82});assert.deepEqual(rgba(baseline[1].backgroundColor),{rgb:[11,20,36],alpha:1});
 for(const level of [0,100]){
  const f=setup(width,height);enable(f,level);const expected=level===0?1:.18;
  // Read the ID surface first; some DOM-fixture selector caches are not live.
  const playerStyle=f.w.getComputedStyle(f.player);assert.equal(rgba(playerStyle.backgroundColor).alpha,expected,'Shared player endpoint at '+width+'px');
  for(const selector of [...surfaces,'.glass-preview-table','.glass-preview-player']){const c=f.w.getComputedStyle(f.d.querySelector(selector));assert.equal(rgba(c.backgroundColor).alpha,expected,selector);assert.match(c.getPropertyValue('backdrop-filter'),level===100?/blur\(2(?:\.00)?px\)/:/blur\(14(?:\.00)?px\)/);assert.notEqual(c.textShadow,'none');}
  for(const[index,selector]of surfaces.entries())assert.deepEqual(shape(f.w,f.d.querySelector(selector)),Object.fromEntries(geometry.map(p=>[p,baseline[index][p]])),'Surface typography and geometry stay unchanged at '+width+'px');
  assert.deepEqual(surface(f.w,f.counter),counter);assert.deepEqual(surface(f.w,f.photo),photo,'Photograph quality and geometry are unchanged');[...f.player.querySelectorAll('button,input,select,strong,small,img')].forEach((n,i)=>{const actual=surface(f.w,n),before=controlStyles[i];if(n.matches('[data-expand],[data-dismiss-player]')){const {color:oldColor,...oldGeometry}=Object.fromEntries(geometry.map(p=>[p,before[p]])),{color:newColor,...newGeometry}=shape(f.w,n);assert.deepEqual(newGeometry,oldGeometry,'Bright-background action treatment preserves control geometry');assert.deepEqual(rgba(actual.backgroundColor),{rgb:[8,15,26],alpha:.84});assert.deepEqual(rgba(actual.color).rgb,[234,219,179]);}else assert.deepEqual(actual,before);});f.disposePreview();await f.w.happyDOM.close();
 }
 off.disposePreview();await off.w.happyDOM.close();
}
for(const env of [{backdrop:false,webkit:false},{backdrop:false,webkit:true},{'prefers-reduced-motion':'reduce'},{'prefers-reduced-transparency':'reduce'},{'prefers-contrast':'more'},{'forced-colors':'active'}]){
 const f=setup(393,852,env);enable(f,100);for(const selector of ['#quran-global-player','.central-prayer.timetable','.glass-preview-player','.glass-preview-table']){const c=f.w.getComputedStyle(f.d.querySelector(selector)),accessible=env['prefers-reduced-transparency']||env['prefers-contrast']||env['forced-colors'];assert.equal(rgba(c.backgroundColor).alpha,accessible?1:.18,JSON.stringify(env)+' '+selector);if(accessible||env.backdrop===false&&env.webkit===false)assert.equal(c.getPropertyValue('backdrop-filter'),'none');if(env['forced-colors'])assert.deepEqual(rgba(c.backgroundColor).rgb,[0,0,0]);}f.disposePreview();await f.w.happyDOM.close();
}
for(const kind of ['is-expanded','is-ruqyah']){const f=setup(393,852);f.player.classList.add(kind);enable(f,100);const computed=f.w.getComputedStyle(f.player);assert.equal(rgba(computed.backgroundColor).alpha,kind==='is-ruqyah'?.18:1,'Only the compact shared player gets glass');f.disposePreview();await f.w.happyDOM.close();}
console.log('PASS unified glass CSS-state fixtures: common 0/100 alpha and low-blur endpoints; unchanged photograph, text and surface geometry; readable compact Home actions preserve control geometry; default OFF, compact/ruqyah scope, fullscreen exclusion and accessibility overrides. No physical-phone/GPU/dynamic-style-invalidation claim.');
