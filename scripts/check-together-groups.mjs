// Virtual time and an absolute in-memory ledger. No network, accounts or real playback.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync('dist/js/listen-together.js','utf8').replace(/^import .*$/gm,'').replace(/export /g,'');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
for(const kind of ['radio','quran'])for(const count of [2,5,10]){
 let now=0,id=0,total=0,running=true,active=true,delay=120,ended=false,drop=false;
 const timers=new Map(),calls=[];
 function plan(fn,n,repeat=0){
  timers.set(++id,{fn,at:now+n,repeat});return id;
 }
 async function advance(t){
  await flush();
  while(true){
   const next=[...timers.entries()].sort((a,b)=>a[1].at-b[1].at)[0];
   if(!next||next[1].at>t)break;
   const [key,e]=next;now=e.at;
   if(e.repeat)e.at+=e.repeat;else timers.delete(key);
   e.fn();await flush();
  }
  now=t;await flush();
 }
 function client(i){
  const host=i===0,user='client'+i,window=new EventTarget();
  const document=Object.assign(new EventTarget(),{hidden:false,querySelector:()=>null});
  const navigator={onLine:true};
  const credits=[];let inflight=0,notify;
  const playback={get state(){return {status:host&&running&&kind==='quran'?'playing':'paused'};},subscribe(fn){notify=fn;}};
  const context=vm.createContext({window,document,location:{hash:'#quran?filter=salah-top'},
   crypto,navigator,localStorage:{getItem:()=>null},queueMicrotask,
   Date:{now:()=>1700000000000+now},setInterval:(fn,n)=>plan(fn,n,n),setTimeout:plan,clearTimeout:key=>timers.delete(key),
   personalDataAllowed:()=>true,togetherCode:()=>null,subscribeRadioListening(){},
   radioListeningState:()=>kind==='radio'&&host&&running?{status:'playing'}:null});
  const api=vm.runInContext(source+';initTogether',context)({
   playback,getAccount:()=>({userId:user,signedIn:true}),getClient:()=>null,
   credit:(id,data)=>{assert.equal(id,user);if(!host)credits.push({at:now,ms:data.total});},
   request:async(_,id,p)=>{
    assert.equal(id,user);assert.equal(++inflight,1);calls.push({at:now,i,...p});
    const lag=delay;
    await new Promise(resolve=>plan(resolve,lag/2));
    if(p.op==='pulse'){
     assert(host);assert.ok(p.ms>=total);total=p.ms;active=!p.paused;
    }else assert.equal(p.op,'status');
    const reply={room:ended?null:{id:'one',source:kind,active,host,control:host,count},
     ...(!host?{total,days:{}}:{}),...(p.circle?{peers:[],contacts:[]}:{})};
    await new Promise(resolve=>plan(resolve,lag/2));inflight--;
    if(drop&&p.op==='pulse'){drop=false;throw Error('lost acknowledgement');}
    return reply;
   }});
  return {api,credits,notify:()=>notify(),online(value){navigator.onLine=value;window.dispatchEvent(new Event(value?'online':'offline'));}};
 }
 const owner=client(0);await advance(200);
 const guests=Array.from({length:count-1},(_,i)=>client(i+1));
 const play=async(seconds)=>{const start=now;for(let i=1;i<=seconds*4;i++){await advance(start+i*250);owner.api.measured(kind,.25);}};
 const allAt=ms=>{assert.equal(total,ms);for(const g of guests)assert.equal(g.credits.at(-1).ms,ms);};
 await advance(250);await play(60);await advance(61900);
 allAt(60000);
 const minute=calls.filter(c=>c.at>=1000&&c.at<61000);
 const requests=minute.length,full=minute.filter(c=>c.circle).length;
 assert.ok(requests<=count*61&&full<=count*13);
 running=false;owner.notify();await advance(68000);assert.equal(active,false);allAt(60000);
 running=true;owner.notify();await advance(68500);
 guests[0].online(false);drop=true;delay=1500;await play(12);assert.equal(drop,false);
 assert.equal(guests[0].credits.at(-1).ms,60000);
 delay=120;guests[0].online(true);await advance(87000);allAt(72000);
 ended=true;await advance(95500);const last=calls.length;await advance(102000);
 assert.equal(calls.length,last);allAt(72000);
 console.log(JSON.stringify({kind,count,requests,full,perGuestMs:72000}));
}
