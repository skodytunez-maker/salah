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
const pending=new Set();
const start=(saved,allowed=true,first=false,hash='#home')=>{
 const ctx=vm.createContext({...ui,window:win,document:doc,settings:first?{onboarded:false}:settings,
  location:{hash},currentRoute:hash==='#quran'?'quran':'home',
  read:(k,f)=>saved.get(k)??f,write:(k,v)=>saved.set(k,v),
  personalDataAllowed:()=>allowed,foregroundAudioBusy,cityDialog:()=>assert.fail('unexpected city prompt'),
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
  assert.equal(dialog.textContent.includes(ajr),allowed);
  assert.equal(dialog.textContent.includes(lang.t('onboardingUi.radioHome')),allowed);
  assert.ok(dialog.textContent.includes(lang.t('onboardingUi.resumeVerse')));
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
await win.happyDOM.close();
console.log('PASS returning and new users, legacy flag, 8 languages, both audiences, dismiss, reload, delayed and blocked presentation');
