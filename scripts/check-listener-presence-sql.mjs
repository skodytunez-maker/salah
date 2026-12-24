import{combinedPublicBoard}from '../supabase/functions/reciter-competition/guest-board.mjs';
import{createAccountProgressDb}from '../supabase/functions/reciter-competition/progress-db.mjs';
import{createLiveBoardLoader}from '../supabase/functions/reciter-competition/live-board.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {stripTypeScriptTypes} from 'node:module';
import {PGlite} from '../tests/staff/node_modules/@electric-sql/pglite/dist/index.js';
import {listenerPresencePacket,createListenerPresenceDb} from '../supabase/functions/reciter-competition/listener-presence.mjs';
import {publicListenerRows} from '../supabase/functions/reciter-competition/listener-labels.mjs';
import * as core from '../supabase/functions/reciter-competition/core.mjs';
import {readListeningTotals} from '../supabase/functions/reciter-competition/listening-totals.mjs';
const pg=new PGlite(),uid='11111111-1111-4111-8111-111111111111',sid='22222222-2222-4222-8222-222222222222',tab='33333333-3333-4333-8333-333333333333',tab2='44444444-4444-4444-8444-444444444444',publicId='55555555-5555-4555-8555-555555555555';
await pg.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create schema salah_together_private;create table salah_together_private.members(person uuid primary key,room uuid);create table salah_together_private.rooms(id uuid primary key,owner_id uuid,source text,created timestamptz,progress timestamptz,measured bigint,paused boolean,stopped boolean);create table salah_together_private.days(person uuid,day date,ms bigint,primary key(person,day));create schema storage;create schema salah_competition_private;
create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean,banned_until timestamptz,raw_user_meta_data jsonb);
create table auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz);
create table salah_competition_private.preferences(user_id uuid primary key,enabled boolean);
create table public.reciter_listener_visibility(user_id uuid primary key,public_id uuid,mode text);
create table salah_competition_private.awards(user_id uuid,kind text);
create table storage.objects(bucket_id text,name text);
create function public.competition_board(text,date) returns table(user_id uuid,reciter text,seconds bigint,place bigint) language sql as $$select u.id,'ar.alafasy',120::bigint,1::bigint from auth.users u join salah_competition_private.preferences p on p.user_id=u.id join public.reciter_listener_visibility v on v.user_id=u.id where p.enabled and v.mode<>'hidden' and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)$$;`);
const migration=(await fs.readdir(new URL('../supabase/migrations/',import.meta.url))).find(x=>x.endsWith('_listener_playback_presence.sql'));
await pg.exec(await fs.readFile(new URL('../supabase/migrations/20261217173000_radio_progress.sql',import.meta.url),'utf8'));
await pg.exec(await fs.readFile(new URL('../supabase/migrations/'+migration,import.meta.url),'utf8'));
await pg.exec(await fs.readFile(new URL('../supabase/migrations/20261217191029_radio_listener_badge.sql',import.meta.url),'utf8'));
await pg.query("insert into auth.users values($1,now(),false,null,'{\"nickname\":\"Fixture\"}')",[uid]);await pg.query('insert into auth.sessions values($1,$2,null)',[sid,uid]);await pg.query('insert into salah_competition_private.preferences values($1,true)',[uid]);await pg.query("insert into public.reciter_listener_visibility values($1,$2,'profile')",[uid,publicId]);
const queries=[];
function tag(connection){
 const sql=(strings,...args)=>{
  const values=[];let query='';
  for(let i=0;i<strings.length;i++){
   query+=strings[i];if(i===args.length)continue;
   const value=args[i];
   if(value?.query!==undefined){const offset=values.length;query+=value.query.replace(/\$(\d+)/g,(_,index)=>'$'+(offset+Number(index)));values.push(...value.values);}
   else{values.push(value);query+='$'+values.length;}
  }
  return {query,values,then(resolve,reject){
   queries.push(query);
   const result=query.includes('pg_advisory_xact_lock')?Promise.resolve([]):connection.query(query,values).then(r=>r.rows);
   return result.then(resolve,reject);
  }};
 };
 sql.begin=fn=>connection.transaction(tx=>fn(tag(tx)));return sql;
}
await pg.exec("create schema if not exists salah_visits_private;create table salah_visits_private.guest_activity_presence(device_hash text,kind text,active boolean,reported_at timestamptz);create table salah_competition_private.guest_players(public_id uuid primary key,activity_hash text,claimed_by uuid,created_at timestamptz default now());create function salah_competition_private.guest_scores(text,date)returns table(guest_id uuid,reciter text,seconds bigint)language sql as $$select null::uuid,null::text,0::bigint where false$$;create table salah_competition_private.favorite_state(user_id uuid,period text,bucket date,reciter text);create function public.competition_scores(text,date)returns table(user_id uuid,reciter text,seconds bigint)language sql as $$select id,'ar.alafasy',120::bigint from auth.users$$;");
const aliasMigration=(await fs.readdir(new URL('../supabase/migrations/',import.meta.url))).find(x=>x.endsWith('_guest_stone_aliases.sql'));assert.ok(aliasMigration,'The public board fixture requires the private guest alias migration');
await pg.exec(await fs.readFile(new URL('../supabase/migrations/'+aliasMigration,import.meta.url),'utf8'));
const sql=tag(pg),db=createListenerPresenceDb(sql),user={id:uid,session:sid};const packet=(sequence,playing=true,t=tab)=>listenerPresencePacket({action:'presence',tab:t,sequence,playing});
for(const data of [{action:'presence',tab,sequence:1,playing:true,user_id:uid},{action:'presence',tab:'bad',sequence:1,playing:true},{action:'presence',tab,sequence:-1,playing:true},{action:'presence',tab,sequence:1,playing:'true'}])assert.throws(()=>listenerPresencePacket(data));
assert.equal((await db.update(user,packet(1))).playing,true);assert.equal((await db.update(user,packet(3,false))).accepted,true);assert.equal((await db.update(user,packet(2,true))).accepted,false);assert.equal((await pg.query('select playing from salah_competition_private.listener_presence')).rows[0].playing,false,'A delayed playing request cannot resurrect paused playback');
assert.equal((await db.update(user,packet(4))).playing,true);assert.equal((await db.update(user,packet(1,true,tab2))).playing,true);await db.update(user,packet(5,false));
const backend=await fs.readFile(new URL('../supabase/functions/reciter-competition/index.ts',import.meta.url),'utf8');const boardCode=backend.slice(backend.indexOf('async function publicBoard('),backend.indexOf('Deno.serve('));const ctx=vm.createContext({sql,publicListenerRows,combinedPublicBoard});vm.runInContext(stripTypeScriptTypes(boardCode)+'\nglobalThis.board=publicBoard;',ctx);
assert.throws(()=>listenerPresencePacket({action:'presence',tab,sequence:6,playing:true,radio:'true'}));
assert.throws(()=>listenerPresencePacket({action:'presence',tab,sequence:6,playing:false,radio:true}));
const onRadio=listenerPresencePacket({action:'presence',tab,sequence:6,playing:true,radio:true});
assert.ok((await db.update(user,onRadio)).accepted);
assert.equal((await ctx.board('all','2026-10-27')).items[0].activeRadio,true);
assert.equal((await combinedPublicBoard(sql,'all','2026-10-27',{},true,{thin:true,shared:true})).items[0].activeRadio,true);
await db.update(user,packet(7,false));
assert.equal((await db.update(user,onRadio)).accepted,false);
assert.equal((await ctx.board('all','2026-10-27')).items[0].activeRadio,undefined,'The remaining active tab is ordinary playback');
let board=await ctx.board('all','2026-10-27');assert.equal(board.items[0].activeForSeconds,45,'Another playing tab retains status');assert.equal(board.items[0].seconds,120);const response=JSON.stringify(board);assert.ok(!response.includes(uid)&&!response.includes(sid)&&!response.includes(tab2),'Public status never contains account/session/tab IDs');
await pg.query("update salah_competition_private.listener_presence set reported_at=now()-interval '46 seconds'");assert.equal((await ctx.board('all','2026-10-27')).items[0].activeForSeconds,0,'Lost connections expire');
const sharedBadge=async thin=>(await combinedPublicBoard(sql,'all','2026-10-27',{},true,{thin,shared:true})).items[0];
await pg.query("insert into salah_together_private.rooms values($1,$2,'radio',now(),now(),1000,false,false)",[tab,tab2]);
assert.equal((await sharedBadge(true)).activeForSeconds,0,'Invitation alone is insufficient');
await pg.query("insert into salah_together_private.members values($1,$2)",[uid,tab]);
for(const thin of [false,true]){
 const joined=await sharedBadge(thin);
 assert.equal(joined.activeRadio,true,'Accepted radio listener gets the live radio badge');
 assert.ok(joined.activeForSeconds>0&&joined.activeForSeconds<=12);
 assert.equal(joined.togetherForSeconds,joined.activeForSeconds);
 assert.equal(joined.seconds,120);
 assert(!JSON.stringify(joined).includes(tab2));
}
await pg.query("update salah_together_private.rooms set source='quran'");
assert.equal((await sharedBadge(true)).activeRadio,undefined);
assert.ok((await sharedBadge(true)).togetherForSeconds>0);
for(const change of ["paused=true","stopped=true","progress=now()-interval '13 seconds'","measured=0","owner_id='"+uid+"'"]){
 await pg.query('update salah_together_private.rooms set '+change);
 assert.equal((await sharedBadge(false)).activeForSeconds,0,change);
 assert.equal((await sharedBadge(true)).togetherForSeconds,undefined,change);
 await pg.query("update salah_together_private.rooms set source='radio',paused=false,stopped=false,progress=now(),measured=1000,owner_id=$1",[tab2]);
}
await pg.query("update salah_together_private.rooms set owner_id=$1",[uid]);
await pg.query("insert into salah_together_private.members values($1,$2)",[tab2,tab]);
assert.ok((await sharedBadge(true)).togetherForSeconds>0,'Host gets people badge with a participant');
await pg.query("delete from salah_together_private.members where person=$1",[tab2]);
assert.equal((await sharedBadge(false)).togetherForSeconds,undefined,'Host alone has no people badge');
await pg.query("delete from salah_together_private.members");
assert.equal((await sharedBadge(true)).activeForSeconds,0);
await db.update(user,packet(2,true,tab2));await pg.query("update public.reciter_listener_visibility set mode='initial'");const anonymous=(await ctx.board('all','2026-10-27')).items[0];assert.equal(anonymous.activeForSeconds,45);assert.ok(!anonymous.nickname&&!anonymous.hasPhoto,'Anonymous playback never exposes a name or photo');assert.equal((await db.update(user,packet(3,true,tab2))).playing,true);
await pg.query("update public.reciter_listener_visibility set mode='hidden'");assert.equal((await ctx.board('all','2026-10-27')).items.length,0);assert.equal((await db.update(user,packet(4,true,tab2))).playing,false,'Hidden participants never publish listening status');
await pg.query("update public.reciter_listener_visibility set mode='profile'");await db.update(user,packet(5,true,tab2));await pg.query('update salah_competition_private.preferences set enabled=false');assert.equal((await ctx.board('all','2026-10-27')).items.length,0);await pg.query('update salah_competition_private.preferences set enabled=true');
await pg.query("update auth.users set banned_until=now()+interval '1 hour'");assert.equal((await ctx.board('all','2026-10-27')).items[0].activeForSeconds,0);await assert.rejects(db.update(user,packet(5,true,tab2)),e=>e.status===401);await pg.query('update auth.users set banned_until=null');
await pg.query("update auth.sessions set not_after=now()-interval '1 second'");assert.equal((await ctx.board('all','2026-10-27')).items[0].activeForSeconds,0);await assert.rejects(db.update(user,packet(5,true,tab2)),e=>e.status===401);await pg.query('update auth.sessions set not_after=null');
await pg.query('update salah_competition_private.listener_presence_limits set attempts=120');assert.equal((await db.update(user,packet(6,true,tab2))).retry,true);await pg.query('update salah_competition_private.listener_presence_limits set attempts=1');
await pg.query('delete from auth.sessions where id=$1',[sid]);assert.equal((await pg.query('select count(*)::int n from salah_competition_private.listener_presence')).rows[0].n,0,'Session deletion removes its playback rows');
// Exercise the complete HTTP handler with a synthetic, locally validated auth response.
await pg.query('insert into auth.sessions values($1,$2,null)',[sid,uid]);let serve;
const token='fixture.'+Buffer.from(JSON.stringify({sub:uid,session_id:sid})).toString('base64url')+'.fixture';
const edge=vm.createContext({...core,combinedPublicBoard,createAccountProgressDb,createLiveBoardLoader,readListeningTotals,listenerPresencePacket,createListenerPresenceDb,publicListenerRows,postgres:()=>sql,Deno:{env:{get:()=> 'https://fixture.invalid'},serve:fn=>serve=fn},fetch:async()=>new Response(JSON.stringify({id:uid,email_confirmed_at:'2026-10-01',is_anonymous:false})),Request,Response,URL,JSON,Date,atob,AbortSignal});
vm.runInContext(stripTypeScriptTypes(backend.replace(/^import.*\n/gm,'')),edge);
const request=(body,authorized=true)=>new Request('https://fixture.invalid/functions/v1/reciter-competition',{method:'POST',headers:{'Content-Type':'application/json',...(authorized?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
const callStart=queries.length;assert.equal((await serve(request({action:'presence',tab,sequence:1,playing:true}))).status,200);assert.ok(!queries.slice(callStart).some(q=>q.includes('competition_refresh')||q.includes('legacy')),'The HTTP route bypasses score initialization');
assert.equal((await serve(request({action:'presence',tab,sequence:2,playing:true,user_id:uid}))).status,400);
assert.equal((await serve(request({action:'presence',tab,sequence:2,playing:true},false))).status,401);
await pg.query('delete from auth.sessions where id=$1',[sid]);assert.equal((await serve(request({action:'presence',tab,sequence:2,playing:true}))).status,401);
for(const role of ['anon','authenticated']){await pg.exec('set role '+role);await assert.rejects(pg.query('select * from salah_competition_private.listener_presence'),/permission denied/);await pg.exec('reset role');}
const protection=(await pg.query("select relname,relrowsecurity from pg_class where relname in('listener_presence','listener_presence_limits')")).rows;assert.equal(protection.length,2);assert.ok(protection.every(x=>x.relrowsecurity));
assert.ok(!queries.some(q=>/insert into .*totals|update .*totals|competition_refresh|insert into .*awards/i.test(q)),'Presence never credits minutes, changes positions or creates awards');
await pg.close();console.log('PASS: actual PostgreSQL migration/queries, private RLS, active session checks, monotonic tombstones, multiple tabs, 45-second expiry, hidden/anonymous profiles, opt-out, rate limit and unchanged scores.');
