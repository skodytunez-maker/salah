import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
const win=new Window({url:'https://fixture.invalid/#settings?section=appearance'}),doc=win.document;
let failed=false;
const storage=win.localStorage;
globalThis.localStorage=new Proxy(storage,{get(target,key){
 if(key==='setItem'&&failed)return ()=>{throw Error('Storage disabled')};
 const value=Reflect.get(target,key);return typeof value==='function'?value.bind(target):value;
}});
Object.assign(globalThis,{window:win,document:doc});
const prior={backgroundMode:'auto',weather:true,weatherAnimation:true,liveSky:true,showTahajjud:true,
 glassEnabled:true,glassTransparency:74,wallpaper:'mosque',landmarkCity:'madinah',school:0,offsets:{Asr:3},colorTheme:'forest'};
storage.setItem('salah:settings',JSON.stringify(prior));
const {settings,normalizeSettings,updateSettings}=await import('../dist/js/storage.js');
const {initHomeTheme,mountHomeTheme}=await import('../dist/js/home-theme.js');
const {setInterfaceLanguage,t}=await import('../dist/js/i18n.js');
const {sceneForMode}=await import('../dist/js/day-night.js');
const {PrayerDisplay}=await import('../dist/js/prayer-display.js');
const {createBackup,validateBackup}=await import('../dist/js/backup.js');
const read=f=>readFileSync(new URL('../dist/'+f,import.meta.url),'utf8');
assert.equal(normalizeSettings({}).homeTheme,'classic');
assert.equal(settings.homeTheme,'classic');
assert.equal(normalizeSettings({homeTheme:'invalid'}).homeTheme,'classic');
assert.throws(()=>normalizeSettings({homeTheme:'invalid'},{strict:true}));
doc.body.innerHTML='<form><div id="home-theme-setting"></div></form><section id="home-scene"></section>';
const host=doc.getElementById('home-theme-setting'),root=doc.documentElement;
const stop=initHomeTheme(),messages=[],active=()=>root.hasAttribute('data-home-mint');
const radio=key=>host.querySelector('input[value="'+key+'"]');
assert.equal(active(),false);
for(const lang of ['ru','en','de','ar','az','kk','tg','uz']){
 setInterfaceLanguage(lang);mountHomeTheme(host,m=>messages.push(m));
 assert.equal(host.querySelectorAll('input').length,2);
 assert.equal(host.querySelector('legend').textContent,t('settingsExtra.homeTheme'));
 assert.ok(radio('classic').checked&&!radio('mint').checked);
}
assert.deepEqual(JSON.parse(storage.getItem('salah:settings')),prior,'Mount must never change existing preferences');
setInterfaceLanguage('ru');mountHomeTheme(host,m=>messages.push(m));
const before=structuredClone(settings);
radio('mint').click();
assert.ok(active()&&radio('mint').checked&&!radio('classic').checked);
assert.deepEqual(settings,{...before,homeTheme:'mint'});
const second=await import('../dist/js/storage.js?home-theme-reload');
assert.equal(second.settings.homeTheme,'mint');
const archive=createBackup({storage,settings,history:{}});
assert.equal(validateBackup(archive).backup.settings.homeTheme,'mint');
assert.equal(updateSettings({haptic:false}),true);
assert.equal(JSON.parse(storage.getItem('salah:settings')).homeTheme,'mint');
failed=true;radio('classic').click();failed=false;
assert.ok(active()&&radio('mint').checked);
assert.deepEqual(messages,[t('settingsExtra.saveChoiceFailed')]);
radio('classic').click();assert.ok(!active()&&radio('classic').checked);
storage.setItem('salah:settings',JSON.stringify({...prior,homeTheme:'mint'}));
win.dispatchEvent(new win.StorageEvent('storage',{key:'salah:settings'}));
assert.ok(active()&&radio('mint').checked);
storage.removeItem('salah:settings');win.dispatchEvent(new win.Event('pageshow'));
assert.ok(active()&&radio('mint').checked);
const fresh=await import('../dist/js/storage.js?first-start');
assert.equal(fresh.settings.homeTheme,'mint');
assert.equal(storage.getItem('salah:settings'),null);
assert.ok(fresh.updateSettings({onboarded:true}));
assert.equal(JSON.parse(storage.getItem('salah:settings')).homeTheme,'mint');
assert.ok(fresh.updateSettings({homeTheme:'classic'}));
assert.equal((await import('../dist/js/storage.js?after-choice')).settings.homeTheme,'classic');
storage.setItem('salah:settings','{');
assert.equal((await import('../dist/js/storage.js?damaged')).settings.homeTheme,'classic');
storage.setItem('salah:settings',JSON.stringify(prior));
win.dispatchEvent(new win.Event('pageshow'));
assert.ok(!active()&&radio('classic').checked);
stop();
const scene=doc.getElementById('home-scene'),weather=read('js/weather.js');
const fn=vm.runInNewContext(weather.slice(weather.indexOf('function setHomeLight('),weather.indexOf('function paintSky('))+'\npaintSceneLight',{liveSkyActive:()=>false});
for(const [mode,expected]of [['light','day'],['dark','night']]){
 fn(scene,sceneForMode(0,null,mode));assert.equal(scene.dataset.homeLight,expected);
}
for(const [v,expected]of [[.55,'night'],[.7,'day'],[.55,'day'],[.42,'night']]){
 fn(scene,{day:v});assert.equal(scene.dataset.homeLight,expected);
}
const now=Date.now(),next={key:'Dhuhr',time:now+3600000};
for(const mode of ['focus','timetable'])for(const shown of [false,true]){
 host.innerHTML=PrayerDisplay({next,mode,times:{Dhuhr:next.time},tahajjud:{shown,text:'01:58'}});
 assert.equal(host.querySelectorAll('[data-time-toggle].'+mode).length,1);
 assert.equal(host.querySelectorAll('.central-row').length,shown?7:6);
 assert.equal(host.querySelector('.central-row.next').dataset.prayer,'Dhuhr');
 assert.equal(host.querySelectorAll('#countdown').length,1);
}
for(const entry of ['index.html','owner.html','share.html'])assert.ok(read(entry).includes('./css/home-theme.css'));
for(const file of ['css/home-theme.css','js/home-theme.js'])assert.ok(read('sw.js').split('const UPDATE_RESOURCE_BYTES')[0].includes('./'+file));
const css=read('css/home-theme.css');
assert.ok(css.includes('#home-scene[data-home-light=day]'));
assert.ok(css.includes('var(--glass-table-alpha')&&css.includes('var(--glass-player-alpha'));
assert.ok(!/url\(|display:\s*none|pointer-events|position:\s*fixed/.test(css));
assert.equal(css.split('{').length,css.split('}').length);
// A white body behind the negative-z-index landscape tints the installed
// status area even if the table itself follows daylight correctly.
assert.ok(!css.includes(':where(html[data-home-mint]) body{background:#fff'));
assert.match(css,/body\.home-page\{\s*background-color:var\(--hm-sky-edge/);
assert.match(css,/data-home-light=day\]\)\{\s*--hm-sky-edge:#9db7cf/);
assert.match(css,/\.scene-shade\{\s*background:linear-gradient\(180deg,transparent 12%/);
assert.ok(!css.includes('rgba(235,247,255,calc(.48 * var(--scene-day)))'));
const phone=read('iphone.css');
assert.ok(phone.includes('body.menu-page #app .list-button,body.settings-page #settings-form summary,body.settings-page #app .diagnostic-setting>summary{-webkit-tap-highlight-color:transparent}'));
assert.ok(phone.includes('.settings-group summary:focus-visible'));
assert.ok(css.includes('body.menu-page .list-button:not(.account-entry):active'));
const flatSettings=css.split('\n').find(line=>line.includes('.settings-grid>.panel.settings-group{box-shadow:none}'));
assert.ok(flatSettings);
{
 const ui=new Window(),d=ui.document;
 d.documentElement.classList.add('soft-depth');
 d.body.className='settings-page';
 d.body.innerHTML='<form id="settings-form"><div class="settings-grid"><details class="panel settings-group"><summary>City</summary></details></div></form><aside class="panel"></aside>';
 const style=d.createElement('style');
 style.textContent=read('soft-depth.css')+'\n'+flatSettings;
 d.head.append(style);
 const shadow=()=>ui.getComputedStyle(d.querySelector('details')).boxShadow;
 const base=shadow();assert.ok(base&&base!=='none');
 d.documentElement.setAttribute('data-home-mint','');
 assert.equal(shadow(),'none');
 assert.equal(ui.getComputedStyle(d.querySelector('aside')).boxShadow,base);
 d.documentElement.removeAttribute('data-home-mint');assert.equal(shadow(),base);
 await ui.happyDOM.close();
}
// Check the actual Home colour rules against the overcast styles from the standard theme.
{
 const view=new Window({width:393,height:852}),d=view.document;
 d.body.className='home-page';
 d.body.innerHTML='<div id="home-scene" data-home-light="day"></div><main id="app"><div class="app-home-shell"><span id="home-radio-entry" class="home-radio-entry"><a class="home-radio-beacon"><svg></svg><span>Радио</span><bdi class="radio-audience-count">0</bdi></a></span><span id="home-listening-now" class="home-listening-now" data-activity-tone="overcast"></span><button class="central-prayer timetable"></button></div></main><div id="radio-home-player" class="is-playing"><span class="radio-dock-brand"><svg></svg></span></div>';
 const sheet=d.createElement('style');
 sheet.textContent=read('css/radio-preview.css')+'\n'+css.slice(css.indexOf('/* End generated light sections */'));
 d.head.append(sheet);
 const styleOf=s=>view.getComputedStyle(d.querySelector(s));
 const beacon='.home-radio-beacon',original=styleOf(beacon).color;
 d.documentElement.setAttribute('data-home-mint','');
 for(const [phase,tint,ink] of [['day','#941325','#091f25'],['night','#ffaca7','#f7fbff']]){
  d.querySelector('#home-scene').setAttribute('data-home-light',phase);
  const sample=d.createElement('span');sample.style.color=tint;d.body.append(sample);
  const expected=view.getComputedStyle(sample).color;
  for(const item of [beacon,beacon+' svg','.radio-dock-brand svg']){
   assert.equal(styleOf(item).color,expected,phase+' '+item);
  }
  sample.style.color=ink;
  assert.equal(styleOf('.radio-audience-count').color,view.getComputedStyle(sample).color);
  assert.equal(styleOf(beacon).textShadow,'none');
  assert.equal(styleOf('.radio-audience-count').textShadow,'none');
  assert.equal(styleOf(beacon+' svg').filter,'none');
  assert.match(styleOf('.central-prayer').boxShadow,/^inset [^,]*$|^inset .*rgba?\([^)]+\)$/);
  sample.remove();
 }
 d.documentElement.removeAttribute('data-home-mint');
 assert.equal(styleOf(beacon).color,original);
 await view.happyDOM.close();
 console.log('PASS Home radio red day/night signal and neutral audience count, shadow-free signal and label, light glass edges and standard theme rollback.');
}
await win.happyDOM.close();
console.log('PASS Home theme: original default, 8 languages, opt-in and rollback, reload, backup, storage failure, second tab, day/night, twilight, prayer view and shell assets.');

// Exercise the size gate and cascade with the actual Home structure. Happy DOM
// needs explicit WebKit and resolution inputs and does not measure layout.
const homeCss=read('home-selected.css');
const start=homeCss.indexOf('/* Large portrait iPhones');
assert.ok(start>=0,'Large iPhone timetable adjustment missing');
const adjustment=homeCss.slice(start);
assert.match(adjustment,/@supports \(-webkit-touch-callout:none\)/);
assert.match(adjustment,/\(-webkit-min-device-pixel-ratio:3\)/);
for(const [width,height,ratio,ios,active] of [
 [414,896,3,true,true],[428,926,3,true,true],[430,932,3,true,true],[440,956,3,true,true],
 [414,896,2,true,false],[393,852,3,true,false],[402,874,3,true,false],[430,780,3,true,false],
 [932,430,3,true,false],[768,1024,3,true,false],[430,932,3,false,false]
]){
 const frame=new Window({width,height}),d=frame.document;
 const style=d.createElement('style');
 style.textContent=ios?adjustment.replace('(-webkit-min-device-pixel-ratio:3)',ratio>=3?'(min-width:1px)':'(max-width:1px)'):'';
 d.head.append(style);d.body.className='home-page has-quran-audio';
 for(const mint of [false,true])for(const mode of ['focus','timetable']){
  d.documentElement.toggleAttribute('data-home-mint',mint);
  d.body.innerHTML='<div class="app-home-shell"><div class="home-prayer-center"><div class="prayer-stage"><button class="central-prayer '+mode+'"><span class="central-table"></span></button></div><div id="home-adhkar-suggestion"></div></div></div>';
  const table=d.querySelector('button'),stage=table.parentNode,delta=active&&mode==='timetable'?2.5:0;
  assert.equal(parseFloat(frame.getComputedStyle(table).paddingBottom)||0,delta);
  assert.equal((parseFloat(frame.getComputedStyle(stage).marginBottom)||0)+delta,0,'Preserve center height and next control position');
 }
 await frame.happyDOM.close();
}
console.log('PASS Large iPhone timetable CSS, portrait/density gates, both themes and countdown.');
