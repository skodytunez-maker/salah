import {PGlite} from '../tests/staff/node_modules/@electric-sql/pglite/dist/index.js';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createQuizHandler} from '../supabase/functions/radio-quiz/core.mjs';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {mountLiveQuiz} from '../dist/js/radio-live.js';
const db=new PGlite();
await db.exec('create role anon;create role authenticated;');
await db.exec(await readFile(new URL('../supabase/migrations/20261215205510_radio_listener_quiz.sql',import.meta.url),'utf8'));
await db.exec("set role anon");
await assert.rejects(db.query('select * from salah_radio_private.room'),/permission denied/);
await db.exec("reset role");
const play=async(...p)=>(await db.query('select salah_radio_private.play($1,$2,$3,$4,$5) as data',p)).rows[0].data;
let role='owner',mfaRequired=false;
const handler=createQuizHandler({gate:async()=>({role,owner:role==='owner',mfaRequired}),play});
const one=crypto.randomUUID(),two=crypto.randomUUID();
async function call(action,params={},player=one,status=200,admin=true){
 const headers={origin:'https://skodytunez-maker.github.io','content-type':'application/json'};
 if(admin)headers.authorization='Bearer simulated-role-check';
 const r=await handler(new Request('https://local.test',{method:'POST',headers,body:JSON.stringify({action,player,...params})}));
 assert.equal(r.status,status,action);return r.json();
}
try{
 assert.equal((await call('state')).phase,'idle');
 await call('start',{},one,403,false);
 await call('start',{role:'admin'},one,400);
 role='listener';await call('start',{},one,403);
 role='admin';mfaRequired=true;await call('start',{},one,403);
 mfaRequired=false;
 const {game,phase}=await call('start');assert.equal(phase,'waiting');
 await call('start',{game},one,409);
 const advance=async seconds=>db.query("update salah_radio_private.room set starts=clock_timestamp()-make_interval(secs=>$1)",[seconds]);
 const vote=(round,choice,player=one)=>call('answer',{game,round,choice},player,200,false);
 await vote(0,0);
 for(const [i,answer] of [1,3,0,2,1].entries()){
  await advance(i*30+2);
  const a=await call('state',{game},one,200,false);
  assert.equal(a.phase,'question');assert.equal(a.choice,null);assert.equal(a.round,i);assert.equal(a.score,i);
  assert.ok(!('correct' in a)&&!('mine' in a)&&!a.counts);
  await vote(i+1===5?0:i+1,0);
  const result=await vote(i,answer);
  assert.equal(result.choice,answer);assert.equal(result.score,i);
  assert.equal((await vote(i,(answer+1)%4)).choice,answer);
  const other=await vote(i,(answer+1)%4,two);
  assert.equal(other.participants,2);assert.equal(other.score,0);
  await advance(i*30+24);
  const lock=await vote(i,answer,crypto.randomUUID());
  assert.equal(lock.phase,'reveal');assert.equal(lock.choice,null);
  assert.equal(lock.correct,answer);assert.equal(lock.counts[answer],1);assert.equal(lock.participants,2);
 }
 await advance(152);
 assert.equal((await call('state',{game})).score,5);
 assert.equal((await call('state',{game},two)).score,0);
 role='owner';const next=await call('start',{game});
 await call('stop',{game},one,409);
 role='listener';await call('stop',{game:next.game},one,403);
 await advance(3);assert.equal((await vote(0,1)).choice,null);
 role='admin';assert.equal((await call('stop',{game:next.game})).phase,'idle');
 const win=new Window({url:'https://example.test/'}),root=win.document.createElement('main');
 win.document.body.append(root);
 let last,ready;
 const wait=()=>new Promise(resolve=>{ready=resolve;});
 const request=async payload=>{
  last=await call(payload.action,{game:payload.game},payload.player);
  setTimeout(ready,0);return last;
 };
 const initial=wait();
 const dispose=mountLiveQuiz(root,{request,player:one,staff:()=>true,watch:()=>()=>{}});
 await initial;
 const start=root.querySelector('[data-control]');
 assert.equal(start.disabled,false,'idle without a timer must allow staff to start');
 assert.equal(root.querySelector('progress').value,0);
 const waiting=wait();start.click();await waiting;
 assert.equal(last.phase,'waiting');
 assert.equal(root.querySelector('progress').hidden,false);
 dispose();await win.happyDOM.abort();
 console.log('PASS PostgreSQL + HTTP handler: verified roles, MFA, five synchronized rounds, two listeners, duplicate, stale and late votes, private scores, host controls.');
}finally{await db.close();}
