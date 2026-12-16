import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {supportFixture} from '../tests/support/chat-fixture.mjs';

const read=file=>readFile(new URL('../supabase/'+file,import.meta.url),'utf8');
const icons=['👍','❤️','😂','😮','😢','🤲','🔥','👏','😊','💯','🤝','🤍'];
const source=await read('functions/support-messages/index.ts');
const {createSupportHandler}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const {db,owner,user,other,sessions,actor,invoke,legacyRead}=await supportFixture();
const sql=async(q,args=[])=> (await db.query(q,args)).rows[0];
async function thread(who,app='salah'){
 const id=randomUUID(),messageId=randomUUID();
 await sql("insert into public.support_threads(id,user_id,app,subject,version,status) values($1,$2,$3,'Test','616','open')",[id,who,app]);
 await sql("insert into public.support_messages(id,thread_id,author_id,owner_reply,body) values($1,$2,$3,false,'Test')",[messageId,id,who]);
 return {threadId:id,messageId};
}
const grouped=async(threadId,asOwner=false)=>(await sql("select public.support_conversation_request('salah',$1,'read',jsonb_build_object('threadId',$2::uuid)) data",[asOwner,threadId])).data;
const reaction=(target,emoji,asOwner=false)=>invoke('react',{...target,emoji},asOwner);
const denied=fn=>assert.rejects(fn,e=>e.code==='42501');
const invalid=fn=>assert.rejects(fn,e=>e.code==='22023');
const one=(emoji,mine=true)=>[{emoji,count:1,mine}];
const find=(page,target)=>page.messages.find(m=>m.id===target.messageId);
try{
 const before=(await sql("select proacl from pg_proc where oid='public.support_chat_request(text,boolean,text,jsonb)'::regprocedure")).proacl;
 await db.exec(await read('migrations/20261216141507_support_reactions.sql'));
 assert.deepEqual((await sql("select proacl from pg_proc where oid='public.support_chat_request(text,boolean,text,jsonb)'::regprocedure")).proacl,before);
 for(const role of ['anon','authenticated']){
  const perms=await sql("select has_table_privilege($1,'salah_support_private.message_reactions','SELECT,INSERT,UPDATE,DELETE') as allowed,has_function_privilege($1,'salah_support_private.message_reaction_summary(uuid,uuid)','EXECUTE') as raw",[role]);
  assert.deepEqual(perms,{allowed:false,raw:false});
 }
 const a=await thread(user),b=await thread(user),foreign=await thread(other),parallel=await thread(user,'sahaba');
 const state=()=>sql('select status,updated_at,owner_seen_at,needs_owner_reply,waiting_since,chat_revision from public.support_threads where id=$1',[a.threadId]);
 const saved=await state();
 await actor(user,false);
 const claims={sub:user,session_id:sessions.get(user),iss:'https://kbltwszfvphgbxdbczsb.supabase.co/auth/v1',aal:'aal1'};
 let dispatches=0;
 const handle=createSupportHandler({
  getUser:async()=>({data:{user:{id:user,email_confirmed_at:'2026-01-01',is_anonymous:false}}}),
  getClaims:async()=>({data:{claims}}),
  invoke:async(name,args,signed)=>{
   dispatches++;assert.equal(name,'support_chat_request');assert.equal(signed.sub,user);
   return invoke(args.p_action,args.p_args,args.p_owner);
  }
 });
 async function edge(args,app='salah'){
  return handle(new Request('https://support.invalid/',{method:'POST',
   headers:{Authorization:'Bearer synthetic-test-credential','Content-Type':'application/json'},
   body:JSON.stringify({name:'support_chat_request',args:{p_app:app,p_owner:false,p_action:'react',p_args:args}})
  }));
 }
 for(const emoji of [...icons,null]){
  const response=await edge({...a,emoji});
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{data:{reactions:emoji?one(emoji):[]}});
 }
 const sent=dispatches;
 for(const args of [a,{...a,emoji:'👍',actorId:other},{...a,emoji:'👍',messageId:[a.messageId]},
  {...a,emoji:'🚫'},{...a,emoji:['🔥']},{...a,emoji:''},{...a,emoji:null,threadId:'invalid'}]){
  assert.equal((await edge(args)).status,400);
  if(args.threadId==='invalid')await assert.rejects(()=>invoke('react',args),e=>e.code==='22P02');
  else await invalid(()=>invoke('react',args));
 }
 assert.equal((await edge({...a,emoji:'🔥'},'sahaba')).status,400);
 assert.equal(dispatches,sent);
 await invalid(()=>sql("select public.support_chat_request('sahaba',false,'react',$1::jsonb)",[JSON.stringify({...parallel,emoji:'🔥'})]));
 await denied(()=>reaction(foreign,'🔥'));
 await denied(()=>reaction(parallel,'🔥'));
 await denied(()=>reaction({...a,threadId:b.threadId},'🔥'));
 await denied(()=>reaction(a,'🔥',true));
 assert.deepEqual(await reaction(a,'🔥'),{reactions:one('🔥')});
 assert.deepEqual(await reaction(a,'🔥'),{reactions:one('🔥')});
 await actor(owner,false);
 await denied(()=>reaction(a,'🔥',true));
 await denied(()=>reaction(a,'🔥',false));
 await actor(owner);
 assert.deepEqual(await reaction(a,'🔥',true),{reactions:[{emoji:'🔥',count:2,mine:true}]});
 const changed=await reaction(a,'🤲',true);
 assert.equal(changed.reactions.length,2);
 assert.deepEqual(changed.reactions.find(r=>r.mine),one('🤲')[0]);
 assert.deepEqual(changed.reactions.find(r=>!r.mine),one('🔥',false)[0]);
 assert.deepEqual(await state(),saved,'Reactions cannot mark the thread read, answer a case or change visibility');
 assert.equal((await sql('select count(*)::int as n from public.support_messages where thread_id=$1',[a.threadId])).n,1);
 assert.deepEqual(find(await grouped(b.threadId,true),a).reactions,changed.reactions);
 assert.deepEqual(find(await legacyRead(a.threadId,true),a).reactions,changed.reactions);
 await actor(user);
 const page=await grouped(b.threadId);
 assert.deepEqual(find(page,b).reactions,[]);
 assert.deepEqual(find(page,a).reactions,changed.reactions.map(r=>({...r,mine:!r.mine})));
 assert.deepEqual(await reaction(a,null),{reactions:one('🤲',false)});
 assert.deepEqual(await reaction(a,null),{reactions:one('🤲',false)});
 assert.deepEqual(find(await invoke('read',{threadId:a.threadId}),a).reactions,one('🤲',false));
 assert.ok(!('reactions' in find((await sql("select public.support_read($1,'sahaba',false) data",[parallel.threadId])).data,parallel)));
 await invoke('delete',{...a,scope:'self',operationId:randomUUID()});
 await denied(()=>reaction(a,'👍'));
 assert.equal(find(await grouped(b.threadId),a),undefined);
 await actor(owner);
 assert.deepEqual(find(await grouped(b.threadId,true),a).reactions,one('🤲'));
 await reaction(b,'🤍',true);
 await actor(user);
 await invoke('delete',{...b,scope:'everyone',operationId:randomUUID()});
 await actor(owner);
 await denied(()=>reaction(b,null,true));
 assert.equal(find(await grouped(a.threadId,true),b),undefined);
 const c=await thread(user);
 await invoke('clear',{threadId:c.threadId,scope:'everyone',operationId:randomUUID()},true);
 await denied(()=>reaction(c,'🤝',true));
 await actor(user);await denied(()=>reaction(c,'🤝'));
 const d=await thread(user);
 await sql("update auth.sessions set not_after=now()-interval '1 second' where id=$1",[sessions.get(user)]);
 await denied(()=>reaction(d,'🤍'));
 console.log('PASS Support reactions: HTTP, SQL, app isolation, MFA, ACL, session expiry, visibility, grouped and single reads, idempotent replacement and removal.');
}finally{
 await db.close();
}
