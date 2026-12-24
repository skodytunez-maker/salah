import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {PGlite} from '../tests/staff/node_modules/@electric-sql/pglite/dist/index.js';
import {createTogetherHandler} from '../supabase/functions/listen-together/core.mjs';
const source=readFileSync('dist/js/listen-together.js','utf8');
assert(!source.includes('/rest/v1/'));
assert(source.includes('/functions/v1/listen-together'));
const db=new PGlite();
const sql={begin:fn=>db.transaction(tx=>fn(async(strings,...args)=>{
 const query=strings.map((s,i)=>s+(i<args.length?'$'+(i+1):'')).join('');
 return (await tx.query(query,args)).rows;
}))};
const host=randomUUID(),guest=randomUUID(),device=randomUUID();
const sessions=new Map([[host,randomUUID()],[guest,randomUUID()]]);
const token=(sub,session_id=sessions.get(sub))=>'Bearer jwt.'+Buffer.from(JSON.stringify({sub,session_id})).toString('base64url')+'.test';
const endpoint='https://project.invalid/functions/v1/listen-together';
const request=async(url,{headers})=>{
 assert.equal(url,'https://project.invalid/auth/v1/user');
 const id=[host,guest].find(x=>headers.Authorization===token(x));
 return id?Response.json({id,email_confirmed_at:'confirmed',is_anonymous:false}):new Response(null,{status:401});
};
const options={sql,url:new URL(endpoint).origin,key:'test',request};
const handle=createTogetherHandler(options);
const post=(id,op,extra={},handler=handle)=>handler(new Request(endpoint,{method:'POST',
 headers:{'Content-Type':'application/json',Authorization:id?token(id):''},
 body:JSON.stringify({payload:{op,device,...extra}})}));
async function success(...args){
 const res=await post(...args);assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');return res.json();
}
try{
 await db.exec(`create role authenticated;create role anon;create schema auth;
 create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean default false,banned_until timestamptz);
 create table auth.sessions(id uuid primary key,user_id uuid not null,not_after timestamptz);
 create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;`);
 await db.exec(readFileSync('supabase/migrations/20261217080000_listen_together.sql','utf8').replace(/^\uFEFF/,''));
await db.exec(readFileSync('supabase/migrations/20261217101500_together_contacts.sql','utf8').replace(/^\uFEFF/,''));
await db.exec(readFileSync('supabase/migrations/20261224080000_together_renew.sql','utf8').replace(/^\uFEFF/,''));
await db.exec(readFileSync('supabase/migrations/20261224120000_together_clock.sql','utf8').replace(/^\uFEFF/,''));
 for(const [id,sid] of sessions){
  await db.query('insert into auth.users(id,email_confirmed_at) values ($1,now())',[id]);
  await db.query('insert into auth.sessions values ($1,$2,null)',[sid,id]);
 }
 assert.equal((await handle(new Request(endpoint,{method:'OPTIONS'}))).status,204);
 assert.equal((await post(null,'status')).status,401);
 assert.equal((await post(randomUUID(),'status')).status,401);
 assert.equal((await post(host,'start',{source:'bad'})).status,400);
 assert.equal((await post(host,'preview',{room:'oops'})).status,400);
 assert.equal((await post(host,'status',{nick:'x'.repeat(4100)})).status,413);
 assert.equal((await post(host,'status',{},createTogetherHandler({...options,request:async()=>new Response(null,{status:503})}))).status,503);
 assert.equal((await post(host,'status',{},createTogetherHandler({...options,request:async()=>Response.json({id:guest,email_confirmed_at:true})}))).status,401);
 for(const op of ['ask','accept','dismiss']){
  assert.equal((await post(host,op,{circle:true,room:randomUUID(),member:'bad'})).status,400);
  assert.equal((await post(host,op,{room:randomUUID(),member:randomUUID()})).status,400);
  assert.equal((await success(host,op,{circle:true,room:randomUUID(),member:randomUUID()})).error,'inactive');
 }
 for(const source of ['quran','radio']){
  assert.deepEqual((await success(host,'status')).contacts,[]);
  const {room:{id:room}}=await success(host,'start',{source,nick:'Host'});
  assert.equal((await success(guest,'status',{user:host})).room,undefined);
  assert.equal((await success(guest,'preview',{room})).preview.source,source);
  assert.equal((await success(guest,'join',{room,zone:'UTC'})).room.count,2);
  assert.equal((await post(host,'renew')).status,400);
  assert.equal((await success(guest,'renew',{room})).error,'inactive');
  assert.equal((await success(host,'renew',{room})).room.inviteCode,undefined);
  await db.exec("update salah_together_private.rooms set created=now()-interval '11 minutes' where not stopped");
  const renewal=await success(host,'renew',{room,circle:true});
  assert.ok(renewal.room.inviteCode);assert.equal(renewal.room.id,room);
  assert.equal((await success(host,'pulse',{room,ms:0,paused:true})).room.active,false);
  assert.equal((await success(guest,'leave',{room,ms:0})).room,undefined);
  assert.equal((await success(host,'leave',{room,ms:0})).room,undefined);
 }
 assert.equal((await db.query('select auth.uid() as user_id')).rows[0].user_id,null);
 await db.query('update auth.users set banned_until=now()+interval \'1 hour\' where id=$1',[host]);
 assert.equal((await post(host,'status')).status,401);
 await db.query('delete from auth.sessions where user_id=$1',[guest]);
 assert.equal((await post(guest,'status')).status,401);
 console.log('OK: shared listening HTTP handler, live session gate, account isolation, both players, QR, join, pause, leave, no PostgREST');
}finally{await db.close();}

