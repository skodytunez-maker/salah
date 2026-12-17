import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {PGlite} from '../tests/staff/node_modules/@electric-sql/pglite/dist/index.js';
import {togetherCode,parseListeningQr,QURAN_SHARE_BASE} from '../dist/js/quran-listen-share-core.js';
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
for(const [i,user] of users.entries())await db.query('insert into auth.users values($1,now(),$2)',[user,i===4]);
await db.exec('set role anon');
await assert.rejects(run(0,'status'),/permission denied/);
await db.exec('set role authenticated');
await assert.rejects(db.exec('select * from salah_together_private.days'),/permission denied/);
await assert.rejects(run(4,'start',{source:'quran'}),/sign in/);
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
 await age(5);await run(host,'pulse',{room:group,ms:4000});
 for(const [index,n] of members.entries())assert.equal((await run(n,'status')).total,before[index]+4000);
 assert.equal((await run(spare,'status')).total,0);
 await run(9,'leave',{room:group});
 assert.equal((await run(spare,'join',{room:group})).room.count,10);
 await run(host,'leave',{room:group,ms:4000});
 assert.equal((await run(spare,'status')).room,undefined);
}
console.log('OK: private shared accounting, both sources, roles, consent, retry, pause, leave, contacts, expiry');
}catch(e){console.error(e.message,e.where,e.stack?.slice(-500));process.exitCode=1;}finally{await db.close()}
