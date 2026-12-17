import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {PGlite} from '../tests/staff/node_modules/@electric-sql/pglite/dist/index.js';
import {createNewsHandler} from '../supabase/functions/release-reactions/core.mjs';
import {bindNewsReactions} from '../dist/js/release-reactions.js';

const db=new PGlite(),users=[randomUUID(),randomUUID()],sessions=[randomUUID(),randomUUID()];
const tokens=users.map((sub,i)=>'jwt.'+Buffer.from(JSON.stringify({sub,session_id:sessions[i]})).toString('base64url')+'.test');
const api=createNewsHandler({url:'https://test.invalid',key:'test',
 request:async(url,{headers})=>{
  const id=users[tokens.indexOf(headers.Authorization.slice(7))];
  return id?Response.json({id,email_confirmed_at:'confirmed'}):new Response(null,{status:401});
 },
 sql:{begin:fn=>db.transaction(tx=>fn(async(strings,...args)=>(await tx.query(strings.map((s,i)=>s+(i<args.length?'$'+(i+1):'')).join(''),args)).rows))}});
const post=(i,body={})=>api(new Request('https://test.invalid/',{method:'POST',headers:{Authorization:'Bearer '+tokens[i],'Content-Type':'application/json'},body:JSON.stringify({edition:627,action:'read',...body})}));
const set=(topic,emoji)=>({action:'set',topic,emoji});
try{
 await db.exec(`create role authenticated;create role anon;create schema auth;
 create table auth.users(id uuid primary key,banned_until timestamptz);
 create table auth.sessions(id uuid primary key,user_id uuid not null,not_after timestamptz);`);
 await db.exec(readFileSync('supabase/migrations/20261217102500_release_reactions.sql','utf8'));
 for(const [i,user] of users.entries()){
  await db.query('insert into auth.users(id) values($1)',[user]);
  await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[sessions[i],user]);
 }
 for(const role of ['anon','authenticated']){
  await db.exec('set role '+role);
  await assert.rejects(db.exec('select * from salah_news_private.reactions'),/permission denied/);
  await db.exec('reset role');
 }
 assert.equal((await post(-1)).status,401);
 for(const body of [{edition:623},set('private','❤️'),set('radio','other'),set('close',undefined)])assert.equal((await post(0,body)).status,400);
 await post(0,set('radio','❤️'));await post(0,set('radio','❤️'));
 await post(1,set('radio','❤️'));
 assert.deepEqual((await (await post(0)).json()).rows,[{topic:'radio',emoji:'❤️',n:2,mine:true}]);
 await post(1,set('radio','👍'));await post(0,set('radio',null));
 assert.deepEqual((await (await post(0)).json()).rows,[{topic:'radio',emoji:'👍',n:1,mine:false}]);
 await post(0,set('ajr','🤲'));
 assert.deepEqual((await (await post(1)).json()).rows.find(r=>r.topic==='ajr'),{topic:'ajr',emoji:'🤲',n:1,mine:false});
 const w=new Window({url:'https://test.invalid/'}),d=w.document;
 Object.assign(globalThis,{window:w,document:d});
 d.body.innerHTML='<dialog open><main><article data-news-topic="radio"></article><article data-news-topic="close"></article></main></dialog>';
 const root=d.querySelector('main');
 let user=0,offline=false;
 const client=()=>({auth:{getSession:async()=>({data:{session:users[user]?{access_token:tokens[user],user:{id:users[user],email_confirmed_at:'confirmed'}}:null}})}});
 const request=async(url,args)=>{if(offline)throw Error();return api(new Request(url,args))};
 bindNewsReactions(root,627,{allowed:()=>false,client,request});assert(!root.querySelector('button'));
 const dispose=bindNewsReactions(root,627,{allowed:()=>true,client,request});
 const button=(topic,e)=>root.querySelector('[data-news-topic="'+topic+'"] [data-emoji="'+e+'"]');
 const settle=async()=>{for(let n=0;n<100&&root.querySelector('button').disabled;n++)await new Promise(r=>setTimeout(r,5));assert(!root.querySelector('button').disabled)};
 await settle();assert.equal(button('radio','👍').textContent,'👍1');
 for(const [e,expected] of [['❤️','❤️1'],['👍','👍2'],['👍','👍1']]){
  button('radio',e).click();await settle();assert.equal(button('radio',e).textContent,expected);
 }
 assert.equal(root.querySelectorAll('[aria-pressed=true]').length,0);
 button('close','🤲').click();await settle();assert.equal(button('close','🤲').getAttribute('aria-pressed'),'true');
 offline=true;button('close','👏').click();await settle();assert.equal(button('close','🤲').getAttribute('aria-pressed'),'true');
 offline=false;user=1;w.dispatchEvent(new w.Event('salah:counter-status'));
 await new Promise(r=>setTimeout(r,20));await settle();
 assert.equal(button('close','🤲').getAttribute('aria-pressed'),'false');assert.equal(button('radio','👍').getAttribute('aria-pressed'),'true');
 dispose();
 await db.query('delete from auth.sessions where user_id=$1',[users[0]]);
 assert.equal((await post(0,set('radio','👏'))).status,401);
 console.log('PASS: independent reactions, privacy, idempotency, replacement, removal, offline state, active sessions, account switches');
}finally{await db.close()}

