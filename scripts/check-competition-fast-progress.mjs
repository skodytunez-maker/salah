import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import{stripTypeScriptTypes}from 'node:module';
import{PGlite}from '../tests/staff/node_modules/@electric-sql/pglite/dist/index.js';
import * as competitionCore from '../supabase/functions/reciter-competition/core.mjs';
import{createAccountProgressDb}from '../supabase/functions/reciter-competition/progress-db.mjs';
import{guestRankPacket,createGuestRankHandler}from '../supabase/functions/guest-competition/core.mjs';
import{createGuestRankDb}from '../supabase/functions/guest-competition/db.mjs';
import{combinedPublicBoard}from '../supabase/functions/reciter-competition/guest-board.mjs';
import{createLiveBoardLoader}from '../supabase/functions/reciter-competition/live-board.mjs';
import{listenerPresencePacket,createListenerPresenceDb}from '../supabase/functions/reciter-competition/listener-presence.mjs';
const{competitionProgress}=competitionCore;
process.on('uncaughtException',error=>{console.error(error.stack,error.query||'');process.exit(1);});
const pg=new PGlite(),user={id:'11111111-1111-4111-8111-111111111111',session:'22222222-2222-4222-8222-222222222222'},device='33333333-3333-4333-8333-333333333333',guestDevice='44444444-4444-4444-8444-444444444444',activity='55555555-5555-4555-8555-555555555555',secret='a'.repeat(64),a='ar.alafasy',b='ar.husary',day=new Date().toISOString().slice(0,10),yesterday=new Date(Date.now()-86400000).toISOString().slice(0,10);
await pg.exec("create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create schema salah_together_private;create table salah_together_private.members(person uuid primary key,room uuid);create table salah_together_private.rooms(id uuid primary key,owner_id uuid,source text,created timestamptz,progress timestamptz,measured bigint,paused boolean,stopped boolean);create table salah_together_private.days(person uuid,day date,ms bigint,primary key(person,day));create schema storage;create schema salah_visits_private;create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean default false,banned_until timestamptz,raw_user_meta_data jsonb default '{}');create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id),not_after timestamptz);create table storage.objects(bucket_id text,name text);create table public.reciter_listener_visibility(user_id uuid primary key references auth.users(id),public_id uuid default gen_random_uuid(),listener_hash text,mode text);create table public.reciter_popularity_minutes(listener_hash text,day date,reciter text,minutes integer,extra_seconds integer default 0);create table salah_visits_private.activity_budgets(bucket timestamptz primary key,hits integer);create table salah_visits_private.activity_daily_budgets(day date primary key,hits integer);create table salah_visits_private.guest_activity_presence(device_hash text,kind text,active boolean,reported_at timestamptz);");
await pg.exec(await fs.readFile(new URL('../supabase/reciter-competition.sql',import.meta.url),'utf8'));
await pg.exec(await fs.readFile(new URL('../supabase/migrations/20261217173000_radio_progress.sql',import.meta.url),'utf8'));
await pg.exec(await fs.readFile(new URL('../supabase/guest-competition.sql',import.meta.url),'utf8'));
for(const suffix of['_listener_playback_presence.sql','_guest_credit_controls.sql','_guest_credit_revision.sql','_guest_stone_aliases.sql','_confirmed_competition_progress.sql','_radio_listener_badge.sql']){const name=(await fs.readdir(new URL('../supabase/migrations/',import.meta.url))).find(file=>file.endsWith(suffix));assert.ok(name);await pg.exec(await fs.readFile(new URL('../supabase/migrations/'+name,import.meta.url),'utf8'));}
await pg.query("insert into auth.users(id,email_confirmed_at,raw_user_meta_data)values($1,now(),'{\"nickname\":\"PRIVATE-NAME\"}')",[user.id]);await pg.query('insert into auth.sessions(id,user_id)values($1,$2)',[user.session,user.id]);await pg.query('insert into salah_competition_private.preferences(user_id)values($1)',[user.id]);await pg.query("insert into public.reciter_listener_visibility(user_id,listener_hash,mode)values($1,$2,'profile')",[user.id,'f'.repeat(64)]);
let refreshes=0,queries=0;function tag(connection){const sql=(parts,...values)=>{let query=parts[0];for(let i=0;i<values.length;i++)query+='$'+(i+1)+parts[i+1];return{then(resolve,reject){queries++;if(query.includes('select public.competition_refresh()'))refreshes++;return connection.query(query,values).then(result=>result.rows).then(resolve,reject);}};};sql.json=JSON.stringify;sql.begin=fn=>connection.transaction(tx=>fn(tag(tx)));return sql;}
const sql=tag(pg),account=createAccountProgressDb(sql),guest=createGuestRankDb(sql);
const compact=(seconds,reciter=a,date=day)=>competitionProgress({action:'progress',device,totals:{[reciter]:seconds},days:{[date]:{[reciter]:seconds}},timeZone:'UTC'});
const full=(seconds,reciter=a,date=day)=>({...compact(seconds,reciter,date)});
const guestPacket=(action,seconds,extra={})=>guestRankPacket({action,device:guestDevice,secret,...(['snapshot','progress'].includes(action)?{totals:{[a]:seconds},days:{[day]:{[a]:seconds}},timeZone:'UTC'}:{}),...extra});
const ready=async()=>pg.exec("update salah_competition_private.progress_request_limits set last_at=clock_timestamp()-interval '2 seconds'");
assert.throws(()=>competitionProgress({action:'progress',device,totals:{[a]:1},days:{[day]:{[a]:1}},timeZone:'UTC',resumeCredit:device}));
assert.throws(()=>competitionProgress({action:'progress',device,totals:Object.fromEntries(['ar.alafasy','ar.husary','ar.minshawi','ar.badralturki','ar.idrisabkar'].map(id=>[id,1])),days:{[day]:{[a]:1}},timeZone:'UTC'}));
assert.throws(()=>guestPacket('progress',1,{resumeCredit:device}));
assert.equal((await account.apply(user,compact(1))).needsFull,true);
assert.equal((await account.apply(user,{device,totals:{},days:{},timeZone:'UTC'},{full:true})).needsFull,true);assert.equal((await pg.query('select count(*)::int n from salah_competition_private.sync_budgets')).rows[0].n,0,'An empty first request cannot create or reset import tolerance');
const initial=await account.apply(user,full(100),{full:true});assert.equal(initial.progressVersion,1);assert.equal(initial.accepted,true);assert.equal(refreshes,1);
assert.equal((await account.apply(user,compact(101))).accepted,true);await ready();assert.equal((await account.apply(user,compact(101))).accepted,true);
assert.equal(Number((await pg.query('select seconds from salah_competition_private.totals where user_id=$1',[user.id])).rows[0].seconds),101,'Cumulative replay never adds a second twice');assert.equal(refreshes,1,'Fast points never perform global favorite/notification refresh');
await pg.exec("update salah_competition_private.sync_budgets set available_seconds=0,refilled_at=clock_timestamp()+interval '1 hour'");await ready();await assert.rejects(()=>account.apply(user,compact(1,b)),/invalid_growth/);
await pg.exec("update salah_competition_private.sync_budgets set refilled_at=clock_timestamp()-interval '2 seconds'");await ready();assert.equal((await account.apply(user,compact(102))).accepted,true);
await pg.exec("update salah_competition_private.sync_budgets set last_full_at=clock_timestamp()-interval '11 seconds'");assert.equal((await account.apply(user,full(102),{full:true})).accepted,true,'Fast updated_at does not starve the independent full clock');assert.equal(refreshes,2);
await pg.exec("update salah_competition_private.sync_budgets set available_seconds=0,refilled_at=clock_timestamp()-interval '1 hour',last_full_at=clock_timestamp()-interval '11 seconds'");assert.equal((await account.apply(user,full(3600),{full:true})).accepted,true,'Server elapsed budget allows genuine offline full catch-up');
await pg.exec("update salah_competition_private.sync_budgets set available_seconds=0,refilled_at=clock_timestamp()+interval '1 hour'");await ready();await assert.rejects(()=>account.apply(user,compact(3601)),/invalid_growth/);
await pg.exec("update salah_competition_private.sync_budgets set available_seconds=120");await ready();await assert.rejects(()=>account.apply(user,compact(3600,a,yesterday)),/invalid_growth/,'Partial day highwaters cannot outgrow the lifetime ledger');
await pg.query("update public.reciter_listener_visibility set mode='hidden'where user_id=$1",[user.id]);await ready();await assert.rejects(()=>account.apply(user,compact(3600)),/disabled/);await pg.query("update public.reciter_listener_visibility set mode='profile'where user_id=$1",[user.id]);
const registered=await guest.apply(guestPacket('register',null,{activity}));assert.equal(registered.progressVersion,1);await pg.exec("update salah_competition_private.guest_players set created_at=clock_timestamp()-interval '2 minutes'");
assert.equal((await guest.apply(guestPacket('progress',1))).needsFull,true);await ready();assert.equal((await guest.apply(guestPacket('snapshot',60))).accepted,true);const normal=await guest.apply(guestPacket('progress',61));assert.equal(normal.accepted,true);assert.equal(normal.creditTotals,undefined);assert.equal(normal.rawDays,undefined);
const token='66666666-6666-4666-8666-666666666666';await pg.query('insert into salah_competition_private.guest_credit_controls(guest_id,paused_at,pause_token)values($1,now(),$2)',[registered.id,token]);await ready();const held=await guest.apply(guestPacket('progress',62));assert.equal(held.needsFull,true);assert.equal(held.creditPaused,true);assert.equal(held.creditTotals[a],61);assert.equal(Number((await pg.query('select seconds from salah_competition_private.guest_totals')).rows[0].seconds),61);
const resume=await guest.apply(guestPacket('snapshot',63,{resumeCredit:token}));assert.equal(resume.creditPaused,false);assert.equal(resume.creditTotals[a],61);assert.equal(resume.rawTotals[a],63);
await ready();const after=await guest.apply(guestPacket('progress',64,{creditRevision:resume.creditRevision}));assert.equal(after.accepted,true);assert.equal(after.creditTotals,undefined,'Normal controlled ACK stays compact');assert.ok(after.creditRevision>resume.creditRevision);assert.equal(Number((await pg.query('select seconds from salah_competition_private.guest_totals')).rows[0].seconds),62);
await ready();const stale=await guest.apply(guestPacket('progress',65,{creditRevision:resume.creditRevision}));assert.equal(stale.needsFull,true);assert.equal(stale.creditTotals[a],62);assert.equal(stale.rawTotals[a],64,'Changed controls return a full exact paired baseline, not unsent client raw values');
await pg.query('update salah_competition_private.guest_credit_controls set paused_at=now(),pause_token=gen_random_uuid()where guest_id=$1',[registered.id]);await ready();const changed=await guest.apply(guestPacket('progress',65,{creditRevision:after.creditRevision}));assert.equal(changed.needsFull,true);assert.equal(changed.creditPaused,true);assert.ok(changed.creditRevision>after.creditRevision);
const fullBoard=await combinedPublicBoard(sql,'all',day,{},true);assert.ok(Number.isSafeInteger(fullBoard.revision));let clock=0;const loader=createLiveBoardLoader({now:()=>clock}),beforeQueries=queries;const [thin,same]=await Promise.all([loader(sql,'all',day,'total'),loader(sql,'all',day,'total')]);assert.equal(queries,beforeQueries+1);assert.equal(thin,same);assert.equal(thin.listeningTotal,fullBoard.listeningTotal);assert.equal(thin.items.length,2);assert.ok(thin.items.every(row=>Object.keys(row).every(key=>['id','guest','mode','reciter','seconds','rank','totalSeconds','reciters','activeForSeconds'].includes(key))));assert.ok(!JSON.stringify(thin).includes('PRIVATE-NAME')&&!JSON.stringify(thin).includes(user.id)&&!JSON.stringify(thin).includes(secret));
assert.equal(await loader(sql,'all',day,'total'),thin);clock=1001;const fresh=await loader(sql,'all',day,'total');assert.ok(fresh.revision>thin.revision);await pg.query("update public.reciter_listener_visibility set mode='initial'where user_id=$1",[user.id]);clock+=1001;const privateRow=(await loader(sql,'all',day,'total')).items.find(row=>!row.guest);assert.equal(privateRow.mode,'initial');
const presenceBefore=(await pg.query('select sum(hits)::int n from salah_visits_private.activity_budgets')).rows[0].n;await ready();await guest.apply(guestPacket('progress',65,{creditRevision:changed.creditRevision}));assert.equal((await pg.query('select sum(hits)::int n from salah_visits_private.activity_budgets')).rows[0].n,presenceBefore,'Fast activity cannot exhaust the old presence budget');
// Exercise the actual authenticated HTTP route, not merely its DB adapter.
await pg.exec('create schema salah_staff_private;create table salah_staff_private.catalog(kind text,entity_id text)');let serve,authFailure=false;
const authToken='fixture.'+Buffer.from(JSON.stringify({sub:user.id,session_id:user.session})).toString('base64url')+'.fixture';
const edge=vm.createContext({...competitionCore,createAccountProgressDb,createLiveBoardLoader,combinedPublicBoard,listenerPresencePacket,createListenerPresenceDb,postgres:()=>sql,Deno:{env:{get:()=> 'https://fixture.invalid'},serve:fn=>serve=fn},fetch:async(_url,options)=>{assert.ok(options.signal instanceof AbortSignal,'Each Auth verification has a real bounded cancellation signal');if(authFailure)throw new DOMException('Timed out','TimeoutError');return new Response(JSON.stringify({id:user.id,email_confirmed_at:'2026-10-01',is_anonymous:false}));},Request,Response,URL,Date,JSON,atob,AbortSignal});
const backend=await fs.readFile(new URL('../supabase/functions/reciter-competition/index.ts',import.meta.url),'utf8');vm.runInContext(stripTypeScriptTypes(backend.replace(/^import.*\n/gm,'')),edge);
const request=(body,authorized=true)=>new Request('https://fixture.invalid',{method:'POST',headers:{'Content-Type':'application/json',...(authorized?{Authorization:'Bearer '+authToken}:{})},body:JSON.stringify(body)}),point={action:'progress',device,totals:{[a]:3600},days:{[day]:{[a]:3600}},timeZone:'UTC'};
assert.equal((await serve(request(point,false))).status,401);await ready();const beforeRefresh=refreshes;assert.equal((await serve(request(point))).status,200);assert.equal(refreshes,beforeRefresh,'The real fast HTTP path bypasses ensure, own awards and global rank refresh');
authFailure=true;const beforeAuthFailure=queries;assert.equal((await serve(request(point))).status,503);assert.equal(queries,beforeAuthFailure,'A timed-out Auth check fails closed before any SQL or credit write');authFailure=false;
assert.equal((await serve(request({...point,user_id:user.id}))).status,400);await pg.query('delete from auth.sessions where id=$1',[user.session]);assert.equal((await serve(request(point))).status,401,'A still-shaped JWT with a revoked live session cannot write fast progress');await pg.query('insert into auth.sessions(id,user_id)values($1,$2)',[user.session,user.id]);
const liveResponse=await serve(new Request('https://fixture.invalid?live=1&period=all&mode=total&day='+day));assert.equal(liveResponse.status,200);assert.equal((await liveResponse.json()).limited,false);assert.equal((await serve(new Request('https://fixture.invalid?live=1&period=all&mode=invalid&day='+day))).status,400);
const guestHandler=createGuestRankHandler(guest),guestRequest=body=>new Request('https://fixture.invalid',{method:'POST',headers:{Origin:'https://skodytunez-maker.github.io','Content-Type':'application/json'},body:JSON.stringify(body)}),guestPoint={...point,device:guestDevice,secret,totals:{[a]:65},days:{[day]:{[a]:65}},creditRevision:changed.creditRevision};
await ready();assert.equal((await guestHandler(guestRequest(guestPoint))).status,200);assert.equal((await guestHandler(guestRequest({...guestPoint,secret:'b'.repeat(64)}))).status,403);assert.equal((await guestHandler(guestRequest({...guestPoint,resumeCredit:token}))).status,400);
const envelope=items=>({items,listening_total:0,revision:Date.now()*1000}),record={id:device,guest:false,mode:'initial',reciter:a,seconds:1,place:1,total_seconds:1,reciters:[],active_for_seconds:0};
for(const items of[Array.from({length:1001},()=>record),[{...record,reciters:Array.from({length:129},()=>({reciter:a,seconds:1}))}],Array.from({length:1000},()=>({...record,reciter:'x'.repeat(800)}))]){const oversizedSql=async()=>[envelope(items)];await assert.rejects(()=>createLiveBoardLoader()(oversizedSql,'all',day,'total'),/live_resource_limit/);}
// Only seed the window actually used by the server clock. If a minute boundary
// falls between seeding and probing, repeat the setup once for the new window.
async function probeWindow(setup,probe){
 const minute=async()=>(await pg.query("select date_trunc('minute',clock_timestamp())::text as bucket")).rows[0].bucket;
 for(let attempt=0;attempt<2;attempt++){
  const before=await minute();
  await pg.exec(setup);
  const result=await probe();
  if(before===await minute())return result;
 }
 throw Error('Clock crossed both rate-limit probe windows');
}

const radioDevice='77777777-7777-4777-8777-777777777777';
const radioPacket=n=>({device:radioDevice,totals:{'@radio':n},days:{[day]:{'@radio':n}},timeZone:'UTC'});
assert.equal((await account.apply(user,radioPacket(60),{full:true})).accepted,true);
for(const n of [61,61,60]){
 await ready();assert.equal((await account.apply(user,radioPacket(n))).accepted,true);
}
const radioRows=await pg.query("select seconds from salah_competition_private.radio_progress where device_id=$1",[radioDevice]);
assert.deepEqual(radioRows.rows.map(r=>Number(r.seconds)),[61,61]);
assert.equal((await pg.query("select count(*)::int as n from salah_competition_private.totals where reciter='@radio'")).rows[0].n,0);
console.log('PASS: cumulative radio progress includes each second once, with no synthetic reciter.');
await pg.exec("update salah_competition_private.progress_request_limits set attempts=90,minute=date_trunc('minute',clock_timestamp())-interval '1 minute',last_at=clock_timestamp()-interval '2 seconds'");
assert.equal((await account.apply(user,compact(3600))).accepted,true,'A full previous minute must not throttle this minute');
const accountLimit=await probeWindow("update salah_competition_private.progress_request_limits set attempts=90,minute=date_trunc('minute',clock_timestamp()),last_at=clock_timestamp()-interval '2 seconds'",()=>account.apply(user,compact(3600)));
assert.equal(accountLimit.retry,true);
const guestLimit=await probeWindow("insert into salah_competition_private.progress_request_windows(bucket,hits) values(date_trunc('minute',clock_timestamp()),12000) on conflict(bucket) do update set hits=excluded.hits",()=>guest.apply(guestPacket('progress',65,{secret:'b'.repeat(64)})));
assert.equal(guestLimit.retry,true,'The dedicated global window bounds even invalid guest capabilities before lookup');
const dayLimit=await probeWindow("update salah_competition_private.progress_request_windows set hits=0;insert into salah_competition_private.progress_request_days(day,hits) values((clock_timestamp() at time zone 'UTC')::date,1200000) on conflict(day) do update set hits=excluded.hits",()=>pg.query('select salah_competition_private.allow_progress_window() allowed'));
assert.equal(dayLimit.rows[0].allowed,false);
await pg.exec('set role anon');await assert.rejects(()=>pg.query('select * from salah_competition_private.sync_budgets'),error=>error.code==='42501');await pg.exec('reset role');
await pg.close();console.log('PASS: actual compact account/guest cumulative ledgers, shared fast/full server-time budget, offline recovery, no per-tick slack, full-clock independence, held/changed guest offsets and revisions, secret-free same-SQL thin/full revisions, privacy changes, bounded cache/dedupe and isolated request budgets.');
