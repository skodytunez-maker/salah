// Run two isolated clients against a deterministic, cumulative test ledger.
// No access to accounts, device audio, storage outside the fixture, or the network.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync('dist/js/listen-together.js','utf8').replace(/^import .*$/gm,'').replace(/export /g,'');
// A pending auth lock cannot monopolise the single transport slot. A late
// resolution must not submit an old pulse or a second invitation.
for(const op of ['pulse','invite','status']){
 const jobs=new Map(),posts=[];
 let serial=0,unlock,outcome='';
 const sandbox=vm.createContext({OWNER_PROJECT_URL:'https://example.invalid',OWNER_PUBLIC_KEY:'test',AbortController,
  setTimeout:(fn,delay)=>{jobs.set(++serial,{fn,delay});return serial;},clearTimeout:id=>jobs.delete(id),
  fetch:async(_,init)=>{posts.push(JSON.parse(init.body).payload.op);return {ok:true,json:async()=>({ok:true})};}});
 const transport=vm.runInContext(source+';transport',sandbox);
 const session={data:{session:{user:{id:'guest'},access_token:'test'}}};
 const locked=new Promise(resolve=>{unlock=resolve;});
 const client=()=>({auth:{getSession:()=>locked}});
 const pending=transport(client,'guest',{op}).then(()=>{outcome='unexpected';},()=>{outcome='timeout';});
 const drain=()=>new Promise(resolve=>setImmediate(resolve));
 await drain();
 const guard=[...jobs.values()].find(x=>x.delay>0&&x.delay<=12000);
 assert.ok(guard,op+' needs a deadline while waiting for session');
 guard.fn();await drain();
 assert.equal(outcome,'timeout');await pending;
 await transport(()=>({auth:{getSession:async()=>session}}),'guest',{op:'status'});
 unlock(session);await drain();
 assert.deepEqual(posts,['status'],'no late side effects after timeout');
 assert.equal(jobs.size,0);
}
console.log('PASS stalled session expires, next call succeeds and old session cannot submit');
for(const kind of ['quran','radio']){
 let now=0,serial=0,total=0,active=true,joined=true,audio=true,delay=120;
 const timers=new Map();
 function plan(fn,ms,repeat=0){const id=++serial;timers.set(id,{fn,time:now+ms,repeat});return id;}
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 async function until(t){
  await flush();
  while(true){
   const next=[...timers.entries()].sort((a,b)=>a[1].time-b[1].time)[0];
   if(!next||next[1].time>t)break;
   const [id,e]=next;now=e.time;
   if(e.repeat)e.time+=e.repeat;else timers.delete(id);
   e.fn();await flush();
  }
  now=t;await flush();
 }
 function client(host){
  const window=new EventTarget(),document=Object.assign(new EventTarget(),{hidden:false,querySelector:()=>null});
  let notify,inflight=0,peak=0;
  const playback={get state(){return {status:host&&audio&&kind==='quran'?'playing':'paused'};},subscribe(fn){notify=fn;}};
  const calls=[],credits=[],user=host?'owner':'invited';
  const context=vm.createContext({window,document,location:{hash:'#quran?view=reciters&filter=salah-top'},
   crypto,navigator:{onLine:true},localStorage:{getItem:()=>null},queueMicrotask,
   Date:{now:()=>1700000000000+now},setInterval:(fn,n)=>plan(fn,n,n),setTimeout:plan,clearTimeout:id=>timers.delete(id),
   personalDataAllowed:()=>true,togetherCode:()=>null,subscribeRadioListening(){},
   radioListeningState:()=>kind==='radio'&&host&&audio?{status:'playing'}:null});
  const init=vm.runInContext(source+';initTogether',context);
  const api=init({playback,getAccount:()=>({userId:user,signedIn:true}),getClient:()=>null,
   credit:(id,data)=>{assert.equal(id,user);if(!host)credits.push({at:now,ms:data.total});},
   request:async(_client,id,p)=>{
    assert.equal(id,user);calls.push({at:now,...p});peak=Math.max(++inflight,peak);
    const lag=delay;
    await new Promise(resolve=>plan(resolve,lag/2));
    if(p.op==='pulse'){assert(host);total=Math.max(total,p.ms);active=!p.paused;}
    const reply={room:joined?{id:'one',source:kind,active,host,control:host,count:2}:null,
     ...(!host?{total,days:{}}:{}),...(p.circle?{peers:[],contacts:[]}:{})};
    await new Promise(resolve=>plan(resolve,lag/2));inflight--;return reply;
   }});
  return {api,calls,credits,document,notify:()=>notify(),peak:()=>peak};
 }
 const owner=client(true);await until(200);const guest=client(false);
 const advance=()=>owner.api.measured(kind,.25);
 for(let i=1;i<=24;i++){await until(i*250);advance();}
 await until(6440);
 assert.deepEqual(guest.credits.filter(x=>x.ms>0).map(x=>x.ms),[1000,2000,3000,4000,5000,6000],kind+' confirmed guest seconds');
 assert.ok(guest.credits.find(x=>x.ms>0).at<=1500);
 assert.equal(owner.calls.filter(x=>x.op==='pulse').length,6);
 assert.ok(owner.calls.some(p=>!p.circle)&&guest.calls.some(p=>!p.circle),'Light updates skip the roster');
 audio=false;owner.notify();await until(9500);
 assert.equal(total,6000);assert.equal(active,false);assert.equal(guest.credits.at(-1).ms,6000);
 audio=true;owner.notify();await until(9700);
 delay=1500;guest.document.hidden=true;guest.document.dispatchEvent(new Event('visibilitychange'));
 const reads=guest.calls.length;
 for(let i=1;i<=16;i++){await until(9700+i*250);advance();}
 assert.equal(guest.calls.length,reads);assert.equal(guest.peak(),1);assert.equal(owner.peak(),1);
 delay=120;guest.document.hidden=false;guest.document.dispatchEvent(new Event('visibilitychange'));
 await until(16400);assert.equal(guest.credits.at(-1).ms,10000,'Resume takes latest absolute total once');
 joined=false;await until(19500);const ended=guest.calls.length;
 await until(25000);assert.equal(guest.calls.length,ended,'No fast requests outside a room');
 console.log('PASS',kind,'guest 1Hz, pause, slow connection, hidden/resume and end');
}
