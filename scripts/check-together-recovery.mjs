// Exercise the actual invitation subscription and polling loop with a virtual clock.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync('dist/js/listen-together.js','utf8').replace(/^import .*$/gm,'').replace(/export /g,'');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
for(const mode of ['unavailable','auth','closed','permanent','late']){
 let now=0,tick,account='guest',tries=0,resolve,active=0,peak=0;
 const jobs=[],channels=[],removed=[];
 const window=new EventTarget(),document=Object.assign(new EventTarget(),{hidden:false,querySelector:()=>null});
 const ctx=vm.createContext({window,document,location:{hash:'#home'},crypto,navigator:{onLine:true},
  localStorage:{getItem:()=>null},queueMicrotask,Date:{now:()=>1700000000000+now},
  setInterval(fn,ms){assert.equal(ms,2000);tick=fn;},
  personalDataAllowed:()=>true,togetherCode:()=>null,subscribeRadioListening(){},radioListeningState:()=>null});
 const client={
  realtime:{async setAuth(){
   if(mode==='auth'&&tries===1||mode==='permanent')throw Error('offline');
   if(mode==='late'&&tries===1)await new Promise(r=>{resolve=r;});
  }},
  removeChannel(channel){removed.push(channel);},
  channel(name,options){
   assert.equal(name,'salah-together:'+account);assert.equal(options.config.private,true);
   const channel={on(type,filter,fn){
    assert.equal(type,'broadcast');assert.equal(filter.event,'refresh');this.event=fn;return this;
   },subscribe(fn){this.state=fn;channels.push(this);fn('SUBSCRIBED');}};
   return channel;
  }
 };
 vm.runInContext(source+';initTogether',ctx)({
  playback:{state:{status:'paused'},subscribe(){}},getAccount:()=>({userId:account,signedIn:true}),
  getClient:()=>{tries++;return mode==='unavailable'&&tries===1?null:client;},credit(){},
  request:async(_,id,p)=>{assert.equal(id,account);assert.equal(p.op,'status');
   peak=Math.max(peak,++active);jobs.push({id,at:now});await flush();active--;return {contacts:[{id:'one'}]};}
 });
 async function settle(){await flush();await flush();await flush();}
 async function advance(ms){const end=now+ms;while(now<end){now+=2000;tick();await settle();}}
 await settle();
 if(mode==='closed'){assert.equal(channels.length,1);channels[0].state('CLOSED');}
 if(mode==='late'){
  account='other';window.dispatchEvent(new Event('salah:counter-status'));await settle();resolve();await settle();
  assert.equal(channels.length,1,'late setup cannot subscribe the previous account');
 }
 if(mode==='permanent'){
  await advance(120000);
  assert.ok(tries>=3&&tries<=6,'bounded retries: '+tries);assert.ok(jobs.length>=25,'fallback polling');
 }else{
  await advance(8000);
  assert.equal(channels.length,mode==='closed'?2:1,mode+' should regain invitation delivery on the same screen');
  const current=channels.at(-1),start=jobs.length;
  if(mode==='closed'){channels[0].event();await settle();assert.equal(jobs.length,start);}
  current.event();await settle();assert.equal(jobs.length,start+1,'refresh promptly reads invitation');
  document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));await settle();
  assert.ok(removed.includes(current));current.event();await advance(16000);
  assert.equal(jobs.length,start+1,'no requests while hidden');
  document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));await settle();
  assert.equal(channels.length,mode==='closed'?3:2);
 }
 assert.equal(peak,1);console.log('PASS',mode,'attempts',tries,'reads',jobs.length);
}
