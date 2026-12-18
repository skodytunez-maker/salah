import {PGlite} from '../tests/staff/node_modules/@electric-sql/pglite/dist/index.js';
import assert from 'node:assert/strict';
const chatStyles=await readFile(new URL('../dist/css/radio-preview.css',import.meta.url),'utf8');
import {readFile} from 'node:fs/promises';
import {execute,validate,access} from '../supabase/functions/radio-studio/studio.mjs';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {withAudience} from '../supabase/functions/radio-program/core.mjs';
import {watchRadioHome} from '../dist/js/radio-broadcast.js';
import {mountStudio} from '../dist/js/radio-studio.js';
import {setInterfaceLanguage} from '../dist/js/i18n.js';
const db=new PGlite(),uuid=()=>crypto.randomUUID();
await db.exec('create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,raw_user_meta_data jsonb);create schema salah_radio_private;create schema salah_push_private;create table salah_push_private.devices(id uuid primary key);');
for(const f of ['20261216054000_radio_program','20261216061000_radio_studio','20261216105924_radio_audience'])await db.exec(await readFile(new URL('../supabase/migrations/'+f+'.sql',import.meta.url),'utf8'));
await db.exec('set role anon');await assert.rejects(db.query('select * from salah_radio_private.audience'),/permission denied/);await assert.rejects(db.query('select * from salah_radio_private.messages'),/permission denied/);await db.exec('reset role');
const sql=conn=>async(parts,...values)=>{
 // postgres.js encodes parameters typed as jsonb even when already strings.
 values=values.map((v,i)=>parts[i+1].startsWith('::jsonb')?JSON.stringify(v):v);
 return (await conn.query(parts.reduce((q,s,i)=>q+(i?'$'+i:'')+s,''),values)).rows;
};
const start=async()=>(await db.query("select salah_radio_private.programme('start',null,'{\"hours\":6}') as p")).rows[0].p.live.id;
let id=await start();
const a=uuid(),b=uuid(),host=uuid(),other=uuid();
for(const u of [a,b])await db.query('insert into auth.users values($1,$2)',[u,{avatar_url:'https://example.test/private-photo.jpg',picture:'private-photo',nickname:u===a?'  Амир\u202e  ':'not-public@example.test'}]);
const run=(action,secret,params={},account=null)=>{
 const body={action,id,secret,...params};assert.ok(validate(body));
 return db.transaction(tx=>execute(sql(tx),body,{client:secret,account,media:true}));
};
assert.equal((await run('view',a)).state.listeners,0);
assert.equal((await run('view',a,{audible:true})).state.listeners,1);
assert.equal((await run('view',a,{audible:true})).state.listeners,1);
assert.equal((await run('desk',host)).state.listeners,1);
const headline=()=>withAudience(sql(db),{live:{id}});
assert.deepEqual(await headline(),{live:{id,listeners:1}});
assert.deepEqual(await withAudience(sql(db),{live:{id:b}}),{live:{id:b,listeners:0}});
assert.deepEqual(await withAudience(async()=>{throw Error('offline');},{live:{id}}),{live:{id}});
assert.deepEqual(await withAudience(null,{live:null}),{live:null});
assert.equal((await run('view',b,{audible:true})).state.listeners,2);
assert.equal((await headline()).live.listeners,2);
assert.equal((await run('view',b,{audible:false})).state.listeners,1);
assert.equal((await run('desk',host,{audible:true})).state.listeners,2);
assert.deepEqual(await run('pulse',a,{audible:false}),{ok:true});
assert.ok(!validate({action:'pulse',id,secret:a,audible:'true'}));
assert.ok(!validate({action:'pulse',id,secret:a}));
assert.deepEqual(await run('pulse',b,{audible:true}),{ok:true});
assert.equal((await run('view',a)).state.listeners,2);
await db.exec("update salah_radio_private.audience set seen=now()-interval '31 seconds'");
assert.equal((await headline()).live.listeners,0);
assert.equal((await run('view',a)).state.listeners,0);
assert.equal((await db.query('select * from salah_radio_private.audience')).rows.length,0);
for(const k of ['ident','mic','desk','decline','accept','ban','hour','day','remove','chat','restore','close','announce'])assert.equal(access(k),'staff');
assert.equal(access('confirm'),'account');assert.equal(access('unknown'),null);
assert.ok(!validate({action:'post',id,secret:a,body:' '.repeat(2)}));
assert.equal((await run('post',a,{body:'x'})).reason,'account');
const post=async u=>run('post',u,{body:'<script>test</script>'},u);
let state=(await post(a)).state;
assert.equal(state.messages[0].nickname,'Амир');
assert.doesNotMatch(JSON.stringify(state),/private-photo|avatar_url|picture/,'Chat must not expose profile photos');
assert.doesNotMatch(JSON.stringify((await run('view',b)).state),/private-photo|avatar_url|picture/,'Other listeners receive no profile photos');
assert.ok(!JSON.stringify(state).includes(a));
const {id:msg,author}=state.messages[0];assert.equal((await post(a)).reason,'slow');
assert.equal((await run('view',other)).state.messages.length,1);
await run('remove',host,{target:msg});assert.deepEqual((await run('view',other)).state.messages,[]);
await run('chat',host,{enabled:false});assert.equal((await post(b)).reason,'closed');await run('chat',host,{enabled:true});
const studio=(await run('mic',host)).state;assert.ok(studio.grant.publish);
assert.equal((await run('mic',other)).reason,'busy');
assert.equal((await run('listen',a)).state.grant.publish,false);
const ticket=(await run('call',a,{},a)).state.mine.ticket;
const ticket2=(await run('call',b,{},b)).state.mine.ticket;
assert.equal((await run('view',b)).state.queue,undefined);
assert.equal((await run('desk',host)).state.queue[0].nickname,'Амир');
assert.equal((await run('desk',host)).state.queue[1].nickname,'');
assert.ok(!JSON.stringify((await run('view',b)).state).includes('Амир'));
assert.equal((await run('confirm',a,{ticket},a)).reason,'closed');
await run('accept',host,{ticket});assert.equal((await run('accept',host,{ticket:ticket2})).reason,'busy');
assert.equal((await run('confirm',b,{ticket},b)).reason,'closed');
assert.equal((await run('confirm',a,{ticket},a)).state.grant.publish,true);
assert.equal((await run('view',b)).state.caller,ticket);
assert.equal((await run('view',b)).state.speaker.nickname,'Амир');
assert.equal((await run('hour',host,{target:author})).drop.caller,ticket);
assert.equal((await run('call',uuid(),{},a)).reason,'muted');
assert.equal((await run('desk',host)).state.blocked[0].nickname,'Амир');
await db.query('update auth.users set raw_user_meta_data=$1 where id=$2',[{nickname:'نور'},a]);
assert.equal((await run('desk',host)).state.blocked[0].nickname,'نور');
assert.equal((await run('view',b)).state.caller,null);
await run('day',host,{target:author});
assert.equal((await post(a)).reason,'muted');
await run('ban',host,{target:author});
assert.equal((await run('post',uuid(),{body:'a'},a)).reason,'banned');
await post(b);
await run('pulse',a,{audible:true});
await db.query("select salah_radio_private.programme('stop',$1,null)",[id]);
assert.equal((await run('view',other)).ended,true);
id=await start();
assert.equal((await db.query('select * from salah_radio_private.audience')).rows.length,0);
assert.deepEqual((await run('view',other)).state.messages,[]);
assert.equal((await post(a)).reason,'banned');
await run('restore',host,{target:author});
await db.exec("update salah_radio_private.participants set last_post=null,last_call=null");
assert.ok((await post(a)).state.messages.length===1);
await run('mic',host);
const w=new Window(),doc=w.document;globalThis.document=doc;setInterfaceLanguage('ru');
doc.body.innerHTML='<section class="radio-station"><section id="panel"></section></section>';
let posts=0,hearing=false;
let refresh,requests=0,stops=0,holds=0,releases=0,links=0;
w.setInterval=f=>{refresh=f;return 12;};w.clearInterval=()=>{};
Object.defineProperty(w.navigator,'mediaDevices',{value:{getUserMedia:async()=>{requests++;return {getAudioTracks:()=>[{stop(){stops++}}]};}}});
const handle=mountStudio(doc.querySelector('#panel'),{id,staff:false,allowed:()=>true,station:{audible:()=>hearing,listening:()=>false,holdSpeech(){holds++;return true;},releaseSpeech(){releases++;}},
 request:async body=>{if(body.action==='post')posts++;const result=await run(body.action,body.secret,body,a);const s=result.state||result;if(s.grant)s.token='test';return s;},
 transport:async()=>{links++;return {close(){},update(){}};}});
const sleep=()=>new Promise(r=>setTimeout(r,70));
const press=text=>{const btn=[...doc.querySelectorAll('button')].find(x=>x.textContent===text);assert.ok(btn,text);btn.click();};
await sleep();assert.equal(doc.querySelector('.rb-feed strong').textContent,'نور');assert.ok(!doc.querySelector('script'));assert.match(doc.querySelector('.rb-feed').textContent,/<script>/);
assert.equal(doc.querySelector('.rb-audience bdi').textContent,'0');
hearing=true;await refresh();
assert.equal(doc.querySelector('.rb-audience bdi').textContent,'1');
assert.equal(doc.querySelector('.rb-audience span').textContent,'Сейчас слушают');
hearing=false;await refresh();
assert.equal(doc.querySelector('.rb-audience bdi').textContent,'0');
assert.equal(doc.querySelector('.rb-chat').open,true);
assert.equal(doc.querySelector('.rb-chat-count').textContent,String(doc.querySelectorAll('.rb-feed article').length));
assert.equal(doc.querySelector('.rb-feed strong').dir,'auto');
assert.equal(doc.querySelector('.rb-feed p').dir,'auto');
assert.equal(doc.querySelector('.rb-chat-send').getAttribute('aria-label'),'Отправить');
assert.ok(doc.querySelector('.rb-feed .rb-initial').getAttribute('aria-hidden')==='true');
assert.equal(doc.querySelector('.rb-feed .rb-initial').textContent,'ن');
assert.equal(doc.querySelector('.rb-feed img,.rb-feed picture'),null);
const quick=doc.querySelector('.rb-phrases'),draft=doc.querySelector('.rb-chat input');

assert.ok(draft.matches('.rb-studio .rb-chat form>input'));
assert.ok(chatStyles.includes('.rb-studio .rb-chat form:focus-within{border-color:var(--rs'));
assert.ok(chatStyles.includes('.rb-studio .rb-chat form>input:focus{outline:none;box-shadow:none;border:0}'));

assert.equal(quick.hidden,false);
assert.equal(quick.querySelectorAll('button[type=button]').length,6);
assert.equal(quick.querySelector('button').textContent,'Ассаляму алейкум!');
press('Ассаляму алейкум!');
assert.equal(draft.value,'Ассаляму алейкум!');
assert.equal(doc.activeElement,draft);
press('Аминь');assert.equal(draft.value,'Ассаляму алейкум! Аминь');
await refresh();assert.equal(draft.value,'Ассаляму алейкум! Аминь');
assert.equal(posts,0,'Quick phrases must never send a message');
draft.value='я'.repeat(299);draft.dispatchEvent(new w.Event('input'));
assert.ok([...quick.querySelectorAll('button')].every(b=>b.disabled));
draft.value='';draft.dispatchEvent(new w.Event('input'));
await run('chat',host,{enabled:false});await refresh();
assert.equal(quick.hidden,true);
await run('chat',host,{enabled:true});await refresh();
assert.equal(quick.hidden,false);
setInterfaceLanguage('ar');doc.documentElement.lang='ar';await refresh();
press('السلام عليكم');assert.equal(draft.value,'السلام عليكم');assert.equal(posts,0);
draft.value='';setInterfaceLanguage('ru');doc.documentElement.lang='ru';await refresh();
const chatView=doc.querySelector('.rb-chat');
chatView.open=false;
await refresh();assert.equal(chatView.open,false,'Polling respects a manually collapsed chat');
chatView.open=true;
assert.equal(doc.querySelector('[data-mic-test]'),null);press('Позвонить в студию');await sleep();assert.equal(requests,0);
const waiting=(await run('desk',host)).state.queue[0];
await run('accept',host,{ticket:waiting.ticket});
await refresh();assert.equal(requests,0);
press('Включить микрофон и выйти в эфир');await sleep();
assert.equal(holds,1);assert.equal(requests,1);assert.equal(links,1);
await run('ban',host,{target:author});await refresh();
assert.equal(stops,1);assert.equal(releases,1);
assert.equal(doc.querySelector('[data-ident]'),null);
handle.dispose();
await run('close',host);
const cues=[];
const desk=mountStudio(doc.querySelector('#panel'),{id,staff:true,allowed:()=>true,
 station:{listening:()=>true,queueIdent:key=>cues.push(key)},
 request:async body=>(await run(body.action,body.secret,body)).state});
await sleep();
assert.ok(doc.querySelector('.rb-chat').open,'Staff chat opens with the studio');
press('Включить после суры');await sleep();
assert.deepEqual(cues,[id]);assert.equal(doc.querySelector('[data-ident]').disabled,true);
assert.equal(doc.querySelector('[data-ident]').textContent,'Команда отправлена','server acknowledgement alone is not a local playback event');
const first=(await run('view',other)).state.ident;
assert.ok(first>0);
assert.equal((await run('ident',host)).state.ident,first,'coalesce two admins');
await refresh();assert.deepEqual(cues,[id]);
desk.dispose();
const listener=mountStudio(doc.querySelector('#panel'),{id,staff:false,allowed:()=>true,
 station:{listening:()=>true,queueIdent:key=>cues.push(key)},
 request:async body=>(await run(body.action,body.secret,body)).state});
await sleep();assert.deepEqual(cues,[id],'no stale cue on join');
await db.exec("update salah_radio_private.studio set ident_at=now()-interval '30 seconds'");
await refresh();assert.equal((await run('view',other)).state.ident,0);
await run('ident',host);await refresh();await refresh();
assert.deepEqual(cues,[id,id],'remote listener receives next cue once');
listener.dispose();
assert.equal(doc.querySelector('.rb-audience'),null);
let hidden=false, fail=false;const actions=[];
Object.defineProperty(doc,'hidden',{get:()=>hidden,configurable:true});
const fallback=mountStudio(doc.querySelector('#panel'),{id,staff:false,allowed:()=>true,listeners:3,
 station:{audible:()=>false,listening:()=>false},request:async()=>{throw Error('offline');}});
await sleep();
assert.equal(doc.querySelector('.rb-audience bdi').textContent,'3');
fallback.updateAudience(0);
assert.equal(doc.querySelector('.rb-audience bdi').textContent,'0');
const nowBefore=Date.now;
try{
 Date.now=()=>nowBefore()+31000;
 await refresh();assert.equal(doc.querySelector('.rb-audience bdi').textContent,'…');
}finally{Date.now=nowBefore;}
fallback.dispose();
let deferPulse=null;
const background=mountStudio(doc.querySelector('#panel'),{id,staff:false,allowed:()=>true,
 station:{audible:()=>hearing,listening:()=>false},
 request:async body=>{actions.push(body.action);if(fail)throw Error('offline');
 if(body.action==='pulse'&&deferPulse){const wait=deferPulse;deferPulse=null;await wait;}
 const result=await run(body.action,body.secret,body);return result.state||result;}});
await sleep();
const parent=doc.querySelector('.radio-station').parentNode,detached=doc.querySelector('.radio-station');
const beforePark=actions.length;
const home=doc.createElement('section');doc.body.append(home);
home.innerHTML='<a class="home-radio-beacon"></a>';
const studioTick=refresh;
const audience=()=>home.querySelector('.radio-audience-count')?.lastElementChild.textContent;
const stopHome=watchRadioHome(home,async()=>{
 const {live}=await headline();
 return {now:900000,live:{...live,startedAt:1,endsAt:1000000}};
});
refresh=studioTick;await sleep();
assert.equal(audience(),'0');
 background.setParked(true);detached.remove();hearing=true;await refresh();await sleep();
 assert.deepEqual(actions.slice(beforePark),['pulse'],'Off-screen playback can report audio without polling chat');
 assert.equal(audience(),'1','Home should not wait a full polling cycle after the first playback report');
 hearing=false;await refresh();await sleep();
 assert.equal(audience(),'0','Mini player pause releases the listener');
 hearing=true;await refresh();await sleep();
 assert.equal(audience(),'1','Resume counts the listener once');
 // A lost network response must not make an attempted pause permanent.
 fail=true;hearing=false;await refresh();await sleep();
 assert.equal((await headline()).live.listeners,1);
 fail=false;await refresh();await sleep();
 assert.equal(audience(),'0','A lost pause report should retry while still paused');
 fail=true;hearing=true;await refresh();await sleep();
 fail=false;await refresh();await sleep();
 assert.equal(audience(),'1','Resume after a failed pulse must not wait 12 seconds');
 const acknowledged=actions.length;
 await refresh();await sleep();assert.equal(actions.length,acknowledged,'No repeated pulse after acknowledgement');
 hearing=false;await refresh();await sleep();
 let releaseStart;
 deferPulse=new Promise(resolve=>{releaseStart=resolve;});
 const beforeDelayed=actions.length;
 hearing=true;await refresh();hearing=false;await refresh();await refresh();
 assert.equal(actions.length,beforeDelayed+1,'While the server is slow, send only one concurrent pulse');
 releaseStart();await sleep();
 assert.equal(actions.length,beforeDelayed+2,'Only the latest state follows the delayed start');
 assert.equal((await headline()).live.listeners,0,'A delayed start must not overwrite a later pause');
 assert.equal(audience(),'0');
 hearing=true;await refresh();await sleep();
 assert.equal(audience(),'1');
 stopHome();home.remove();
 parent.append(detached);background.setParked(false);await sleep();
 assert.equal(actions.at(-1),'view');
 // Moving to a different radio tab must keep the playback count alive.
const airTab=doc.querySelector('.radio-station');
airTab.hidden=true;hearing=true;await refresh();await sleep();
assert.equal((await run('view',other)).state.listeners,1,'Playback in Programme counts');
airTab.hidden=false;await sleep();
hearing=false;await refresh();
assert.equal((await run('view',other)).state.listeners,0);
hidden=true;hearing=true;await refresh();await sleep();
assert.equal((await run('view',other)).state.listeners,1);
hidden=false;fail=true;await refresh();
assert.equal(doc.querySelector('.rb-audience').hidden,false);
assert.equal(doc.querySelector('.rb-audience bdi').textContent,'0','Keep the last confirmed value during a brief outage');
fail=false;await refresh();assert.equal(doc.querySelector('.rb-audience bdi').textContent,'1');
background.dispose();await sleep();
assert.equal((await run('view',other)).state.listeners,0);

{
 const actions=[],tracks=[],releases=[];
 let grant,disconnect,resolveLink,delayed=false,unavailable=true;
 const getTrack=()=>{
  const t={enabled:true,stops:0,stop(){this.stops++;this.readyState='ended';}};
  tracks.push(t);return {getAudioTracks:()=>[t]};
 };
 w.navigator.mediaDevices.getUserMedia=async()=>getTrack();
 w.AudioContext=class{
  createMediaStreamSource(){return {connect(){}};}
  createAnalyser(){return {getByteTimeDomainData(b){b.fill(136);}};}
  async resume(){}async close(){}
 };
 const studio=mountStudio(doc.querySelector('#panel'),{id,staff:true,allowed:()=>true,
  station:{listening:()=>true,holdSpeech(){return true;},releaseSpeech(ok){releases.push(ok);}},
  request:async body=>{
   actions.push(body.action);
   const result=await run(body.action,body.secret,body);
   const s=result.state||result;
   if(s.grant)s.token='mock';
   if(unavailable)s.media=false;
   return s;
  },
  transport:async(s,track,container,blocked,closed)=>{
   disconnect=closed;assert.equal(track.enabled,false,'Silent until transport is ready');
   if(delayed)await new Promise(r=>{resolveLink=r;});
   return {close(){},update(){}};
  }});
 await sleep();
 const hit=key=>{const b=doc.querySelector('[data-mic-'+key+']');assert.ok(b&&!b.disabled);b.click();};
 hit('test');await sleep();assert.ok(doc.querySelector('.rb-mic-level').value>0);
 assert.deepEqual(actions,['desk']);assert.equal(doc.querySelector('[data-mic-mute]'),null);
 hit('test');assert.equal(tracks[0].stops,1);
 unavailable=false;await refresh();
 press('Включить микрофон');await sleep();
 assert.equal(tracks.at(-1).enabled,true);
 hit('mute');assert.equal(tracks.at(-1).enabled,false);await refresh();
 assert.equal(tracks.at(-1).enabled,false,'Polling cannot unmute');
 hit('mute');assert.equal(tracks.at(-1).enabled,true);
 disconnect();await sleep();assert.equal(tracks.at(-1).stops,1);assert.deepEqual(releases,[true]);
 delayed=true;press('Включить микрофон');await sleep();
 const last=tracks.at(-1);assert.equal(last.enabled,false);
 studio.setParked(true);assert.equal(last.stops,1);
 resolveLink();await sleep();assert.equal(last.enabled,false);
 assert.deepEqual(releases,[true,false]);
 studio.setParked(false);await sleep();
 w.navigator.mediaDevices.getUserMedia=()=>new Promise(r=>{grant=r;});
 const before=actions.filter(a=>a==='mic').length;
 press('Включить микрофон');await sleep();studio.setParked(true);
 grant(getTrack());await sleep();assert.equal(tracks.at(-1).stops,1);
 assert.equal(actions.filter(a=>a==='mic').length,before,'Late permission never goes on air');
 studio.setParked(false);await sleep();
 const category={type:'playback'};
 Object.defineProperty(w.navigator,'audioSession',{value:category,configurable:true});
 let denied=0;
 w.navigator.mediaDevices.getUserMedia=async()=>{denied++;throw new DOMException('denied','NotAllowedError');};
 press('Включить микрофон');await sleep();assert.ok(doc.querySelector('[data-mic-test]'));
 assert.match(doc.querySelector('.rb-voice-note').textContent,/Разрешите/);
 assert.equal(denied,1);assert.equal(category.type,'playback');
 w.navigator.mediaDevices.getUserMedia=()=>new Promise(r=>{grant=r;});
 press('Включить микрофон');await sleep();assert.equal(category.type,'auto');
 studio.setParked(true);assert.equal(category.type,'playback');
 grant(getTrack());await sleep();assert.equal(tracks.at(-1).stops,1);
 delete w.navigator.audioSession;
 assert.equal(actions.filter(a=>a==='mic').length,before);
 studio.dispose();
}

// A local check must work with a playback-only audio session and a browser
// requiring AudioContext.resume() inside the original tap.
{
 const nav=w.navigator,states=[],events=[],calls=[];
 const session={type:'playback'};
 Object.defineProperty(nav,'audioSession',{value:session,configurable:true});
 let gesture=false,mode='ok',granted,level=136,track,contexts=0;
 w.AudioContext=class{
  constructor(){contexts++;}
  async resume(){events.push(gesture?'tap':'late');if(!gesture)throw Error('gesture');}
  createMediaStreamSource(){return {connect(){}};}
  createAnalyser(){return {getByteTimeDomainData(b){b.fill(level);}};}
  async close(){contexts--;}
 };
 const stream=()=>{track={enabled:true,readyState:'live',stop(){this.readyState='ended';}};return {getAudioTracks:()=>[track]};};
 nav.mediaDevices.getUserMedia=async()=>{
  states.push(session.type);
  if(mode==='denied')throw new DOMException('permission','NotAllowedError');
  if(mode==='retry'){mode='ok';throw new DOMException('busy','NotReadableError');}
  if(mode==='late')return new Promise(r=>{granted=r;});
  return stream();
 };
 const studio=mountStudio(doc.querySelector('#panel'),{id,staff:true,allowed:()=>true,
  station:{listening:()=>false},request:async({action})=>{
   calls.push(action);return {media:true,room:null,queue:[],blocked:[],messages:[],chat:true};
  }});
 await sleep();
 const hit=()=>{gesture=true;doc.querySelector('[data-mic-test]').click();gesture=false;};
 const status=()=>doc.querySelector('.rb-voice [data-mic-status]')?.textContent;
 hit();await sleep();
 assert.equal(states[0],'auto','Release playback-only category before microphone capture');
 assert.equal(events[0],'tap','Start audio context within original tap');
 assert.match(status(),/Звук есть/);assert.ok(doc.querySelector('.rb-mic-level').value>0);
 hit();assert.equal(session.type,'playback');assert.equal(contexts,0);assert.equal(track.readyState,'ended');
 mode='denied';hit();await sleep();assert.match(status(),/Разрешите/);
 assert.equal(session.type,'playback');assert.equal(contexts,0);
 mode='retry';hit();await new Promise(r=>setTimeout(r,380));
 assert.equal(states.length,4);assert.match(status(),/Звук есть/);
 hit();assert.equal(contexts,0);
 mode='late';hit();hit();granted(stream());await sleep();
 assert.equal(track.readyState,'ended');assert.equal(session.type,'playback');assert.equal(contexts,0);
 const startContext=w.AudioContext;
 w.AudioContext=undefined;mode='ok';hit();await sleep();
 assert.match(status(),/Не удалось/);assert.equal(session.type,'playback');
 w.AudioContext=startContext;
 const {createPlaybackAudioSession}=await import('../dist/js/playback-audio-session.js');
 session.type='auto';
 const player=createPlaybackAudioSession({nav,win:w,doc});
 player.setIntent(true);assert.equal(session.type,'playback');
 hit();await sleep();player.setIntent(false);hit();
 assert.equal(session.type,'auto','Do not reinstate playback after a player stops during a check');
 player.destroy();
 session.type='playback';level=128;
 const prevTimeout=w.setTimeout;
 let deadline;
 w.setTimeout=(fn,ms,...args)=>ms===30000?(deadline=fn,undefined):prevTimeout.call(w,fn,ms,...args);
 hit();await sleep();assert.match(status(),/Скажите/);
 deadline();assert.match(status(),/Звука нет/);
 assert.equal(track.readyState,'ended');assert.equal(contexts,0);
 w.setTimeout=prevTimeout;hit();await sleep();
 session.type='play-and-record';studio.setParked(true);
 assert.equal(session.type,'play-and-record');assert.equal(track.readyState,'ended');assert.equal(contexts,0);
 assert.deepEqual(calls,['desk'],'The local check never contacts the broadcast API');
 studio.dispose();delete nav.audioSession;
}

await run('mic',host);
{
 let online=true,closeCount=0,disconnect,returned=null,receiver;
 const calls=[];
 const live=mountStudio(doc.querySelector('#panel'),{id,staff:false,allowed:()=>true,
  station:{listening:()=>online,holdSpeech(r){receiver=r;return true;},releaseSpeech(value){returned=value;}},
  request:async body=>{
   calls.push(body.action);
   const result=await run(body.action,body.secret,body);
   const state=result.state||result;
   if(state.grant)state.token='mock';
   return state;
  },
  transport:async(s,track,container,blocked,closed)=>{
   assert.ok(!track);disconnect=closed;
   return {close(){closeCount++;},audible:()=>true,update(){}};
  }});
 await sleep();assert.ok(receiver);live.setParked(true);
 const n=calls.length;
 detached.remove();await refresh();await sleep();
 assert.equal(closeCount,0);assert.ok(calls.slice(n).every(a=>a==='pulse'));
 online=false;disconnect();assert.equal(returned,true);
 assert.equal(closeCount,1);parent.append(detached);live.dispose();
}
await w.happyDOM.close();await db.close();
console.log('PASS studio PostgreSQL, message visibility, private queue, one speaker, confirmation, revocation, rate limits, hour/day, bans, restore and show isolation.');

