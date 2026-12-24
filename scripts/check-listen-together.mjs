import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {PGlite} from '../tests/staff/node_modules/@electric-sql/pglite/dist/index.js';
import {togetherCode,parseListeningQr,QURAN_SHARE_BASE} from '../dist/js/quran-listen-share-core.js';
import {meetingSummary} from '../dist/js/listen-together.js';
{
 const host={id:'one',control:true,host:true,count:1};
 let summary=meetingSummary(null,host,0,20);
 assert.equal(summary.ms,0);
 summary=meetingSummary(summary,{...host,count:3},null,9);
 assert.equal(summary.ms,9000);assert.equal(summary.peak,3);
 summary=meetingSummary(summary,host,null,30);
 assert.equal(summary.ms,9000);assert.equal(summary.peak,3);
 const guest={id:'two',host:false,control:false,count:2};
 summary=meetingSummary(summary,guest,60000);
 assert.equal(summary.ms,0);assert.equal(summary.peak,2);
 for(const total of [65000,65000,63000,null])summary=meetingSummary(summary,guest,total);
 assert.equal(summary.ms,5000);
 assert.equal(meetingSummary(summary,null,null),null);
}
const valid=randomUUID(),hash='#quran?invite='+valid;
assert.equal(togetherCode(parseListeningQr(QURAN_SHARE_BASE+hash).hash),valid);
for(const value of [QURAN_SHARE_BASE+hash+'&qr=secret',QURAN_SHARE_BASE+hash+'x','https://fake.invalid/salah/'+hash,QURAN_SHARE_BASE+'?extra=1'+hash])assert.equal(parseListeningQr(value),null);
const db=new PGlite(),users=Array.from({length:12},()=>randomUUID()),device=randomUUID();
const run=async(i,op,params={})=>{
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[users[i]]);
 const {rows}=await db.query('select public.salah_listen_together($1::jsonb) as result',[JSON.stringify({op,device,nick:'User '+i,zone:'Asia/Yekaterinburg',...params})]);
 return rows[0].result;
};
const age=async(seconds,member=seconds)=>db.exec(`reset role;
 update salah_together_private.rooms set beat=now()-interval '${seconds} seconds';
 update salah_together_private.tails set since=since-interval '${seconds} seconds',until_at=until_at-interval '${seconds} seconds';
 update salah_together_private.members set since=now()-interval '${member} seconds';set role authenticated;`);
try{
await db.exec(`create role authenticated;create role anon;create schema auth;
create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean default false);
create function auth.uid() returns uuid language sql as $$select current_setting('request.jwt.claim.sub',true)::uuid$$;`);
await db.exec(readFileSync('supabase/migrations/20261217080000_listen_together.sql','utf8').replace(/^\uFEFF/,''));
await db.exec(readFileSync('supabase/migrations/20261217101500_together_contacts.sql','utf8').replace(/^\uFEFF/,''));
await db.exec(readFileSync('supabase/migrations/20261224080000_together_renew.sql','utf8').replace(/^\uFEFF/,''));
await db.exec(readFileSync('supabase/migrations/20261224120000_together_clock.sql','utf8').replace(/^\uFEFF/,''));
// Local stand-in for private Realtime delivery, no external connections.
await db.exec(`create schema realtime;
create function realtime.topic() returns text language sql as $$select current_setting('test.topic',true)$$;
create table realtime.messages(id serial primary key,extension text,topic text,event text,payload jsonb,private boolean);
alter table realtime.messages enable row level security;
grant usage on schema realtime,auth to authenticated;
grant select on realtime.messages to authenticated;
create function realtime.send(body jsonb,ev text,dest text,priv boolean) returns void language sql as $$
 insert into realtime.messages(extension,topic,event,payload,private) values('broadcast',dest,ev,body,priv)$$;
revoke all on function realtime.send(jsonb,text,text,boolean) from public;`);
await db.exec(readFileSync('supabase/migrations/20261217123000_together_wakeup.sql','utf8').replace(/^\uFEFF/,''));
for(const [i,user] of users.entries())await db.query('insert into auth.users values($1,now(),$2)',[user,i===4]);
await db.exec('set role anon');
await assert.rejects(run(0,'status'),/permission denied/);
await db.exec('set role authenticated');
await assert.rejects(db.exec('select * from salah_together_private.days'),/permission denied/);
await assert.rejects(run(4,'start',{source:'quran'}),/sign in/);
// Reissuing an invitation must never move the host clock or credit a late guest retroactively.
for(const source of ['radio','quran']){
 const owner=9,first=8,late=7,other=6;
 const total=async i=>(await run(i,'status')).total;
 const a=await total(first),b=await total(late);
 const {room:{id:group}}=await run(owner,'start',{source});
 await run(first,'join',{room:group});
 await db.exec("reset role;update salah_together_private.rooms set created=now()-interval '11 minutes' where not stopped;set role authenticated");
 await age(6);
 await run(owner,'pulse',{room:group,ms:5000});
 assert.equal((await run(late,'preview',{room:group})).error,'expired');
 assert.equal((await run(owner,'status')).room.link,false);
 const issue=async(i=owner,d=device)=>run(i,'renew',{room:group,device:d,circle:true});
 const refreshed=(await issue()).room;
 assert.equal(refreshed.count,2);assert.equal(refreshed.id,group);
 const code=refreshed.inviteCode;assert.ok(code&&code!==group);
 assert.equal((await issue()).room.inviteCode,code);
 assert.equal((await issue(first)).error,'inactive');
 assert.equal((await issue(owner,randomUUID())).error,'inactive');
 assert.equal((await run(first,'status')).room.inviteCode,undefined);
 assert.equal((await run(late,'join',{room:group})).error,'expired');
 assert.equal((await run(late,'preview',{room:code})).preview.id,code);
 assert.equal((await run(late,'join',{room:code,circle:true})).room.id,group);
 assert.equal(await total(late),b);
 await age(5);await run(owner,'pulse',{room:group,ms:9000});
 await run(owner,'pulse',{room:group,ms:9000});
 assert.equal(await total(first),a+9000);assert.equal(await total(late),b+4000);
 await db.exec("reset role;update salah_together_private.rooms set invite_until=now()-interval '1 second' where not stopped;set role authenticated");
 assert.equal((await run(other,'join',{room:code})).error,'expired');
 const next=(await issue()).room.inviteCode;assert.ok(next&&next!==code);
 assert.equal((await run(other,'preview',{room:code})).error,'expired');
 await run(owner,'leave',{room:group,ms:9000});
 assert.equal((await run(other,'join',{room:next})).error,'expired');
 assert.equal((await issue()).error,'inactive');
}
console.log('PASS: renewed QR, expiry, authorization, independent credit and replay');
// Three people share one device. The device's own player supplies the host time.
for(const source of ['quran','radio']){
 const totals=async()=>{const values=[];for(const i of [0,1,2])values.push((await run(i,'status')).total);return values;};
 const before=await totals();
 const {room:{id:room}}=await run(0,'start',{source});
 for(const i of [1,2])assert.equal((await run(i,'join',{room})).room.count,i+1);
 let elapsed=0;
 for(const seconds of [1,1,1,1,1,4,6,45]){
  await age(seconds+1);
  elapsed+=seconds*1000;
  await run(0,'pulse',{room,ms:elapsed});
  await run(0,'pulse',{room,ms:elapsed}); // lost acknowledgment, same value twice
  const credited=(await totals()).map((value,i)=>value-before[i]);
  assert.deepEqual(credited,[0,elapsed,elapsed]);
  assert.equal(credited.reduce((a,b)=>a+b,elapsed),3*elapsed);
 }
 await age(20);await run(0,'pulse',{room,ms:elapsed,paused:true});
 await run(0,'leave',{room,ms:elapsed});
 assert.deepEqual((await totals()).map((value,i)=>value-before[i]),[0,60000,60000]);
 console.log('PASS: 3 listeners',source,'9s -> 27s, 60s -> 180s including host, retries and pause add zero.');
}
for(const source of ['quran','radio']){
 const prev=(await run(1,'status')).total;
 const {room:{id:room}}=await run(0,'start',{source,save:true});
 assert.equal((await run(0,'start',{source})).room.id,room);
 assert.equal((await run(1,'preview',{room})).preview.source,source);
 assert.equal((await run(1,'status')).room,undefined);
 assert.equal((await run(1,'join',{room,save:true})).room.count,2);
 assert.equal((await run(1,'join',{room})).room.count,2);
 assert.equal((await run(1,'start',{source})).room.host,false);
 await age(20,5);
 await run(0,'pulse',{room,ms:19000,device:randomUUID()});
 await run(1,'pulse',{room,ms:18000});
 assert.equal((await run(1,'status')).total,prev);
 await run(0,'pulse',{room,ms:19000});
 const n=(await run(1,'status')).total;
 assert(n-prev>=5000 && n-prev<6000);
 await age(10);
 assert.equal((await run(0,'pulse',{room,ms:19000,paused:true})).room.active,false);
 await run(0,'pulse',{room,ms:1000});
 assert.equal((await run(1,'status')).total,n);
 await age(10);
 await run(0,'pulse',{room,ms:26000});
 assert.equal((await run(0,'status')).total,0);
 const last=await run(1,'leave',{room});
 assert.equal(last.total,n+7000);
 assert.equal(Object.values(last.days).reduce((a,b)=>a+b),last.total);
 await age(10);
 await run(0,'pulse',{room,ms:33000});
 assert.equal((await run(1,'status')).total,last.total);
 const contact=last.contacts[0].id;
 assert.equal((await run(2,'status')).contacts.length,0);
 await run(2,'start',{source});
 const other=(await run(2,'status')).room.id;
 assert.equal((await run(2,'invite',{contact,room:other})).error,'unknown');
 await run(2,'leave',{room:other});
 await run(0,'invite',{room,contact});
 assert.equal((await run(1,'status')).invitation.id,room);
 await run(1,'decline',{room});
 assert.equal((await run(1,'status')).invitation,undefined);
 assert.equal((await run(0,'invite',{room,contact})).error,'wait');
 await run(1,'forget',{contact});
 assert.equal((await run(0,'status')).contacts.length,0);
 await run(1,'join',{room});
 await run(0,'leave',{room});
 assert.equal((await run(1,'status')).room,undefined);
 assert.equal((await run(3,'join',{room})).error,'expired');
}
// Leaving halfway between pulses must not lose the last interval or earn the next one.
const short=(await run(0,'start',{source:'quran'})).room.id;
await run(3,'join',{room:short});
await age(4);
await run(3,'leave',{room:short});
await db.exec("reset role; update salah_together_private.rooms set beat=beat-interval '2 seconds';update salah_together_private.tails set since=since-interval '2 seconds',until_at=until_at-interval '2 seconds';set role authenticated;");
await run(0,'pulse',{room:short,ms:6000});
const tail=(await run(3,'status')).total;
assert(tail>=3900&&tail<=4100);
await age(4);
await run(0,'pulse',{room:short,ms:10000});
assert.equal((await run(3,'status')).total,tail);
await run(0,'leave',{room:short});
const {room:{id:room}}=await run(0,'start',{source:'radio'});
await run(1,'join',{room});
await age(130);
assert.equal((await run(1,'status')).room,undefined);
assert.equal((await run(0,'pulse',{room,ms:180000})).room,undefined);
// Nine guests may reuse one code. Rejoining is idempotent and an exit frees a seat.
for(const source of ['quran','radio']){
 const host=0,members=[1,2,3,5,6,7,8,9,10],spare=11;
 const {room:{id:group}}=await run(host,'start',{source});
 const before=[];for(const n of members)before.push((await run(n,'status')).total);
 for(const [index,n] of members.entries()){
  assert.equal((await run(n,'preview',{room:group})).preview.id,group);
  assert.equal((await run(n,'join',{room:group})).room.count,index+2);
 }
 assert.equal((await run(10,'join',{room:group})).room.count,10);
 assert.equal((await run(spare,'join',{room:group})).error,'full');
 assert.equal((await run(host,'renew',{room:group})).error,'full');
 await age(5);await run(host,'pulse',{room:group,ms:4000});
 for(const [index,n] of members.entries())assert.equal((await run(n,'status')).total,before[index]+4000);
 assert.equal((await run(spare,'status')).total,0);
 await run(9,'leave',{room:group});
 assert.equal((await run(spare,'join',{room:group})).room.count,10);
 await run(host,'leave',{room:group,ms:4000});
 assert.equal((await run(spare,'status')).room,undefined);
}

// Consent is per pair, scoped to this membership and distinct from a listening invitation.
const circle=(n,op,data={})=>run(n,op,{circle:true,...data});
await assert.rejects(db.exec('select * from salah_together_private.contact_requests'),/permission denied/);
for(const source of ['quran','radio']){
 const {room:{id:room}}=await circle(5,'start',{source});
 const first=await circle(6,'join',{room});
 const owner=first.peers[0].id;
 const member=(await circle(5,'pulse',{room,ms:0})).peers[0].id;
 assert(!users.some(id=>JSON.stringify(first).includes(id)));
 assert.equal((await circle(5,'accept',{room,member})).error,'gone');
 assert.equal((await circle(5,'ask',{room,member:owner})).error,'gone');
 assert.equal((await circle(7,'ask',{room,member})).error,'inactive');
 assert.equal((await circle(5,'ask',{room,member})).peers[0].state,'sent');
 assert.equal((await circle(5,'ask',{room,member})).contacts.length,0);
 assert.equal((await circle(5,'accept',{room,member})).error,'gone');
 assert.equal((await circle(6,'ask',{room,member:owner})).peers[0].state,'incoming');
 const third=await circle(7,'join',{room});
 assert(third.peers.every(p=>p.state==='available'));
 assert.equal((await circle(7,'accept',{room,member:owner})).error,'gone');
 const saved=await circle(6,'accept',{room,member:owner});
 assert.equal(saved.contacts[0].nick,'User 5');assert.equal(saved.contacts[0].here,true);
 const contact=saved.contacts[0].id;
 assert.equal((await circle(5,'pulse',{room,ms:0})).contacts[0].here,true);
 assert.equal((await circle(5,'invite',{room,contact})).error,'present');
 await circle(7,'ask',{room,member});
 const other=(await circle(6,'status')).peers[0].id;
 await circle(6,'dismiss',{room,member:other});
 await circle(7,'ask',{room,member});
 assert.equal((await circle(6,'status')).peers[0].state,'available');
 assert.equal((await circle(6,'accept',{room,member:other})).error,'gone');
 await circle(6,'leave',{room,ms:0});
 assert.equal((await circle(5,'invite',{room,contact})).contacts[0].invited,true);
 // Check the recipient, RLS restrictions and the absence of personal data.
 const topic='salah-together:'+users[6];
 await db.query("select set_config('test.topic',$1,false)",[topic]);
 const signals=async()=>(await db.query('select topic,event,payload,private from realtime.messages order by id desc limit 1')).rows;
 assert.deepEqual(await signals(),[]); // sender cannot subscribe to recipient's topic
 assert.equal((await circle(6,'status')).invitation.id,room);
 assert.deepEqual(await signals(),[{topic,event:'refresh',payload:{},private:true}]);
 await assert.rejects(db.exec("insert into realtime.messages(extension) values('broadcast')"),/permission denied/);
 await db.query("select set_config('test.topic',$1,false)",['salah-together:'+users[5]]);
 assert.deepEqual(await signals(),[]);

 await circle(6,'join',{room});
 await circle(5,'status');
 assert.deepEqual(await signals(),[{topic:'salah-together:'+users[5],event:'refresh',payload:{},private:true}]);
 assert.equal((await circle(7,'ask',{room,member})).error,'gone');
 assert.equal((await circle(5,'forget',{room,contact})).contacts.length,0);
 await run(8,'join',{room});
 assert.equal((await circle(5,'status')).peers.length,2);
 assert.equal((await run(5,'status')).peers,undefined);
 await circle(7,'ask',{room,member:owner});
 await circle(5,'leave',{room,ms:0});
 assert.equal((await circle(7,'accept',{room,member:owner})).error,'inactive');
 assert.equal((await circle(7,'status')).contacts.length,0);
}
console.log('PASS: contact requests, consent, roster privacy, dismissal, stale handles, invitations and legacy clients');
console.log('OK: private shared accounting, both sources, roles, consent, retry, pause, leave, contacts, expiry');
}catch(e){console.error(e.message,e.where,e.stack?.slice(-500));process.exitCode=1;}finally{await db.close()}
