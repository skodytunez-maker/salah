import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {togetherCode,QURAN_SHARE_BASE} from '../dist/js/quran-listen-share-core.js';
import qr from '../dist/js/vendor/qrcode-generator.js';
const source=readFileSync('dist/js/listen-together.js','utf8').replace(/^import .*$/gm,'').replace(/export /g,'')
 .replace("import('./vendor/qrcode-generator.js')","Promise.resolve({default:qr})");
const flush=()=>new Promise(r=>setImmediate(r));
for(const type of ['radio','quran'])for(const host of [true,false]){
 const w=new Window({url:'https://fixture.invalid/#home'}),d=w.document;
 const id=crypto.randomUUID(),renewed=crypto.randomUUID(),user=crypto.randomUUID();
 const room={id,source:type,host,control:host,nick:'Host',active:true,count:3,link:false,...(host?{renewable:true}:{})};
 const actions=[],shared=[],received=[],times=[];
 let joined=host,hold,now=1700000000000,tick,lost=false,blocked=false;
 const state=()=>joined?{room:{...room},total:host?0:8000,contacts:[],peers:[]}:{total:0,contacts:[]};
 const context=vm.createContext({window:w,document:d,location:w.location,history:w.history,crypto,queueMicrotask,
  Date:{now:()=>now},setInterval:fn=>{tick=fn},setTimeout:()=>1,clearTimeout(){},navigator:{onLine:true,share:async v=>shared.push(v.url)},
  esc:x=>String(x),localStorage:w.localStorage,personalDataAllowed:()=>true,togetherCode,QURAN_SHARE_BASE,qr,
  radioListeningState:()=>host&&type==='radio'?{status:'playing'}:null,subscribeRadioListening(){}});
 const api=vm.runInContext(source+';initTogether',context)({
  playback:{state:{status:host&&type==='quran'?'playing':'paused'},subscribe(){}},
  getAccount:()=>({userId:user,signedIn:true}),getClient:()=>null,credit:(_,v)=>received.push(v.total),
  request:async(_,__,p)=>{
   actions.push(p.op);
   if(p.op==='preview')return {preview:{id:renewed,nick:'Host',source:type}};
   if(p.op==='pulse'){
    times.push(p.ms);
    if(!blocked){blocked=true;await new Promise(r=>hold=r)}
    else if(!lost){lost=true;throw Error('unavailable')}
   }
   if(p.op==='renew'){assert.equal(p.room,id);room.inviteCode=renewed;throw Error('unavailable')}
   if(p.op==='join'){assert.equal(p.room,renewed);joined=true;throw Error('unavailable')}
   return state();
  }
 });
 const button=op=>d.querySelector('[data-lt="'+op+'"]');
 await flush();
 if(host){
  d.body.insertAdjacentHTML('beforeend','<button data-together="'+type+'"></button>');
  d.querySelector('[data-together]').click();await flush();
  assert.match(d.body.textContent,/3 из 10/);assert.equal(button('renew').disabled,false);
  button('renew').click();button('renew').click();hold();await flush();
  assert.equal(actions.filter(x=>x==='renew').length,1);
  assert.ok(d.querySelector('.lt-qr svg'));button('share').click();await flush();
  assert.deepEqual(shared,[QURAN_SHARE_BASE+'#quran?invite='+renewed]);
  now+=2000;api.measured(type,2);await flush();
  assert.ok(lost);assert.match(d.body.textContent,/Повторяем/);
  now+=2000;api.measured(type,2);await flush();
  assert.deepEqual(times.slice(-2),[2000,4000]);assert.doesNotMatch(d.body.textContent,/Повторяем/);
  room.count=10;now+=6000;tick();await flush();
  assert.match(d.body.textContent,/Все места заняты/);assert.ok(!button('share')&&!button('renew'));
 }else{
  w.location.hash='#quran?invite='+renewed;await flush();if(!button('join'))w.dispatchEvent(new w.Event('hashchange'));await flush();
  button('join').click();await flush();
  assert.equal(actions.filter(x=>x==='join').length,1);
  assert.ok(!button('renew')&&!button('share')&&button('leave'));
  assert.equal(received.at(-1),8000);
 }
 assert.equal(actions.includes('leave'),false);
 await w.happyDOM.close();
}
console.log('PASS: QR renewal during pulse, fresh share, lost replies, cumulative retry, capacity and guest controls on Quran and Radio');
