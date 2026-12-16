import assert from 'node:assert/strict';
import{Window}from '../tests/staff/node_modules/happy-dom/lib/index.js';

const w=new Window({url:'https://salah.invalid/salah/#settings'}),doc=w.document;
Object.assign(globalThis,{window:w,document:doc,localStorage:w.localStorage,location:w.location});
globalThis.matchMedia=()=>({matches:false});globalThis.isSecureContext=true;globalThis.PushManager=function(){};
let permissionRequests=0,settingsWrites=0,posted=0;
globalThis.Notification={permission:'granted',requestPermission:async()=>{permissionRequests++;return 'granted';}};
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{userAgent:'Chrome',platform:'Win32',serviceWorker:{getRegistration:async()=>({active:true,pushManager:{getSubscription:async()=>null}})}}});
globalThis.fetch=async(_url,options={})=>{if(options.method==='POST')posted++;return new Response(JSON.stringify({publicKey:Buffer.from([4,...Array(64).fill(1)]).toString('base64url')}));};
const{createReminders}=await import('../dist/js/reminders.js');
const host=doc.createElement('main');doc.body.append(host);
const quietPrayers=Object.fromEntries(['Fajr','Dhuhr','Asr','Maghrib','Isha'].map(key=>[key,{atTime:false,beforeMinutes:0,adhan:false}]));
let settings={city:{name:'Тюмень',latitude:57.1522,longitude:65.5272,timezone:'Asia/Yekaterinburg'},school:0,reminders:{enabled:true,prayers:quietPrayers,dhikr:{enabled:false,days:3,since:0}}};
const before=JSON.stringify(settings);
const make=()=>createReminders({getSettings:()=>settings,updateSettings:patch=>{settingsWrites++;settings={...settings,...patch};return true;},getContext:()=>({today:'2026-11-14',cityKey:'fixture',timeZone:settings.city.timezone,timingsFor:()=>({})})});
let reminders=make();reminders.mountSettings(host);
for(let i=0;i<8;i++)await new Promise(resolve=>setImmediate(resolve));
assert.equal(host.querySelector('[data-reminder-control="dhikr-days"]'),null,'Daily reminders have no frequency selector');
assert.match(host.querySelector('.reminder-dhikr').textContent,/кажд|ежеднев/i);
assert.equal(host.querySelector('[data-reminder-control="dhikr-enabled"]').checked,false,'Rendering retains the existing category opt-out');
assert.equal(JSON.stringify(settings),before);assert.equal(settingsWrites,0,'Rendering does not silently opt anyone in');
assert.equal(permissionRequests,0,'Opening daily settings never asks for permission');assert.equal(posted,0);
for(const enabled of [true,false]){
 const control=host.querySelector('[data-reminder-control="dhikr-enabled"]');control.checked=enabled;control.dispatchEvent(new w.Event('change',{bubbles:true}));
 assert.equal(settings.reminders.dhikr.enabled,enabled);assert.equal(settings.reminders.dhikr.days,1);assert.equal(settings.reminders.enabled,true);
 assert.equal(permissionRequests,0,'Changing the existing daily toggle does not ask for OS permission');
 assert.equal(host.querySelector('[data-reminder-control="dhikr-days"]'),null);
}
const master=host.querySelector('[data-reminder-control="enabled"]');master.checked=false;master.dispatchEvent(new w.Event('change',{bubbles:true}));
assert.equal(settings.reminders.enabled,false);assert.equal(settings.reminders.dhikr.enabled,false);
reminders.destroy();reminders=make();reminders.mountSettings(host);
assert.equal(host.querySelector('[data-reminder-control="enabled"]').checked,false);assert.equal(host.querySelector('[data-reminder-control="dhikr-enabled"]').checked,false);assert.equal(host.querySelector('[data-reminder-control="dhikr-enabled"]').disabled,true);
assert.equal(permissionRequests,0);assert.equal(posted,0,'Changing local choices never sends an unsolicited test push');
reminders.destroy();host.remove();
// Ordinary Isha still notifies. While radio owns playback it must not
// also ask the listener to unlock a second HTML audio element.
const wall=Date.now;
globalThis.Audio=class{addEventListener(){} pause(){} removeAttribute(){} load(){}};
try{
 for(const radioActive of [true,false]){
  const at=Date.parse('2026-12-16T17:59:00+05:00');
  let stamp=at-1000,asked=0,notices=0;
  Date.now=()=>stamp;
  const config={...settings,reminders:{enabled:true,prayers:{...quietPrayers,Isha:{atTime:true,adhan:true}}}};
  const local=createReminders({getSettings:()=>config,toast:()=>notices++,
   radioAdhan:event=>{if(event.key==='Isha'&&event.at===at)asked++;return radioActive;},
   getContext:()=>({today:'2026-12-16',cityKey:'test-'+radioActive,timeZone:config.city.timezone,
    timingsFor:day=>day==='2026-12-16'?{Isha:at}:{}})});
  local.tick();await new Promise(r=>setImmediate(r));
  stamp=at+300;local.tick();await new Promise(r=>setImmediate(r));
  assert.equal(asked,1);assert.equal(notices,1);
  assert.equal(!!doc.querySelector('.reminder-player:not([hidden]) .reminder-player-play:not([hidden])'),!radioActive);
  local.destroy();
 }
}finally{Date.now=wall;delete globalThis.Audio;}
console.log('PASS Isha reminder keeps its notification, only asks for manual playback outside active radio');
await w.happyDOM.close();
console.log('PASS: daily information replaces the interval selector; existing category/master opt-outs survive rendering, edits and remounting without automatic permission requests or push messages. Isolated DOM only.');
