import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import{createOwnerUserDetail}from '../dist/js/owner-user-detail.js';
import{ownerUserCard,bindOwnerAwardHistory}from '../dist/js/owner-user-card.js';
import{Window}from '../tests/staff/node_modules/happy-dom/lib/index.js';
import{PGlite}from '../tests/staff/node_modules/@electric-sql/pglite/dist/index.js';
const source=await fs.readFile(new URL('../supabase/functions/owner-access/index.ts',import.meta.url),'utf8');
const {createOwnerHandler,readOwnerUserDetails,readOwnerUserSummaries}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const owner='dc1eb1cc-6f8f-472f-a937-735fbfbba4b7',first='11111111-1111-4111-8111-111111111111',second='22222222-2222-4222-8222-222222222222';
const user={id:owner,email_confirmed_at:'2026-10-16',factors:[{status:'verified',factor_type:'totp'}]},claims={sub:owner,iss:'https://kbltwszfvphgbxdbczsb.supabase.co/auth/v1',aal:'aal2',session_id:first};
const sample={context:{city:'Тюмень',reading:{page:127,edition:'madani',savedAt:'2026-11-02T00:00:00.000Z'}},id:first,connected:true,hasAvatar:true,periods:{all:90600,day:120,week:600,month:900},reciters:[{id:'ar.alafasy',seconds:90600}],awards:[{kind:'hours25',count:1,earnedAt:'2026-10-16T00:00:00Z'}]};
let reads=0,photos=0;
const config={getUser:async()=>({data:{user}}),getClaims:async()=>({data:{claims}}),isSessionActive:async()=>true,readUser:async id=>{reads++;return id===first?{...sample,email:'PRIVATE',token:'PRIVATE',reciters:[...sample.reciters,{id:'javascript:evil',seconds:10}],awards:[...sample.awards,{kind:'evil',count:4}]}:null;},readAvatar:async id=>{photos++;assert.equal(id,first);return new Uint8Array([255,216,255,0]);}};
const request=(mode='user',id=first)=>new Request('https://fixture.invalid?mode='+mode+'&ids='+id,{headers:{Authorization:'Bearer verified-owner-token',Origin:'https://skodytunez-maker.github.io'}});
for(const mode of ['user','user-avatar']){
 for(const overrides of [{getUser:async()=>({data:{user:{...user,id:second,user_metadata:{owner:true}}}})},{getUser:async()=>({data:{user:{...user,is_anonymous:true}}})},{getClaims:async()=>({data:{claims:{...claims,aal:'aal1'}}})},{isSessionActive:async()=>false}]){
  const before=[reads,photos],response=await createOwnerHandler({...config,...overrides})(request(mode));assert.ok([401,403].includes(response.status));assert.deepEqual([reads,photos],before,'No private read before fresh owner, active session and MFA checks');
 }
}
const handler=createOwnerHandler(config),response=await handler(request());assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store, private');const details=await response.json();assert.equal(details.id,first);assert.deepEqual(details.context,{...sample.context,country:'Россия'});assert.equal(details.periods.all,90600);assert.equal(details.reciters.length,1);assert.equal(details.awards.length,1);assert.ok(!JSON.stringify(details).includes('PRIVATE'));
for(const [input,expected] of [[0,0],[137,137],[604,604],[605,undefined],[-2,undefined],['9',undefined],[null,undefined]]){
 const profile={...sample,context:{...sample.context,reading:{...sample.context.reading,pagesRead:input,history:'PRIVATE'}}};
 const result=await createOwnerHandler({...config,readUser:async()=>profile})(request());
 assert.equal(result.status,200);
 const reading=(await result.json()).context.reading;
 assert.equal(reading.pagesRead,expected,'Preserve only valid totals through the owner API');
 assert.equal(reading.history,undefined);
}
assert.equal((await handler(request('user',first+','+second))).status,400);assert.equal((await handler(request('user',second))).status,404);
const image=await handler(request('user-avatar'));assert.equal(image.status,200);assert.equal(image.headers.get('content-type'),'image/jpeg');assert.equal(image.headers.get('cache-control'),'no-store, private');assert.equal((await image.arrayBuffer()).byteLength,4);
for(const bytes of [new TextEncoder().encode('<svg>bad</svg>'),new Uint8Array(200001)])assert.equal((await createOwnerHandler({...config,readAvatar:async()=>bytes})(request('user-avatar'))).status,404);
console.log('PASS: profile and avatar require fresh MFA owner; revoked, anonymous and forged roles denied; bounded JPEG; no public caching or private fields.');

// Execute the actual read-only query with two accounts and all four periods.
const db=new PGlite();await db.exec(`create schema auth;create schema storage;create schema salah_competition_private;create schema salah_counter_private;create table salah_counter_private.account_context(user_id uuid primary key,city text,reading_page smallint,reading_edition text,reading_saved_at timestamptz);create table salah_counter_private.activity_days(user_id uuid,day date,primary key(user_id,day));
 create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean);
 create table storage.objects(bucket_id text,name text);create table salah_competition_private.preferences(user_id uuid);
 create table salah_competition_private.totals(user_id uuid,updated_at timestamptz);
 create table salah_competition_private.awards(user_id uuid,kind text,earned_at timestamptz);
 create table fixture_scores(user_id uuid,period text,reciter text,seconds bigint);
 create function public.competition_scores(p_period text,p_day date)returns table(user_id uuid,reciter text,seconds bigint)language sql stable as 'select user_id,reciter,seconds from fixture_scores where period=p_period';
 insert into auth.users values('${first}',now(),false),('${second}',now(),false);
 insert into storage.objects values('profile-avatars','${first}/profile.jpg');insert into salah_competition_private.preferences values('${first}');
 insert into fixture_scores values('${first}','all','ar.alafasy',90000),('${first}','all','ar.badralturki',600),('${first}','day','ar.alafasy',120),('${first}','week','ar.alafasy',600),('${first}','month','ar.alafasy',900),('${second}','all','ar.alafasy',1000000);
 insert into salah_competition_private.awards values('${first}','hours25',now()),('${second}','hours100',now());`);
await db.exec(`create table salah_competition_private.award_periods(kind text,ends_on date);alter table salah_competition_private.awards add column id uuid,add column ends_on date,add column seconds bigint,add column starts_on date;`);
const statements=[];
const tag=client=>(parts,...args)=>{const text=parts.reduce((s,part,i)=>s+(i?'$'+i:'')+part,'');statements.push(text);return client.query(text,args).then(r=>r.rows);};
const sql=tag(db);sql.begin=fn=>db.transaction(tx=>fn(tag(tx)));
await db.exec('alter table salah_counter_private.account_context add column country text');
await db.exec(await fs.readFile(new URL('../supabase/migrations/20261213070000_reading_total.sql',import.meta.url),'utf8'));
await db.exec("insert into salah_counter_private.account_context(user_id,city,reading_page,reading_edition,reading_saved_at) values('11111111-1111-4111-8111-111111111111','Казань',187,'tajweed','2026-11-02T01:00:00Z')");
const stored=await readOwnerUserDetails(sql,first);assert.equal(stored.context.city,'Казань');assert.equal(stored.context.reading.page,187);assert.equal((await readOwnerUserDetails(sql,second)).context.reading,null);assert.equal(stored.periods.all,90600);assert.equal(stored.hasAvatar,true);assert.deepEqual(stored.reciters.map(x=>x.id),['ar.alafasy','ar.badralturki']);assert.equal(stored.awards[0].kind,'hours25');assert.ok(statements[0].includes('set transaction read only'));assert.ok(!statements.some(s=>/\b(insert|update|delete|claim_founder|award_streak|award_hours)\b/i.test(s)),'Viewing a profile cannot award, update, or reset anything');
await db.exec("insert into salah_counter_private.activity_days values('11111111-1111-4111-8111-111111111111','2026-10-30')");const withActivity=await readOwnerUserDetails(sql,first,'2026-10-30');assert.deepEqual(withActivity.adhkar,{day:'2026-10-30',active:true});const otherDay=await readOwnerUserDetails(sql,first,'2026-10-29');assert.equal(otherDay.adhkar.active,false);
await db.exec(`insert into salah_competition_private.awards(user_id,kind,earned_at,id,starts_on,ends_on,seconds)values
 ('${first}','week','2026-10-26','33333333-3333-4333-8333-333333333333','2026-10-19','2026-10-26',42791),
 ('${first}','week','2026-10-19','44444444-4444-4444-8444-444444444444','2026-10-12','2026-10-19',20830),
 ('${second}','week','2026-11-02','55555555-5555-4555-8555-555555555555','2026-10-26','2026-11-02',30518);
 insert into salah_competition_private.award_periods values('week','2026-11-02');`);
const prior=await readOwnerUserDetails(sql,first),weekly=prior.awards.find(x=>x.kind==='week');assert.equal(weekly.count,2,'Owner sees every earned victory after the title moves to someone else');assert.equal(weekly.wins.length,2);assert.deepEqual(weekly.wins.map(x=>x.start),['2026-10-19','2026-10-12']);assert.ok(!weekly.wins.some(x=>x.start==='2026-10-26'),'Another account cannot leak into dated wins');
const dated=await createOwnerHandler({...config,readUser:async()=>({...sample,awards:[{...weekly,wins:[...weekly.wins,{start:'2026-02-30',end:'2026-03-02',seconds:10},{start:'2026-10-19',end:'2026-10-26',seconds:-1}]}]})})(request());const datedProfile=await dated.json();assert.equal(datedProfile.awards[0].wins.length,2);assert.equal(datedProfile.awards[0].wins[0].seconds,42791);assert.deepEqual(Object.keys(datedProfile.awards[0].wins[0]).sort(),['end','seconds','start'],'Private profile only returns whitelisted dated results');
const awards=[...datedProfile.awards,...sample.awards,{kind:'founder',count:1,earnedAt:null}];
const win=new Window({url:'https://fixture.invalid'}),card=win.document.createElement('div');
win.document.body.append(card);
card.innerHTML=ownerUserCard({nickname:'Previous winner'},{details:{...sample,awards}});
bindOwnerAwardHistory(card,awards);
const dialog=card.querySelector('.owner-award-dialog'),week=card.querySelector('[data-owner-award="week"]');
assert.equal(card.querySelectorAll('.owner-award-grid > li > button').length,3,'All award types use the same tile');
assert.doesNotMatch(card.textContent,/19 окт/,'History stays out of the grid');
week.click();assert.equal(dialog.open,true);assert.match(dialog.textContent,/Лидер недели/);assert.match(dialog.textContent,/19 окт/);assert.match(dialog.textContent,/25 окт/);assert.match(dialog.textContent,/11 ч 53 мин 11 с/);
assert.doesNotMatch(dialog.textContent,/26 окт\. 2026 г\. — 1 нояб\./);
assert.equal(card.querySelector('[data-award-celebrate]'),null,'Viewing an owner card cannot trigger another user’s presentation');
dialog.querySelector('button').click();assert.equal(dialog.open,false);
await new Promise(resolve=>setImmediate(resolve));
card.querySelector('[data-owner-award="hours25"]').click();assert.match(dialog.textContent,/16 октября 2026/);assert.doesNotMatch(dialog.textContent,/Лидер недели/);dialog.close();
await new Promise(resolve=>setImmediate(resolve));
card.querySelector('[data-owner-award="founder"]').click();assert.match(dialog.textContent,/Дата получения не сохранена/);dialog.close();
await win.happyDOM.abort();
const empty=await readOwnerUserDetails(sql,'33333333-3333-4333-8333-333333333333');assert.equal(empty,null);

const publicFirst='33333333-3333-4333-8333-333333333333',publicSecond='44444444-4444-4444-8444-444444444444';
await db.exec(`alter table auth.users add column raw_user_meta_data jsonb default '{"nickname":"Same name"}', add column created_at timestamptz default now(), add column last_sign_in_at timestamptz;
 alter table salah_competition_private.preferences add column enabled boolean default true;
 insert into salah_competition_private.preferences(user_id) values('${second}');
 create table public.reciter_listener_visibility(user_id uuid, public_id uuid unique, mode text);
 insert into public.reciter_listener_visibility values('${first}','${publicFirst}','profile'),('${second}','${publicSecond}','initial');
 create table public.app_presence(user_id uuid,app text,last_seen timestamptz,active boolean,app_version int,version_checked_at timestamptz,tab_id text);
 create table auth.sessions(id uuid,user_id uuid);
 create table public.app_notification_status(user_id uuid,session_id uuid,tab_id text,checked_at timestamptz,enabled boolean,permission text,native_until timestamptz,push_device_id uuid);
 create schema salah_push_private;
 create table salah_push_private.devices(id uuid,enabled boolean,subscription jsonb,preferences jsonb,updated_at timestamptz);
 create table salah_counter_private.components(user_id uuid,saved_at timestamptz);`);
let rankReads=0;
const rankConfig={...config,readRankUser:async id=>{rankReads++;return (await readOwnerUserSummaries(sql,1,id))[0];}};
for(const overrides of [{getUser:async()=>({data:{user:{...user,id:second}}})},{getClaims:async()=>({data:{claims:{...claims,aal:'aal1'}}})},{isSessionActive:async()=>false}]){
 const denied=await createOwnerHandler({...rankConfig,...overrides})(request('rank-user',publicSecond));
 assert.ok([401,403].includes(denied.status));
}
assert.equal(rankReads,0,'Unauthorized requests cannot resolve public ranking IDs');
const rankHandler=createOwnerHandler(rankConfig);
assert.equal((await rankHandler(request('rank-user',publicFirst+'&page=1'))).status,400);
assert.equal((await rankHandler(request('rank-user',publicFirst+'&ids='+publicSecond))).status,400);
const rankResponse=await rankHandler(request('rank-user',publicFirst));
assert.equal(rankResponse.status,200);assert.equal(rankResponse.headers.get('cache-control'),'no-store, private');
const rankUser=(await rankResponse.json()).user;
assert.equal(rankUser.id,first);assert.equal(rankUser.nickname,'Same name');assert.ok(!Object.hasOwn(rankUser,'email'));
const anonymousRankResponse=await rankHandler(request('rank-user',publicSecond));
assert.equal(anonymousRankResponse.status,200);
assert.equal((await anonymousRankResponse.json()).user.id,second,'An MFA owner can open an anonymous ranking row by its exact public ID');
assert.equal((await rankHandler(request('rank-user',first))).status,404,'Internal IDs cannot be used as ranking IDs');
await db.exec(`update public.reciter_listener_visibility set mode='hidden' where public_id='${publicFirst}'`);
assert.equal((await rankHandler(request('rank-user',publicFirst))).status,404,'A recently hidden participant cannot be opened from a stale board');
await db.exec(`update salah_competition_private.preferences set enabled=false where user_id='${second}'`);
assert.equal((await rankHandler(request('rank-user',publicSecond))).status,404,'An account that stops participating cannot be opened from a stale board');
assert.equal((await readOwnerUserSummaries(sql,1)).length,2,'The ordinary owner list still includes both accounts');
await db.close();
console.log('PASS: the protected ranking lookup uses the exact public ID, resolves anonymous rows only for the active MFA owner, and denies hidden rows.');
console.log('PASS: real SQL keeps accounts separate, adds every reciter, returns stored awards only and uses a read-only transaction.');

const waits=new Map(),states=[],revoked=[];let next=0;
const controller=createOwnerUserDetail({load:id=>new Promise(resolve=>waits.set(id,resolve)),loadAvatar:async()=>new Blob([new Uint8Array([255,216,255])],{type:'image/jpeg'}),onChange:state=>states.push(state),createUrl:()=> 'blob:fixture-'+(++next),revokeUrl:url=>revoked.push(url)});
const firstLoad=controller.select(first),secondLoad=controller.select(second);waits.get(first)(sample);await firstLoad;assert.ok(!states.some(s=>s.details?.id===first),'Late first profile cannot replace selected second profile');waits.get(second)({...sample,id:second});await secondLoad;assert.equal(states.at(-1).details.id,second);assert.equal(states.at(-1).avatarUrl,'blob:fixture-1');controller.reset();assert.deepEqual(revoked,['blob:fixture-1']);
const stale=controller.select(first);const count=states.length;controller.dispose();waits.get(first)(sample);await stale;assert.equal(states.length,count);assert.equal(next,1,'Closing before response prevents a new private object URL');
const html=ownerUserCard({nickname:'<script>private</script>',id:first},{details:sample,avatarUrl:'blob:fixture-1'});assert.ok(!html.includes('<script>'));assert.match(html,/25 ч 10 мин/);assert.match(html,/Мишари/);assert.match(html,/25 часов с Кораном/);assert.match(html,/listening-25-v2.svg/);assert.match(html,/src="blob:fixture-1"/);assert.ok(!ownerUserCard({nickname:'No photo'},{avatarUrl:'https://untrusted.invalid/x'}).includes('https://untrusted'));assert.match(ownerUserCard({nickname:'Legacy'},{details:{connected:false}}),/ещё не сохранены/);
console.log('PASS: profile navigation discards stale results, clears private photos, escapes nicknames, displays actual earned award art and distinguishes missing data.');

assert.match(html,/Город для намаза/);assert.match(html,/Тюмень/);assert.match(html,/Стр. 127 \/ 604/);
assert.match(html,/0 \/ 604/,'Jumping to page 127 never implies 127 completed pages');
const completedCard=ownerUserCard({nickname:'Fixture'},{details:{...sample,context:{...sample.context,reading:{...sample.context.reading,pagesRead:5}}}});
assert.match(completedCard,/5 \/ 604/);assert.match(completedCard,/value="5" max="604"/);assert.match(ownerUserCard({nickname:'Empty'},{details:{connected:false}}),/Пока нет данных/);console.log('PASS: prayer city label, bounded last mushaf page and unknown states.');
