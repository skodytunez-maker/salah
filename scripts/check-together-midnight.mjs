import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {PGlite} from '../tests/staff/node_modules/@electric-sql/pglite/dist/index.js';
import {listeningPeriodTotals} from '../dist/js/reciter-popularity-core.js';

// Private in-memory database, replace only the clock. Sunday -> Monday, also first of month.
process.env.TZ='Asia/Yekaterinburg';
const db=new PGlite(),users=Array.from({length:5},()=>randomUUID()),device=randomUUID();
const midnight=Date.parse('2027-01-31T19:00:00Z');
const at=async ms=>db.query("select set_config('test.wall',$1,false)",[new Date(midnight+ms).toISOString()]);
const run=async(i,op,extra={})=>{
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[users[i]]);
 const {rows}=await db.query('select public.salah_listen_together($1::jsonb) as result',[JSON.stringify({op,device,nick:'Fixture',zone:'Asia/Yekaterinburg',circle:true,...extra})]);
 assert.ok(!rows[0].result.error,op+' '+rows[0].result.error);return rows[0].result;
};
const sql=name=>readFileSync('supabase/migrations/'+name+'.sql','utf8')
 .replaceAll('clock_timestamp()',"(current_setting('test.wall')::timestamptz)")
 .replaceAll('current_date',"(current_setting('test.wall')::timestamptz)::date");
try{
 await db.exec("create role authenticated;create role anon;create schema auth;create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean default false);create function auth.uid() returns uuid language sql as $$select current_setting('request.jwt.claim.sub',true)::uuid$$;");
 for(const file of ['20261217080000_listen_together','20261217101500_together_contacts','20261224080000_together_renew'])await db.exec(sql(file));
 for(const id of users)await db.query('insert into auth.users values($1,now(),false)',[id]);
 const reset=async()=>db.exec('reset role;truncate salah_together_private.rooms cascade;truncate salah_together_private.days;set role authenticated');
 // Install the new function over 651 with an active session and already credited time.
 await reset();await at(-20000);
 const existing=(await run(0,'start',{source:'quran'})).room.id;
 await run(1,'join',{room:existing});await at(-15000);
 await run(0,'pulse',{room:existing,ms:5000});
 assert.equal((await run(1,'status')).total,5000);
 await db.exec('reset role');await db.exec(sql('20261224120000_together_clock'));await db.exec('set role authenticated');
 assert.equal((await run(1,'status')).room.id,existing);
 assert.equal((await run(1,'status')).total,5000);
 await at(-13650);await run(0,'pulse',{room:existing,ms:6000});
 await at(-13000);await run(0,'pulse',{room:existing,ms:7000});
 assert.equal((await run(1,'status')).total,7000);
 await run(0,'leave',{room:existing,ms:7000});
 console.log('PASS: existing 651 room, controller and previously saved time survive migration');
 for(const source of ['quran','radio']){
  await reset();await at(-30000);
  const {room:{id:room}}=await run(0,'start',{source});
  await run(1,'join',{room});await run(2,'join',{room,zone:'UTC'});
  const pulse=ms=>run(0,'pulse',{room,ms});
  for(let second=1;second<=60;second++){
   await at(-30000+second*1000+(second%2?350:0));
   await pulse(second*1000);
  }
  const guest=await run(1,'status'),utc=await run(2,'status');
  console.log(source,'60s measured, received',guest.total,'ms',guest.days);
  assert.equal(guest.total,60000);
  assert.deepEqual(guest.days,{'2027-01-31':30000,'2027-02-01':30000});
  assert.deepEqual(utc.days,{'2027-01-31':60000});
  for(const period of ['day','week','month']){
   const days=Object.fromEntries(Object.entries(guest.days).map(([key,ms])=>[key,{seconds:ms/1000}]));
   assert.equal(listeningPeriodTotals({days},period,midnight+30000).seconds,30);
  }
  await pulse(60000);await at(31000);await pulse(60000);
  assert.equal((await run(1,'status')).total,60000);
  assert.equal((await run(0,'status')).total,0);
  await run(0,'leave',{room,ms:60000});
  // A repeated acknowledgement between two uneven packets must not shorten the next one.
  await reset();await at(-2000);
  const retry=(await run(0,'start',{source})).room.id;
  await run(1,'join',{room:retry});
  const report=(ms,paused=false)=>run(0,'pulse',{room:retry,ms,paused});
  await at(-650);await report(1000);
  await at(-550);await report(1000);
  await at(-400);await run(2,'join',{room:retry});
  await at(0);await report(2000);
  assert.equal((await run(1,'status')).total,2000,'early retry must not consume the next interval');
  assert.equal((await run(2,'status')).total,400,'no pre-join time');
  await at(500);await run(2,'leave',{room:retry});
  await at(1000);await report(3000);
  assert.equal((await run(2,'status')).total,900,'stop at the actual departure');
  await at(2000);await report(4000,true);
  await at(12000);await report(4000,true);
  await at(13500);await report(5000);
  assert.equal((await run(1,'status')).total,5000,'do not credit a pause');
  await at(14500);await report(4900);
  assert.equal((await run(1,'status')).total,5000,'old checkpoint');
  await at(15000);await report(600000);
  assert.ok((await run(1,'status')).total<=6500,'no credit beyond real elapsed time');
  await reset();await at(-25000);
  const offline=(await run(0,'start',{source})).room.id;
  await run(1,'join',{room:offline});
  await at(-20000);await run(0,'pulse',{room:offline,ms:5000});
  await at(-3200);await run(2,'join',{room:offline});
  await at(25000);await run(0,'pulse',{room:offline,ms:50000});
  await run(0,'pulse',{room:offline,ms:50000});
  assert.deepEqual((await run(1,'status')).days,{'2027-01-31':25000,'2027-02-01':25000});
  assert.deepEqual((await run(2,'status')).days,{'2027-01-31':3200,'2027-02-01':25000});
  console.log('PASS:',source,'retry, pause, joining late, leaving, elapsed-time limit and reconnect across midnight');
 }
}finally{await db.close()}
