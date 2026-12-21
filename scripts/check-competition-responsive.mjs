import{reciterIsAvailable,visibleReciters}from '../dist/js/quran-reciters.js';
import{createCompetitionFastProgress}from '../dist/js/competition-fast-progress.js';
import{rankingUiContext}from './lib/ranking-language-fixture.mjs';
import{combinedPublicBoard}from '../supabase/functions/reciter-competition/guest-board.mjs';
import{createAccountProgressDb}from '../supabase/functions/reciter-competition/progress-db.mjs';
import{createLiveBoardLoader}from '../supabase/functions/reciter-competition/live-board.mjs';
import{reciterFilterTabs,recentReciters}from '../dist/js/quran-reciter-discovery.js';
import{listeningSummaryMarkup,updateListeningSummary,createLiveListeningTotal,createSharedListeningMotion}from '../dist/js/listening-summary.js';
import{readListeningTotals}from '../supabase/functions/reciter-competition/listening-totals.mjs';
import{personalDataAllowed}from '../dist/js/audience.js';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import{PGlite}from '../tests/staff/node_modules/@electric-sql/pglite/dist/index.js';
import{stripTypeScriptTypes}from 'node:module';
import{RECITERS,reciterHasSurah,adjacentReciterSurah}from '../dist/js/quran-reciters.js';
import{safeListener,rankTime}from '../dist/js/reciter-ranking-core.js';
import{listeningDayKey}from '../dist/js/reciter-popularity-core.js';
import{COMPETITION_PERIODS,competitionDay}from '../supabase/functions/reciter-competition/core.mjs';
import{listenerPresencePacket,createListenerPresenceDb}from '../supabase/functions/reciter-competition/listener-presence.mjs';
import{publicListenerRows}from '../supabase/functions/reciter-competition/listener-labels.mjs';
const id='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222',person={id,mode:'initial',initial:'A',reciter:'ar.alafasy',seconds:100,rank:1};
const flush=async()=>{for(let i=0;i<8;i++)await new Promise(resolve=>setImmediate(resolve));};
// One pending transport supplies all four periods; no request storm or stale private labels.
const clientSource=await fs.readFile(new URL('../dist/js/competition-client.js',import.meta.url),'utf8');let finish,calls=0,lastSignal;
const clientContext=vm.createContext(rankingUiContext({reciterIsAvailable,visibleReciters,createCompetitionFastProgress,personalDataAllowed,OWNER_PROJECT_URL:'https://fixture.invalid',OWNER_PUBLIC_KEY:'fixture-public',RECITERS,safeListener,listeningDayKey,read:(k,d)=>d,write:()=>true,Date,Intl,AbortController,AbortSignal,setTimeout,clearTimeout,fetch:async(url,opts)=>{calls++;assert.match(url,/boards=1/);lastSignal=opts.signal;return new Promise(resolve=>finish=()=>resolve({ok:true,json:async()=>({day:listeningDayKey(Date.now()),listeningTotals:{all:600,day:10,week:100,month:500},boards:Object.fromEntries(['all','day','week','month'].map((p,i)=>[p,{items:[{...person,seconds:100+i,totalSeconds:200+i}]}]))})}));},window:{dispatchEvent(){}},Event:class{}}));
const client=vm.runInContext(clientSource.replace(/^import.*\n/gm,'').replace(/export /g,'')+';({loadCompetition,cachedCompetition,clearCompetitionCache,competitionListeningTotal})',clientContext);
const pending=['all','day','week','month'].map(p=>client.loadCompetition(p));assert.equal(calls,1);finish();const all=await Promise.all(pending);assert.deepEqual(all.map(rows=>rows[0].seconds),[100,101,102,103]);assert.equal(client.competitionListeningTotal('all'),600);assert.equal(client.competitionListeningTotal('day'),10);await client.loadCompetition('week');assert.equal(calls,1,'A warm period switch is immediate and makes no HTTP request');
const cancelled=client.loadCompetition('all',{force:true});client.clearCompetitionCache();assert.equal(lastSignal.aborted,true);finish();await assert.rejects(cancelled);assert.equal(client.cachedCompetition('all'),null,'A pre-privacy-change response must never repopulate the cache');
// Repeated account/poll events cannot invalidate a pending period result.
const pageSource=await fs.readFile(new URL('../dist/js/competition-page.js',import.meta.url),'utf8'),handlers={},requests=[],deferred=new Map(),cache=new Map();let html='',writes=0,local=0,shown=[],own={id},buttons=[];
const host={querySelector:()=>null,querySelectorAll:selector=>selector==='[data-competition-period]'?buttons:[],set innerHTML(value){html=value;writes++;buttons=['all','day','week','month'].map(p=>({dataset:{competitionPeriod:p}}));},get innerHTML(){return html;}};
const pageContext=vm.createContext(rankingUiContext({reciterIsAvailable,visibleReciters,reciterFilterTabs,recentReciters,listeningSummaryMarkup,updateListeningSummary,createLiveListeningTotal,createSharedListeningMotion,competitionListeningTotal:()=>null,personalDataAllowed,URLSearchParams,location:{hash:'#quran?view=reciters&filter=salah-top'},read:(k,d)=>d,write:()=>true,esc:String,toast(){},counterSyncStatus:()=>({signedIn:true}),RECITERS,RECITER_FAVORITES_KEY:'fixture',normalizeReciterFavorites:()=>[],RANK_INTENTION_PHRASES:['Намерение'],rankTime,listenerPrivacyMarkup:()=>'',bindPopularConsent(){},personalListening:()=>({totals:{'ar.alafasy':local}}),competitionOwn:()=>own,cachedCompetition:p=>cache.get(p)||null,preloadCompetition:async()=>[],clearCompetitionCache:()=>cache.clear(),loadCompetition:p=>{requests.push(p);return new Promise(resolve=>deferred.set(p,rows=>{cache.set(p,rows);resolve(rows);}));},refreshCompetitionOwn:async()=>null,saveCompetitionSettings:async()=>{},connectCompetitionNotifications:async()=>{},syncCompetitionNow:async()=>{},competitionMarkup:rows=>{shown=rows;return 'result:'+rows[0]?.seconds;},bindCompetitionView(){},captureCompetitionLayout:()=>new Map(),animateCompetitionChange(){},updateCompetitionTimes:(target,rows)=>shown=rows,window:{addEventListener:(name,fn)=>handlers[name]=fn,removeEventListener:name=>delete handlers[name]},document:{hidden:false,addEventListener(){},removeEventListener(){}},setInterval:()=>1,clearInterval(){},Date}));
const page=vm.runInContext(pageSource.replace(/^import.*\n/gm,'').replace(/export /g,'')+';({mountCompetition})',pageContext),stop=page.mountCompetition(host,()=>'<h1>Коран</h1>');
for(let i=0;i<30;i++)handlers['salah:competition-updated']();assert.equal(requests.length,1,'Background updates share the existing pending request');deferred.get('all')([{...person}]);await flush();assert.match(html,/result:100/,'The original delayed response still paints');
const before=writes;local=1;handlers['salah:personal-listening-progress']();assert.equal(writes,before);assert.equal(shown[0].seconds,100);assert.equal(shown[0].rank,1,'Local progress must not invent a new authoritative place');handlers['salah:personal-listening-progress']();assert.equal(shown[0].seconds,100,'A separate device counter cannot be added to confirmed history twice');
cache.set('day',[{...person,seconds:20}]);buttons.find(b=>b.dataset.competitionPeriod==='day').onclick();assert.match(html,/result:20/,'Cached day data paints before the network finishes');for(let i=0;i<30;i++)handlers['salah:competition-updated']();assert.equal(requests.filter(p=>p==='day').length,1);deferred.get('day')([{...person,seconds:22}]);await flush();assert.equal(shown[0].seconds,22);
buttons.find(b=>b.dataset.competitionPeriod==='week').onclick();buttons.find(b=>b.dataset.competitionPeriod==='month').onclick();deferred.get('month')([{...person,seconds:80}]);await flush();deferred.get('week')([{...person,seconds:50}]);await flush();assert.equal(shown[0].seconds,80,'A late previous-period response cannot replace the selected period');stop();assert.equal(handlers['salah:personal-listening-progress'],undefined);
// Exercise the actual Edge handler with synthetic read-only SQL rows.
const backend=await fs.readFile(new URL('../supabase/functions/reciter-competition/index.ts',import.meta.url),'utf8');let serve;const readPeriods=[];
const db=new PGlite();
const uid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
await db.exec(`
 create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create function auth.uid() returns uuid language sql as $$select current_setting('request.jwt.claim.sub',true)::uuid$$;create schema storage;create schema salah_competition_private;
 create table auth.users(id uuid primary key,raw_user_meta_data jsonb,banned_until timestamptz,email_confirmed_at timestamptz,is_anonymous boolean);
 create table auth.sessions(id uuid,user_id uuid,not_after timestamptz);
 create table storage.objects(bucket_id text,name text);
 create table public.reciter_listener_visibility(user_id uuid,public_id uuid,mode text);
 create table salah_competition_private.preferences(user_id uuid,enabled boolean);
 create table salah_competition_private.favorite_state(user_id uuid,period text,bucket date,reciter text);
 create table salah_competition_private.listener_presence(is_radio boolean default false,user_id uuid,session_id uuid,reported_at timestamptz,playing boolean);
 create table fixture_reciter_seconds(user_id uuid,reciter text,seconds bigint,heard_today boolean);
 create function public.competition_scores(text,date) returns table(user_id uuid,reciter text,seconds bigint) language sql stable as
 'select s.user_id,s.reciter,s.seconds from fixture_reciter_seconds s where $1<>''day'' or s.heard_today';
 insert into auth.users values
 ${[1,2,3,4,5,6].map(i=>"('"+uid(i)+"','"+JSON.stringify({nickname:i===1?'PRIVATE-CAROUSEL-IDENTITY':'Fixture '+i})+"',null,now(),false)").join(',')};
 insert into reciter_listener_visibility values
 ${[1,2,3,4,5,6].map(i=>"('"+uid(i)+"','"+uid(i+100)+"','"+(i===1?'initial':i===5?'hidden':'profile')+"')").join(',')};
 insert into salah_competition_private.preferences values
 ${[1,2,3,4,5,6].map(i=>"('"+uid(i)+"',"+(i!==6)+")").join(',')};
 insert into fixture_reciter_seconds values
 ('${uid(1)}','ar.alafasy',100,true),('${uid(1)}','ar.yasseraldossaricontinuous',100,false),
 ('${uid(2)}','ar.alafasy',150,true),('${uid(3)}','ar.alafasy',150,true),('${uid(4)}','ar.alafasy',70,true),
 ('${uid(5)}','ar.alafasy',9999,true),('${uid(6)}','ar.alafasy',9999,true);
 insert into salah_competition_private.favorite_state values ('${uid(1)}','all','1970-01-01','ar.yasseraldossaricontinuous');
`);
await db.exec(await fs.readFile(new URL('../supabase/migrations/20261217173000_radio_progress.sql',import.meta.url),'utf8'));
for(const migration of ['20261217080000_listen_together','20261217101500_together_contacts'])await db.exec(await fs.readFile(new URL('../supabase/migrations/'+migration+'.sql',import.meta.url),'utf8'));
await db.exec("create schema if not exists salah_visits_private;create table salah_visits_private.guest_activity_presence(device_hash text,kind text,active boolean,reported_at timestamptz);create table salah_competition_private.guest_players(public_id uuid primary key,activity_hash text,claimed_by uuid,created_at timestamptz default now());create function salah_competition_private.guest_scores(text,date)returns table(guest_id uuid,reciter text,seconds bigint)language sql as $$select null::uuid,null::text,0::bigint where false$$;");
const aliasMigration=(await fs.readdir(new URL('../supabase/migrations/',import.meta.url))).find(x=>x.endsWith('_guest_stone_aliases.sql'));assert.ok(aliasMigration,'The public board fixture requires the private guest alias migration');
await db.exec(await fs.readFile(new URL('../supabase/migrations/'+aliasMigration,import.meta.url),'utf8'));
const failOnce=new Set();
const sql=(strings,...args)=>{
 const segments=[];let query='';
 for(let i=0;i<strings.length;i++){
  query+=strings[i];if(i===args.length)continue;
  const value=args[i];
  if(value?.query!==undefined){const offset=segments.length;query+=value.query.replace(/\$(\d+)/g,(_,index)=>'$'+(offset+Number(index)));segments.push(...value.segments);}
  else{segments.push(value);query+='$'+segments.length;}
 }
 return {query,segments,then(resolve,reject){
  if(query.includes('ranked as (')&&failOnce.delete(segments[0]))return reject(Error('fixture: interrupted detailed query'));
  const result=query.includes('ranked as (')?(readPeriods.push(segments[0]),db.query(query,segments).then(r=>r.rows)):Promise.resolve().then(()=>{
   if(query.includes('competition_scores'))return COMPETITION_PERIODS.map(period=>({period,seconds:'600'}));
   assert.ok(query.includes('competition_board'),'Public snapshots execute only read-only board and summary queries');readPeriods.push(segments[0]);
   return[{...person,place:1,prefix:'AN',nickname:'PRIVATE-NEVER-PUBLISH',has_photo:false},{id:other,mode:'profile',initial:'A',prefix:'AL',nickname:'Public fixture',has_photo:false,reciter:'ar.alafasy',seconds:90,place:2}];
  });
  return result.then(resolve,reject);
 }};
};
const edgeContext=vm.createContext(rankingUiContext({reciterIsAvailable,visibleReciters,combinedPublicBoard,createAccountProgressDb,createLiveBoardLoader,currentTitleHolders:async()=>({week:null,month:null}),listenerPresencePacket,createListenerPresenceDb,readListeningTotals,personalDataAllowed,postgres:()=>sql,COMPETITION_PERIODS,competitionDay,publicListenerRows,Deno:{env:{get:()=> 'fixture'},serve:handler=>serve=handler},Request,Response,URL,JSON,Date,AbortSignal}));
vm.runInContext(stripTypeScriptTypes(backend.replace(/^import.*\n/gm,'')),edgeContext);
const testDay=listeningDayKey(Date.now());
const response=await serve(new Request('https://fixture.invalid?boards=1&day='+testDay));assert.equal(response.status,200);const body=await response.json();assert.deepEqual(Object.keys(body.boards).sort(),['all','day','month','week']);assert.equal(readPeriods.length,4);assert.equal(body.listeningTotals.all,570);assert.ok(!JSON.stringify(body).includes('PRIVATE-NEVER-PUBLISH'));assert.equal(body.boards.all.items.find(x=>x.id===uid(101)).initial,'P');
const legacy=await serve(new Request('https://fixture.invalid?period=week&day='+testDay));assert.equal((await legacy.json()).period,'week','Existing clients retain their original response');
assert.equal(body.boards.all.items[0].totalSeconds,undefined,'The existing public board contract remains compatible');
const richResponse=await serve(new Request('https://fixture.invalid?boards=1&details=reciters&day='+testDay));assert.equal(richResponse.status,200);
const rich=await richResponse.json(),overall=rich.boards.all.items;
assert.deepEqual(overall.map(x=>[x.id,x.rank,x.totalSeconds]),[[uid(101),1,200],[uid(102),2,150],[uid(103),2,150],[uid(104),4,70]]);
assert.deepEqual(overall[0].reciters,[{reciter:'ar.yasseraldossaricontinuous',seconds:100},{reciter:'ar.alafasy',seconds:100}]);
assert.equal(overall[0].reciter,'ar.yasseraldossaricontinuous','A favorite tie follows the existing saved preference');
assert.equal(overall[0].seconds,100);assert.equal(overall[3].reciters,undefined,'Only podium entries expose the reciter breakdown');
assert.equal(rich.boards.day.items[0].id,uid(102),'A different period uses its own scores and ranks');
for(const period of ['week','month'])assert.deepEqual(rich.boards[period].items.slice(0,2).map(x=>[x.id,x.rank,x.totalSeconds]),[[uid(101),1,200],[uid(102),2,150]],'Calendar rankings combine a listener’s credited seconds across every reciter');
assert.ok(!JSON.stringify(rich).includes('PRIVATE-CAROUSEL-IDENTITY'));
assert.equal(rich.listeningTotals.all,570,'The summary uses the same scores as all participant cards, not the legacy cached 600');
assert.equal(rich.listeningTotals.day,470,'Every period has its own matching summary');
assert.equal(rich.boards.all.listeningTotal,undefined,'The internal aggregate is not added to the board contract');
await db.exec("update fixture_reciter_seconds set seconds=seconds+4 where user_id='"+uid(1)+"' and reciter='ar.alafasy'");
const advanced=await (await serve(new Request('https://fixture.invalid?boards=1&details=reciters&day='+testDay))).json();
assert.equal(advanced.boards.all.items[0].totalSeconds,204);
assert.equal(advanced.listeningTotals.all,574,'Requests inside ten seconds cannot mix fresh cards with the previous aggregate');
await db.exec("update fixture_reciter_seconds set seconds=seconds-4 where user_id='"+uid(1)+"' and reciter='ar.alafasy'");
client.clearCompetitionCache();
clientContext.fetch=async url=>{
 assert.match(url,/details=reciters/);
 const payload=structuredClone(rich);payload.boards.all.items[0].reciters.push({reciter:'unknown.fixture',seconds:9999},{reciter:'ar.alafasy',seconds:100});
 return {ok:true,status:200,json:async()=>payload};
};
const parsedRich=await client.loadCompetition('all');
assert.equal(parsedRich[0].totalSeconds,200);
assert.deepEqual(JSON.parse(JSON.stringify(parsedRich[0].reciters)),overall[0].reciters,'The client strips unknown and duplicate reciters');
assert.ok(!Object.hasOwn(parsedRich[0],'nickname'));
const sortedFavorites=await client.loadCompetition('all',{mode:'favorite'});
assert.deepEqual(JSON.parse(JSON.stringify(sortedFavorites.map(x=>[x.id,x.rank]))),[[uid(102),1],[uid(103),1],[uid(101),3],[uid(104),4]]);
assert.equal(client.cachedCompetition('all')[0].id,uid(101),'Switching scores leaves the overall board intact');
client.clearCompetitionCache();let requestedBoardUrls=[],fixtureRevision=Math.max(...Object.values(rich.boards).map(board=>board.revision||0));
clientContext.fetch=async url=>{
 requestedBoardUrls.push(url);
 const withTotals=url.includes('details=reciters'),payload=structuredClone(withTotals?rich:body);
 // These are sequential new HTTP snapshots, not a replay of the earlier SQL response.
 for(const board of Object.values(payload.boards))board.revision=++fixtureRevision;
 if(withTotals)payload.boards.all.limited=true;
 return {ok:true,status:200,json:async()=>payload};
};
const fullFavorite=await client.loadCompetition('all',{mode:'favorite'});
assert.equal(requestedBoardUrls.length,2,'A capped total board also needs the server favorite ranking');
assert.match(requestedBoardUrls[0],/details=reciters/);
assert.doesNotMatch(requestedBoardUrls[1],/details=reciters/);
assert.equal(fullFavorite[0].id,body.boards.all.items[0].id);
// Aggregate before the 1000-row response cap.
await db.exec(`
 insert into auth.users select ('00000001-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'{"nickname":"Cap fixture"}',null,now(),false from generate_series(1,1001)i;
 insert into reciter_listener_visibility select id,id,'initial' from auth.users where id::text like '00000001-%';
 insert into salah_competition_private.preferences select id,true from auth.users where id::text like '00000001-%';
 insert into fixture_reciter_seconds select id,'ar.alafasy',1,true from auth.users where id::text like '00000001-%';
`);
const capped=await(await serve(new Request('https://fixture.invalid?boards=1&details=reciters&day='+testDay))).json();
assert.equal(capped.boards.all.items.length,1000);
assert.equal(capped.listeningTotals.all,1571,'The summary includes participants beyond the response cap');
assert.ok(capped.listeningTotals.all>capped.boards.all.items.reduce((sum,p)=>sum+p.totalSeconds,0));
await db.exec("update reciter_listener_visibility set mode='hidden'");
const empty=await(await serve(new Request('https://fixture.invalid?boards=1&details=reciters&day='+testDay))).json();
assert.equal(empty.boards.all.items.length,0);assert.equal(empty.listeningTotals.all,0,'Privacy removals immediately reset both values');
await db.exec("update reciter_listener_visibility set mode='initial' where user_id='"+uid(1)+"';update fixture_reciter_seconds set seconds=case when reciter='ar.alafasy' then 19 else 0 end where user_id='"+uid(1)+"'");
const photo=await(await serve(new Request('https://fixture.invalid?boards=1&details=reciters&day='+testDay))).json();
assert.equal(photo.boards.day.items[0].totalSeconds,19);
assert.equal(photo.listeningTotals.day,19,'The screenshot case must display 19 both above and inside the single participant card');
// A shared guest can have direct scores, or no direct recording at all.
await db.exec(`insert into salah_together_private.days values
 ('${uid(1)}','${testDay}',31900),('${uid(2)}','${testDay}',60700),('${uid(5)}','${testDay}',600000),('${uid(6)}','${testDay}',600000);
 update reciter_listener_visibility set mode='initial' where user_id in ('${uid(2)}','${uid(6)}');
 delete from fixture_reciter_seconds where user_id='${uid(2)}';`);
const groupBoard=async()=>await(await serve(new Request('https://fixture.invalid?boards=1&details=reciters&shared=1&day='+testDay))).json();
const joint=await groupBoard();
for(const period of ['day','week','month','all']){
 const group=joint.boards[period].items;
 assert.equal(group.length,2);
 assert.equal(group[0].reciter,'@together');assert.equal(group[0].totalSeconds,60);assert.equal(group[0].rank,1);
 assert.equal(group[1].totalSeconds,50);assert.equal(group[1].seconds,19);
 assert.equal(group[1].reciters.some(r=>r.reciter==='@together'),false);
 assert.equal(joint.listeningTotals[period],110);
}
assert.equal(JSON.stringify(joint).includes(uid(2)),false);
assert.equal((await groupBoard()).listeningTotals.day,110);
const groupLive=await(await serve(new Request('https://fixture.invalid?live=1&shared=1&mode=total&period=day&day='+testDay))).json();
assert.equal(groupLive.listeningTotal,110);assert.equal(groupLive.items[1].totalSeconds,50);
const favoriteLive=await(await serve(new Request('https://fixture.invalid?live=1&shared=1&mode=favorite&period=day&day='+testDay))).json();
assert.equal(favoriteLive.listeningTotal,110);assert.equal(favoriteLive.items.length,1);assert.equal(favoriteLive.items[0].seconds,19);
await db.exec(`update salah_together_private.days set ms=47000 where person='${uid(1)}'`);
const increased=await groupBoard();
assert.equal(increased.boards.day.items[0].totalSeconds,66);assert.equal(increased.listeningTotals.day,126);
assert.equal(increased.boards.day.items[0].reciter,'ar.alafasy');
const oldApp=await(await serve(new Request('https://fixture.invalid?boards=1&details=reciters&day='+testDay))).json();
assert.equal(oldApp.listeningTotals.day,19);
console.log('PASS: shared time credited once across four periods, hidden/disabled excluded, live totals include guest-only days and favorite reciter unchanged.');

await db.exec(`insert into salah_competition_private.radio_progress(user_id,device_id,day,seconds)
 select id,id,bucket,60 from auth.users cross join (values('${testDay}'::date),('-infinity'::date)) as periods(bucket)
 where id in ('${uid(1)}','${uid(2)}','${uid(5)}','${uid(6)}');`);
const withRadio=await groupBoard();
for(const p of ['all','day','week','month']){
 const [a,b]=withRadio.boards[p].items;
 assert.equal(a.totalSeconds,126);assert.equal(a.seconds,19);
 assert.deepEqual(a.reciters,increased.boards[p].items[0].reciters);
 assert.equal(b.totalSeconds,120);assert.equal(b.reciter,'@together');
 assert.equal(withRadio.listeningTotals[p],246);
}
assert.equal(JSON.stringify(withRadio).includes('@radio'),false);
// A transient failure may remove detailed reciter fields, never shared seconds.
for(const p of COMPETITION_PERIODS)failOnce.add(p);
const recovered=await groupBoard();
assert.equal(failOnce.size,0);
assert.deepEqual(recovered.listeningTotals,withRadio.listeningTotals,'Retain radio and room time during summary fallback');
assert.equal(recovered.boards.all.items[0].totalSeconds,undefined);
assert.equal(JSON.stringify(recovered).includes('PRIVATE-CAROUSEL-IDENTITY'),false);
const periodOnly=async extra=>(await serve(new Request('https://fixture.invalid?period=all&day='+testDay+extra))).json();
assert.equal((await periodOnly('&shared=1')).listeningTotal,withRadio.listeningTotals.all);
assert.equal((await periodOnly('')).listeningTotal,oldApp.listeningTotals.all);
console.log('PASS detailed-query failure and single-period requests retain opted-in shared time, legacy totals unchanged');
await db.exec("delete from salah_together_private.days where person='"+uid(2)+"'");
const soloRadio=await groupBoard();assert.equal(soloRadio.boards.day.items[1].totalSeconds,60);
assert.equal(soloRadio.boards.day.items[1].reciter,'@together');
console.log('PASS: radio-only accounts, shared and direct totals, all periods and privacy.');
// Simulate a delayed update: two listeners' first 9s arrived before the 9s window but
// were not uploaded until its end. Check monthly and day totals against the full roster.
await db.exec(`delete from fixture_reciter_seconds;
 delete from salah_together_private.days;
 delete from salah_competition_private.radio_progress;
 update salah_competition_private.preferences set enabled=true where user_id in ('${uid(1)}','${uid(2)}','${uid(3)}');
 update reciter_listener_visibility set mode='initial' where user_id in ('${uid(1)}','${uid(2)}','${uid(3)}');
 insert into fixture_reciter_seconds values ('${uid(1)}','ar.alafasy',109,true);
 insert into salah_together_private.days values ('${uid(2)}','${testDay}',100000),('${uid(3)}','${testDay}',100000);`);
const delayedBefore=await groupBoard();
await db.exec(`update fixture_reciter_seconds set seconds=118;update salah_together_private.days set ms=118000;`);
const afterBatch=await groupBoard();
for(const p of ['day','month']){
 assert.equal(delayedBefore.listeningTotals[p],309);
 assert.equal(afterBatch.listeningTotals[p]-delayedBefore.listeningTotals[p],45);
 assert.equal(afterBatch.listeningTotals[p]-300,3*18);
 assert.equal(afterBatch.boards[p].items.length,3);
 assert.deepEqual(afterBatch.boards[p].items.map(r=>r.totalSeconds),[118,118,118]);
}
assert.equal((await groupBoard()).listeningTotals.month,354);
console.log('PASS: delayed group snapshot +45 in 9s, +54 over the complete 18s, equal to 3 individual totals.');
// Two independent Quran players, one additional listener joined to the first phone.
// Use the actual meter and room function. Hold uploads independently of playback.
const {createListeningMeter}=await import('../dist/js/reciter-popularity-core.js');
// Use a zone with the same test date and no rollover during the simulated minute.
const zone=(await db.query("select name from pg_timezone_names where (now() at time zone name)::date=$1::date and extract(hour from now() at time zone name) between 2 and 21 limit 1",[testDay])).rows[0].name;
const callRoom=async(n,op,extra={})=>{
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid(n)]);
 const {rows}=await db.query('select public.salah_listen_together($1::jsonb) as result',[JSON.stringify({op,device:uid(10+n),zone,...extra})]);
 return rows[0].result;
};
const players=[0,0],meters=players.map((_,i)=>createListeningMeter({onProgress:(_,s)=>{players[i]+=s;}}));
function listenAt(s,second='playing'){
 for(const [i,meter] of meters.entries())meter.sample({reciter:'ar.alafasy',surah:{number:7},positionSeconds:s,status:i?second:'playing'},100000+s*1000,true);
}
const sendPlayer=async i=>db.query('update fixture_reciter_seconds set seconds=$1 where user_id=$2',[players[i],uid(i+1)]);
for(const delayed of [false,true]){
 await db.exec("delete from salah_together_private.days;delete from fixture_reciter_seconds;");
 for(const i of [1,2])await db.query("insert into fixture_reciter_seconds values($1,'ar.alafasy',0,true)",[uid(i)]);
 const {room:{id:room}}=await callRoom(1,'start',{source:'quran'});
 assert.equal((await callRoom(3,'join',{room})).room.count,2);
 assert.equal((await callRoom(2,'status')).room,undefined);
 players.fill(0);meters.forEach(m=>m.reset());listenAt(0);
 // Backdate only the local test room to model elapsed time without sleeping.
 const pulse=async elapsed=>{
  await db.query("update salah_together_private.rooms set beat=now()-($1::int+1)*interval '1 second' where id=$2",[elapsed,room]);
  await db.query("update salah_together_private.members set since=now()-interval '2 minutes' where room=$1",[room]);
  for(let i=0;i<2;i++)await callRoom(1,'pulse',{room,ms:players[0]*1000});
 };
 if(delayed){listenAt(14);await sendPlayer(1);listenAt(16);await sendPlayer(0);}
 const before=(await groupBoard()).listeningTotals.month;
 const elapsed=delayed?25:9;
 listenAt(elapsed);await sendPlayer(0);await sendPlayer(1);await pulse(elapsed);
 const sample=await groupBoard();
 assert.equal(sample.listeningTotals.month-before,delayed?45:27);
 assert.deepEqual(sample.boards.month.items.map(p=>p.totalSeconds),[elapsed,elapsed,elapsed]);
 assert.equal((await callRoom(1,'status')).total,0);
 assert.equal((await callRoom(2,'status')).total,0);
 assert.equal((await callRoom(3,'status')).total,elapsed*1000);
 listenAt(60);await sendPlayer(0);await sendPlayer(1);await pulse(60-elapsed);
 const minute=await groupBoard();
 assert.deepEqual(minute.boards.month.items.map(p=>p.totalSeconds),[60,60,60]);
 assert.equal(minute.listeningTotals.month,180);
 await callRoom(1,'leave',{room,ms:60000});
 assert.equal((await groupBoard()).listeningTotals.month,180);
 console.log('PASS: two Quran players + one guest',delayed?'delayed':'regular',sample.listeningTotals.month-before,'seconds in observed 9s; 60+60+60 over 1 min.');
}
await db.close();
assert.equal(reciterHasSurah('ar.siratulloraupov',1),true);assert.equal(reciterHasSurah('ar.siratulloraupov',2),false);assert.equal(adjacentReciterSurah('ar.siratulloraupov',1,1),16);assert.equal(reciterHasSurah('ar.siratulloraupov',114),true);
console.log('PASS: one four-period transport, cache/abort/privacy, delayed-result coalescing, instant warm switches, stale-period rejection, live seconds without duplicate credit or invented ranks, legacy Edge compatibility and verified Raupov availability.');

client.clearCompetitionCache();let retryCalls=0;clientContext.fetch=async()=>{retryCalls++;if(retryCalls===1)return{ok:false,status:502};return{ok:true,status:200,json:async()=>({day:testDay,boards:Object.fromEntries(['all','day','week','month'].map(p=>[p,{items:[person]}]))})};};assert.equal((await client.loadCompetition('all'))[0].seconds,100);assert.equal(retryCalls,2,'One temporary gateway failure recovers before showing unavailable');
console.log('PASS: shared leaderboard request retries a temporary gateway failure once.');

// A locally measured but not-yet-uploaded tail must survive a real page remount.
own={id,enabled:true,mode:'initial'};
pageContext.location.hash='#quran?view=reciters&filter=salah-top&period=week';
cache.set('week',[{...person,seconds:7*3600+32*60}]);local=7*3600+32*60;
let closeReading=page.mountCompetition(host,()=>'<h1>Коран</h1>');
local+=27*60;handlers['salah:personal-listening-progress']();
assert.equal(shown[0].seconds,7*3600+59*60);
closeReading();closeReading=page.mountCompetition(host,()=>'<h1>Коран</h1>');
assert.equal(shown[0].seconds,7*3600+59*60,'Reopening cannot discard a saved 27-minute local tail');
assert.equal(shown[0].rank,1,'Local pending time cannot invent a confirmed rank');
deferred.get('week')([{...person,seconds:7*3600+59*60}]);await flush();
assert.equal(shown[0].seconds,7*3600+59*60,'Server acknowledgment does not add the same tail again');
local=0;handlers['salah:personal-listening-progress']();
assert.equal(shown[0].seconds,7*3600+59*60,'An empty/new device preserves the confirmed account total');
closeReading();
console.log('PASS: pending local reading survives remount, acknowledgment cannot double it and a new device preserves cloud time.');

// A radio minute appears on the listener's card without changing the displayed reciter.
pageContext.location.hash='#quran?view=reciters&filter=salah-top&period=day';
cache.set('day',[{...person,totalSeconds:100,reciters:[{reciter:person.reciter,seconds:100}]}]);
let currentRadio=0;
pageContext.localCompetitionTotals=()=>({[person.reciter]:100,'@radio':currentRadio});
const closeRadio=page.mountCompetition(host,()=>'<h1>Коран</h1>');
assert.equal(shown[0].radioSeconds,undefined);
currentRadio=60;handlers['salah:personal-listening-progress']();
assert.equal(shown[0].radioSeconds,60);
assert.equal(shown[0].seconds,100);assert.equal(shown[0].totalSeconds,160);
assert.equal(shown[0].reciters.length,1);
deferred.get('day')([{...person,totalSeconds:160,reciters:[{reciter:person.reciter,seconds:100}]}]);await flush();
assert.equal(shown[0].totalSeconds,160);
currentRadio=61;handlers['salah:personal-listening-progress']();
assert.equal(shown[0].totalSeconds,161);assert.equal(shown[0].radioSeconds,61);
closeRadio();
console.log('PASS: active radio updates its own line and the user total once before and after cloud acknowledgment.');
