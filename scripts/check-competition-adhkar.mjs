// Public Top sender. All time, account, network and playback inputs are local fixtures.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {createActivityReporter,activityView} from '../dist/js/activity-presence-core.js';
import {createPlaybackPresenceReporter} from '../dist/js/listener-presence-core.js';
import {createCompetitionFastProgress,wholeCompetitionSnapshot} from '../dist/js/competition-fast-progress.js';
import {createListeningMeter,listeningDayKey} from '../dist/js/reciter-popularity-core.js';
const moduleText=async file=>(await fs.readFile(new URL('../dist/js/'+file+'.js',import.meta.url),'utf8')).replace(/^import.*\n/gm,'').replace(/export /g,'');
const id='11111111-1111-4111-8111-111111111111',voice='ar.alafasy',getAccount=()=>({userId:id,signedIn:true});
let clock=Date.UTC(2026,11,18,7,30),blocked=false,sequence=0,remote=0,lastPlaying=-Infinity;
const day=listeningDayKey(clock),now=()=>clock,timers=new Map(),delayed=[],packets=[],activity=[];
const schedule=(fn,ms=0)=>{timers.set(++sequence,{fn,at:clock+ms});return sequence;},cancel=id=>timers.delete(id);
async function drain(){
 for(let n=0;n<10;n++){await new Promise(r=>setImmediate(r));for(const [id,t] of timers)if(t.at<=clock){cancel(id);t.fn();}}
}
const win=new EventTarget(),doc=Object.assign(new EventTarget(),{hidden:false,querySelector:s=>s==='.adhkar-shell'&&route.hash==='#adhkar'}),route={hash:'#quran'};
const playback={state:{reciter:voice,surah:{number:7},status:'playing',positionSeconds:364},subscribe(fn){this.notify=fn;fn();}};
const auth={getSession:async()=>{if(blocked)await new Promise(resolve=>delayed.push(resolve));return {data:{session:{user:{id},access_token:'fixture'}}};}};
const fetch=async(url,{body,signal})=>{
 assert.equal(signal.aborted,false);
 if(!body)return {ok:true,json:async()=>({enabled:true,id,mode:'initial'})};
 const p=JSON.parse(body);packets.push(p);
 if(p.action==='presence')lastPlaying=p.playing?clock:-Infinity;
 else remote=Math.max(remote,p.totals[voice]);
 return {ok:true,json:async()=>({ok:true,progressVersion:1,accepted:true})};
};
const opts={now,schedule,cancel};
const context=vm.createContext({window:win,document:doc,navigator:{onLine:true},Date:class extends Date{static now(){return clock;}},Event,Intl,crypto,AbortController,
 AbortSignal:{timeout(ms){const c=new AbortController();schedule(()=>c.abort(),ms);return c.signal;}},
 setTimeout:schedule,clearTimeout:cancel,setInterval(){},personalDataAllowed:()=>true,RECITERS:[{id:voice}],OWNER_PROJECT_URL:'https://fixture.invalid',OWNER_PUBLIC_KEY:'fixture',
 createCompetitionFastProgress:o=>createCompetitionFastProgress({...o,...opts}),wholeCompetitionSnapshot,fetch,read:()=>id,write:()=>true,listeningDayKey,
 subscribeRadioListening(){},radioListeningState:()=>null,createPlaybackPresenceReporter:o=>createPlaybackPresenceReporter({...o,...opts})});
const api=vm.runInContext(await moduleText('competition-client')+'\n'+await moduleText('listener-presence')+'\n;({initCompetition,initListenerPresence,syncCompetitionNow})',context);
const counter={totals:{[voice]:364},days:{[day]:{[voice]:364}}};
const meter=createListeningMeter({onProgress:(key,n)=>{counter.totals[key]+=n;counter.days[day][key]+=n;win.dispatchEvent(new Event('salah:personal-listening-progress'));}});
const markers=createActivityReporter({...opts,getIdentity:()=>({id,scope:id}),getView:()=>activityView(doc,route,playback.state),eligible:()=>true,send:p=>activity.push(p)});
api.initCompetition({getAccount,getClient:()=>({auth}),getSnapshot:()=>counter,isEnabled:()=>true});
api.initListenerPresence({getAccount,playback,isEnabled:()=>true});
meter.sample(playback.state,clock,true);await drain();
const advance=async n=>{for(let i=0;i<n;i++){
 clock+=1000;playback.state.positionSeconds++;meter.sample(playback.state,clock,true);playback.notify();
 if((playback.state.positionSeconds-364)%15===0)void api.syncCompetitionNow();
 await drain();
}};
await advance(5);assert.equal(counter.totals[voice],369);assert.equal(remote,365,'First point is immediate, further seconds are pending');assert.ok(clock-lastPlaying<45000);
route.hash='#adhkar';win.dispatchEvent(new Event('hashchange'));markers.counted(id);await advance(9);
assert.equal(activity.at(-1).active,true);
blocked=true;await advance(8);assert.ok(delayed.length>=2);
route.hash='#home';win.dispatchEvent(new Event('hashchange'));markers.sample();blocked=false;
await advance(56);
assert.equal(counter.totals[voice],442);
win.dispatchEvent(new Event('salah:personal-listening-final'));await drain();
assert.equal(activity.at(-1).kind,'dhikr');assert.equal(activity.at(-1).active,false);
assert.ok(clock-lastPlaying<45000,'Quran badge must recover after leaving Adhkar despite a stuck session lookup');
assert.equal(remote,442,'Recover only the measured 78 seconds on top of 6:04');
assert.equal(packets.filter(p=>p.action==='presence'&&!p.playing).length,0);
const before=packets.length;for(const resolve of delayed)resolve();await drain();
assert.equal(packets.length,before,'Late session callbacks must not send stale requests');
playback.state.status='paused';playback.notify();await drain();assert.equal(lastPlaying,-Infinity);
assert.equal(remote,442);
console.log('PASS Quran → Adhkar → Home, session timeout, independent badges, 364 + 78 = 442, late callbacks, pause');
