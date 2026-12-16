import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {PGlite} from '../tests/staff/node_modules/@electric-sql/pglite/dist/index.js';
import {createStaffHandler,validateAction,PROJECT} from '../supabase/functions/staff-cabinet/core.mjs';
const db=await PGlite.create();let checks=0;const yes=(x,label)=>{assert.ok(x,label);checks++;};
await db.exec(`CREATE ROLE anon;CREATE ROLE authenticated;CREATE SCHEMA auth;CREATE SCHEMA storage;CREATE SCHEMA salah_support_private;
CREATE TABLE auth.users(id uuid PRIMARY KEY,email_confirmed_at timestamptz,is_anonymous boolean DEFAULT false,raw_user_meta_data jsonb DEFAULT '{}',created_at timestamptz DEFAULT now());
CREATE TABLE auth.sessions(id uuid PRIMARY KEY,user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,not_after timestamptz);
CREATE TABLE auth.mfa_factors(user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,factor_type text,status text);
CREATE FUNCTION auth.jwt()RETURNS jsonb LANGUAGE sql AS $$SELECT nullif(current_setting('request.jwt.claims',true),'')::jsonb$$;
CREATE FUNCTION auth.uid()RETURNS uuid LANGUAGE sql AS $$SELECT(auth.jwt()->>'sub')::uuid$$;
CREATE TABLE storage.buckets(id text PRIMARY KEY,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
CREATE TABLE public.support_threads(id uuid PRIMARY KEY,user_id uuid,app text,subject text,version integer,status text,created_at timestamptz DEFAULT now(),updated_at timestamptz DEFAULT now(),owner_seen_at timestamptz DEFAULT '-infinity',user_seen_at timestamptz DEFAULT '-infinity');
CREATE TABLE public.support_messages(id uuid PRIMARY KEY,thread_id uuid,author_id uuid,owner_reply boolean,body text,created_at timestamptz DEFAULT clock_timestamp());
CREATE TABLE salah_support_private.photos(message_id uuid,object_path text,photo_index integer);`);
for(const name of ['20261011194033_staff_cabinet.sql','20261011221126_staff_support_privacy.sql','20261012160940_staff_message_status.sql','20261012174334_staff_background_notifications.sql','20261118084403_staff_message_deletion.sql','20261216141509_staff_reactions.sql'])await db.exec(await fs.readFile(new URL('../supabase/migrations/'+name,import.meta.url),'utf8'));
const owner='dc1eb1cc-6f8f-472f-a937-735fbfbba4b7',alice=randomUUID(),bob=randomUUID(),outsider=randomUUID(),sessions=new Map();
for(const user of [owner,alice,bob,outsider]){const session=randomUUID();sessions.set(user,session);await db.query("INSERT INTO auth.users(id,email_confirmed_at,raw_user_meta_data)VALUES($1,now(),$2)",[user,JSON.stringify({nickname:user===alice?'Alice':user===bob?'Bob':'Fixture',role:'owner'})]);await db.query('INSERT INTO auth.sessions(id,user_id)VALUES($1,$2)',[session,user]);await db.query("INSERT INTO auth.mfa_factors VALUES($1,'totp','verified')",[user]);}
async function as(user,aal='aal2',session=sessions.get(user)){await db.query("SELECT set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:user,session_id:session,aal})]);}
async function rpc(action,args={}){const fn=action.startsWith('chat.push.')?'chat_push_request':action.startsWith('chat.')?'chat_request':'request';return(await db.query(`SELECT salah_staff_private.${fn}($1,$2::jsonb)AS data`,[action,JSON.stringify(args)])).rows[0].data;}
async function denied(action,args,code='42501'){await assert.rejects(()=>rpc(action,args),e=>e.code===code);checks++;}
await as(owner);for(const user of [alice,bob])await rpc('member.set',{userId:user,role:'admin',active:true});
await as(alice);const room=(await rpc('chat.open',{userId:bob})).id,team=(await rpc('chat.rooms')).find(r=>r.kind==='team').id;

const allowed=['👍','❤️','😂','😮','😢','🤲','🔥','👏','😊','💯','🤝','🤍'];
const send=async(roomId,body)=>{
 const messageId=randomUUID();
 await rpc('chat.send',{roomId,messageId,body,files:[]});
 return messageId;
};
const messageId=await send(room,'hello');
const args={roomId:room,messageId,emoji:'👍'};
const react=emoji=>rpc('chat.react',{...args,emoji});
const check=async(emoji,expected)=>{
 const result=await react(emoji);
 assert.deepEqual(result,{reactions:expected});
 checks++;
};
const status=await rpc('chat.status'),rooms=await rpc('chat.rooms');
for(const emoji of allowed){
 assert.deepEqual(validateAction('chat.react',{...args,emoji}),{...args,emoji});
 await check(emoji,[{emoji,count:1,mine:true}]);
}
await check('👍',[{emoji:'👍',count:1,mine:true}]);
await check('👍',[{emoji:'👍',count:1,mine:true}]);
assert.deepEqual(await rpc('chat.status'),status);
assert.deepEqual(await rpc('chat.rooms'),rooms);
const original=await rpc('chat.read',{roomId:room});
assert.deepEqual(original.messages[0].reactions,[{emoji:'👍',count:1,mine:true}]);
await as(bob);
const fromBob=await rpc('chat.read',{roomId:room});
assert.deepEqual(fromBob.messages[0].reactions,[{emoji:'👍',count:1,mine:false}]);
await check('👍',[{emoji:'👍',count:2,mine:true}]);
assert.equal((await rpc('chat.read',{roomId:room})).visibilityVersion,fromBob.visibilityVersion);
const swapped=(await react('❤️')).reactions;
assert.deepEqual(swapped.find(r=>r.mine),{emoji:'❤️',count:1,mine:true});
assert.deepEqual(swapped.find(r=>!r.mine),{emoji:'👍',count:1,mine:false});
assert.deepEqual(validateAction('chat.react',{...args,emoji:null}),{...args,emoji:null});
await check(null,[{emoji:'👍',count:1,mine:false}]);
await check(null,[{emoji:'👍',count:1,mine:false}]);
for(const invalid of [{roomId:room,messageId},{...args,emoji:'❤️❤️'},{...args,emoji:'😐'},{...args,emoji:1},{...args,emoji:[]},{...args,userId:alice},{...args,messageId:0},{...args,roomId:'team'}]){
 assert.throws(()=>validateAction('chat.react',invalid));checks++;
}
await denied('chat.react',{...args,userId:alice},'22023');
await denied('chat.react',{roomId:room,messageId},'22023');
await denied('chat.react',{...args,emoji:'🎵'},'23514');
await denied('chat.react',{...args,roomId:team});
await denied('chat.react',{...args,messageId:randomUUID()});
const quote=randomUUID();
await rpc('chat.send',{roomId:room,messageId:quote,body:'reply',files:[],replyTo:messageId});
const reply=await rpc('chat.read',{roomId:room});
assert.equal(reply.messages[1].reply.id,messageId);
assert.equal(reply.messages[1].reply.reactions,undefined);
assert.deepEqual(reply.messages[1].reactions,[]);
await rpc('chat.delete',{roomId:room,messageId,scope:'self'});
await denied('chat.react',args);
assert.equal((await rpc('chat.read',{roomId:room})).messages.length,1);
await as(owner);
await denied('chat.react',args);
await denied('chat.read',{roomId:room});
await as(outsider);await denied('chat.react',args);
await as(alice,'aal1');await denied('chat.react',args);
await as(alice,'aal2',randomUUID());await denied('chat.react',args);
await as(alice);
await check('🔥',[{emoji:'🔥',count:1,mine:true}]);
await rpc('chat.delete',{roomId:room,messageId,scope:'everyone'});
await denied('chat.react',args);
const deleted=(await rpc('chat.read',{roomId:room})).messages.find(m=>m.id===messageId);
yes(deleted.redacted&&!deleted.reactions);
const count=async id=>(await db.query('SELECT count(*)::int AS n FROM salah_staff_private.chat_reactions WHERE message_id=$1',[id])).rows[0].n;
assert.equal(await count(messageId),0);
const teamId=await send(team,'shared'),teamArgs={roomId:team,messageId:teamId,emoji:'🤲'};
await rpc('chat.react',teamArgs);
await as(bob);
assert.deepEqual(await rpc('chat.react',teamArgs),{reactions:[{emoji:'🤲',count:2,mine:true}]});
await rpc('chat.clear',{roomId:team,operationId:randomUUID(),scope:'self'});
await denied('chat.react',teamArgs);
await as(owner);
assert.deepEqual((await rpc('chat.read',{roomId:team})).messages[0].reactions,[{emoji:'🤲',count:2,mine:false}]);
const clear={roomId:team,scope:'everyone',operationId:randomUUID()};
await rpc('chat.clear',clear);
await denied('chat.react',teamArgs);
assert.equal(await count(teamId),0);
const newMessage=await send(team,'new');
await rpc('chat.react',{...teamArgs,messageId:newMessage});
await rpc('chat.clear',clear);
assert.equal(await count(newMessage),1,'Replaying clear does not remove new reactions');
await rpc('member.set',{userId:bob,role:'admin',active:false});
await as(bob);
await denied('chat.react',{...teamArgs,messageId:newMessage});
for(const role of ['anon','authenticated']){
 yes(!(await db.query("SELECT has_table_privilege($1,'salah_staff_private.chat_reactions','SELECT,INSERT,UPDATE,DELETE') AS allowed",[role])).rows[0].allowed);
 for(const fn of ['chat_request(text,jsonb)','chat_request_before_reactions(text,jsonb)','chat_reaction_summary(uuid)']){
  yes(!(await db.query("SELECT has_function_privilege($1,$2,'EXECUTE') AS allowed",[role,'salah_staff_private.'+fn])).rows[0].allowed);
 }
}
yes((await db.query("SELECT relrowsecurity FROM pg_class WHERE oid='salah_staff_private.chat_reactions'::regclass")).rows[0].relrowsecurity);
const claims={sub:alice,session_id:sessions.get(alice),iss:PROJECT+'/auth/v1',aal:'aal2'},calls=[];
const handler=createStaffHandler({getUser:async()=>({data:{user:{id:alice,email_confirmed_at:'2026-01-01'}}}),getClaims:async()=>({data:{claims}}),
 rpc:async(action,args)=>{
  calls.push(action);
  if(action==='gate')return {id:alice,owner:false,role:'admin',permissions:[],mfaRequired:false};
  await as(alice);
  return rpc(action,args);
 },storage:{},nativeSenderReady:()=>true});
const submit=args=>handler(new Request(PROJECT+'/functions/v1/staff-cabinet',{method:'POST',headers:{Authorization:'Bearer '+'a'.repeat(30),Origin:'https://skodytunez-maker.github.io','Content-Type':'application/json'},body:JSON.stringify({action:'chat.react',args})}));
assert.equal((await submit(args)).status,403);
assert.deepEqual(calls,['gate','chat.react']);
assert.equal((await submit({...args,emoji:'<script>'})).status,400);
const response=await submit({...teamArgs,messageId:newMessage});
assert.equal(response.status,200);
const body=JSON.stringify(await response.json());
yes(body.includes('🤲')&&!body.includes(alice)&&!body.includes(owner));
await db.close();
console.log('PASS staff reactions in direct/team rooms, per-actor counts, idempotent replace/remove, hidden and cleared history, redaction, ACL, MFA, HTTP.');
