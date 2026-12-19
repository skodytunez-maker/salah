import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';

const source=fs.readFileSync('dist/js/app.js','utf8');
assert.equal(source.match(/initReturningWelcome\(\);/g)?.length,1);
const block=source.slice(source.indexOf('const onboardingHighlights='),source.indexOf('const travelHooks='));
const win=new Window({url:'https://fixture.invalid/#home'}),doc=win.document;
Object.assign(globalThis,{window:win,document:doc,localStorage:win.localStorage,sessionStorage:win.sessionStorage,Event:win.Event,CustomEvent:win.CustomEvent});
globalThis.fetch=async()=>{throw Error('Network forbidden')};
doc.body.innerHTML='<main class="app-home-top"></main><dialog id="modal"><div id="modal-content"></div></dialog>';
const ui=await import('../dist/js/ui.js'),lang=await import('../dist/js/i18n.js');
const dialog=doc.getElementById('modal'),key='onboarding-feature-tour-v2';
const settings=Object.freeze({onboarded:true,city:Object.freeze({name:'Test'}),method:3});
const {foregroundAudioBusy,setForegroundAudio}=await import('../dist/js/audio-focus.js');
const {mountHomeThemeNews,initHomeTheme}=await import('../dist/js/home-theme.js');
const stopTheme=initHomeTheme();
const pending=new Set();
const start=(saved,allowed=true,first=false,hash='#home')=>{
 const ctx=vm.createContext({...ui,mountHomeThemeNews,window:win,document:doc,settings:first?{onboarded:false}:settings,
  location:{hash},currentRoute:hash==='#quran'?'quran':'home',
  read:(k,f)=>saved.get(k)??f,write:(k,v)=>saved.set(k,v),
  counterSyncStatus:()=>({signedIn:false}),personalDataAllowed:()=>allowed,foregroundAudioBusy,cityDialog:()=>assert.fail('unexpected city prompt'),
  setTimeout:(f,n)=>{assert.equal(n,1200);pending.add(f);return f},clearTimeout:f=>pending.delete(f)});
 vm.runInContext(block+'\ninitReturningWelcome();',ctx);
 return ctx;
};
const flush=()=>{for(const f of [...pending]){pending.delete(f);f()}};
const event=(target,name)=>target.dispatchEvent(new win.Event(name));
for(const code of ['ru','en','ar','de','uz','kk','tg','az']){
 lang.setInterfaceLanguage(code);
 for(const allowed of [true,false]){
  const saved=new Map([['onboarding-highlights-seen',true]]);
  start(saved,allowed);assert.equal(dialog.open,false);flush();
  assert.ok(dialog.open);assert.equal(dialog.querySelectorAll('li').length,5);
  assert.equal(dialog.querySelector('.eyebrow').textContent,lang.t('onboardingUi.discover'));
  assert.equal(dialog.querySelector('button.button').textContent,lang.t('common.done'));
  assert.equal(dialog.textContent.includes('QR'),allowed);
  const ajr=lang.t('onboardingUi.ajrInvite');
  assert.ok(ajr&&ajr!=='onboardingUi.ajrInvite');
  assert.equal(dialog.textContent.includes(lang.t('referralUi.ajr')),allowed);
  assert.equal(dialog.textContent.includes(lang.t('teamUi.radioTitle')),allowed);
  assert.ok(dialog.textContent.includes(lang.t('nav.quran')));
  assert.equal(dialog.querySelectorAll('button[data-go] svg').length,5);
  assert.deepEqual([...dialog.querySelectorAll('[data-go]')].map(b=>b.dataset.go),allowed?['#radio?listen=1','together','#quran','#adhkar','#account']:['#quran?view=reciters','#quran','#adhkar','#quran?view=mushaf','#settings?section=appearance']);
  assert.equal(!!dialog.querySelector('[data-together=radio]'),allowed);
  assert.doesNotMatch(dialog.textContent,/onboardingUi\.|common\.done/);
  assert.equal(dialog.querySelector('#begin,.muted'),null);
  assert.equal(saved.get(key),true);
  dialog.querySelector(allowed?'button.button':'button.icon-button').click();
  assert.equal(dialog.open,false);
  start(saved,allowed);event(win,'hashchange');flush();assert.equal(dialog.open,false);
 }
}
const fresh=new Map(),initial=start(fresh,true,true);
assert.equal(pending.size,0);vm.runInContext('onboarding()',initial);
assert.ok(dialog.querySelector('#begin'));assert.equal(dialog.querySelectorAll('li').length,5);
const choice=value=>dialog.querySelector('.welcome-theme input[value="'+value+'"]');
assert.ok(choice('mint').checked);
choice('classic').click();
assert.ok(choice('classic').checked&&!doc.documentElement.hasAttribute('data-home-mint'));
assert.equal(JSON.parse(localStorage.getItem('salah:settings')).homeTheme,'classic');
choice('mint').click();
assert.ok(doc.documentElement.hasAttribute('data-home-mint'));
stopTheme();
dialog.close();start(fresh);flush();assert.equal(dialog.open,false);
const saved=new Map(),ctx=start(saved,true,false,'#quran');
const home=()=>{ctx.location.hash='#home';ctx.currentRoute='home';event(win,'hashchange')};
const deferred=()=>{flush();assert.equal(saved.size,0);assert.equal(dialog.open,false)};
deferred();
home();ctx.location.hash='#home?join=x';deferred();
home();ctx.currentRoute='quran';deferred();
for(const player of ['radio','quran']){
 home();setForegroundAudio(player,true);deferred();
 assert.equal(foregroundAudioBusy(),true);
 setForegroundAudio(player,false);
}
home();event(doc,'pointerdown');deferred();
home();event(doc,'keydown');deferred();
home();event(win,'scroll');deferred();
home();Object.defineProperty(doc,'hidden',{value:true,configurable:true});deferred();delete doc.hidden;
for(const name of ['lt-chip','founder-welcome','award-presentation','series-celebration','audience-gate','salah-update-restoring']){
 const banner=doc.createElement('section');banner.className=name;doc.body.append(banner);
 home();deferred();banner.remove();
}
home();dialog.querySelector('#modal-content').textContent='existing';dialog.showModal();flush();
assert.equal(dialog.textContent,'existing');assert.equal(saved.size,0);dialog.close();event(doc,'close');
flush();assert.equal(saved.get(key),true);assert.ok(dialog.open);
dialog.close();event(win,'hashchange');assert.equal(pending.size,0);
lang.setInterfaceLanguage('ru');
const routes=start(new Map([[key,true],['quran-last-position',{surah:2,ayah:20}]]));
function follow(selector){
 vm.runInContext('showOnboarding(true,true)',routes);
 const target=dialog.querySelector(selector);assert.ok(target,selector);
 target.click();assert.equal(dialog.open,false);
}
follow('[data-go^="#quran?surah"]');assert.equal(routes.location.hash,'#quran?surah=2&ayah=20');
follow('[data-go="#radio?listen=1"]');assert.equal(routes.location.hash,'#radio?listen=1');
follow('[data-go="#adhkar"]');assert.equal(routes.location.hash,'#adhkar');
follow('[data-go="#account"]');assert.equal(routes.location.hash,'#account');
let invites=0;
doc.addEventListener('click',e=>{if(e.target.closest('[data-together]'))invites++});
follow('[data-together=radio]');assert.equal(invites,1);
routes.counterSyncStatus=()=>({signedIn:true});
doc.querySelector('main').innerHTML='<div id="app"><button data-ajr-toggle aria-expanded="false"></button></div>';
let expands=0;doc.querySelector('[data-ajr-toggle]').onclick=()=>expands++;
follow('[data-go="#more"]');event(win,'hashchange');assert.equal(expands,1);event(win,'hashchange');assert.equal(expands,1);
// Follow a visible card and return without losing its position. A swipe must
// never trigger the feature, even if it starts on the example button.
vm.runInContext('showOnboarding(true,true)',routes);
const activeStep=()=>{
 const cards=Array.from(dialog.querySelectorAll('.feature-paths li'));
 assert.equal(cards.filter(node=>!node.hidden).length,1);
 return cards.findIndex(node=>!node.hidden);
};
function swipe(dx,dy=0){
 const target=dialog.querySelector('.feature-paths li:not([hidden]) button');
 const fire=(type,touches,changedTouches=[])=>{
  const e=new win.Event(type,{bubbles:true,cancelable:true});
  Object.assign(e,{touches,changedTouches});
  target.dispatchEvent(e);return e.defaultPrevented;
 };
 fire('touchstart',[{clientX:140,clientY:75}]);
 return fire('touchend',[],[{clientX:140+dx,clientY:75+dy}]);
}
assert.equal(activeStep(),0);assert.equal(swipe(-19),false);assert.equal(swipe(-50,90),false);assert.equal(activeStep(),0);
assert.equal(swipe(-100),true);assert.equal(activeStep(),1);
assert.equal(swipe(100),true);assert.equal(activeStep(),0);
doc.documentElement.dir='rtl';swipe(90);assert.equal(activeStep(),1);doc.documentElement.dir='ltr';
assert.equal(invites,1);
dialog.querySelector('[data-step="1"]').click();assert.equal(activeStep(),2);
dialog.querySelector('.feature-paths li:not([hidden]) [data-go]').click();
assert.equal(routes.location.hash,'#quran?surah=2&ayah=20');assert.equal(dialog.open,false);
doc.querySelector('[data-resume-guide]').click();assert.equal(dialog.open,true);assert.equal(activeStep(),2);
assert.equal(doc.querySelectorAll('.feature-return').length,0);
dialog.querySelector('.feature-guide').dispatchEvent(new win.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
assert.equal(activeStep(),3);
const origin=routes.location.hash;
dialog.querySelector('[data-go="#adhkar"]').click();event(win,'hashchange');assert.equal(dialog.open,false);
routes.location.hash=origin;event(win,'hashchange');assert.ok(dialog.open);assert.equal(activeStep(),3);
swipe(-90);swipe(-90);assert.equal(activeStep(),4);
assert.ok(!dialog.querySelector('.feature-steps [data-close]').hidden);
dialog.querySelector('.feature-steps [data-close]').click();assert.equal(dialog.open,false);
assert.equal(doc.querySelector('.feature-return'),null);
await win.happyDOM.close();
console.log('PASS returning and new users, legacy flag, 8 languages, both audiences, dismiss, reload, delayed and blocked presentation');
