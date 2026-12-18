import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {stripTypeScriptTypes} from 'node:module';
import vm from 'node:vm';
import {PGlite} from '../tests/staff/node_modules/@electric-sql/pglite/dist/index.js';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {t,getLocale} from '../dist/js/i18n.js';
import {esc,uiLeaf} from '../dist/js/ui.js';
import {createPlayerWindowHistory} from '../dist/js/quran-player-navigation.js';
import * as storyCore from '../supabase/functions/video-stories/core.mjs';

const db=new PGlite();
await db.exec("create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);");
await db.exec(await readFile(new URL('../supabase/migrations/20261122213000_video_stories.sql',import.meta.url),'utf8'));
await db.exec(await readFile(new URL('../supabase/migrations/20261125143000_video_story_engagement.sql',import.meta.url),'utf8'));
await db.exec(await readFile(new URL('../supabase/migrations/20261213145000_story_viewers.sql',import.meta.url),'utf8'));
const sql=async(parts,...args)=>(await db.query(parts.reduce((query,part,index)=>query+(index?'$'+index:'')+part,''),args)).rows;
sql.json=JSON.stringify;
const storyTestActors=new Map();
let handler,failedUpload=false,uploads=0,lastLifetime=null;
const origin='https://skodytunez-maker.github.io';
const base='https://test.invalid/functions/v1/video-stories';
const verified='Bearer verified-owner-session',unverified='Bearer signed-without-mfa';
const bucket=new Map();
const storage={
 async upload(name,bytes){uploads++;if(failedUpload){failedUpload=false;return {error:true};}bucket.set(name,bytes);return {error:null};},
 async createSignedUrl(name,lifetime){lastLifetime=lifetime;return bucket.has(name)?{data:{signedUrl:'https://test.invalid/storage/v1/object/sign/salah-video-stories/'+name}}:{error:true};},
 async remove(names){for(const name of names)bucket.delete(name);return {error:null};},
};
const source=await readFile(new URL('../supabase/functions/video-stories/index.ts',import.meta.url),'utf8');
vm.runInNewContext(stripTypeScriptTypes(source.replace(/^import .*\n/gm,'')),{
 ...storyCore,Deno:{env:{get:()=> 'https://test.invalid'},serve:fn=>{handler=fn;}},postgres:()=>sql,
 createClient:()=>({storage:{from:()=>storage},auth:{getUser:async jwt=>({data:{user:storyTestActors.get(jwt)}})}}),Request,Response,URL,Date,TextDecoder,AbortSignal,Uint8Array,crypto,
 fetch:async(url,options)=>{
  assert.equal(new URL(url).pathname,'/functions/v1/owner-access');
  return Response.json({owner:options.headers.Authorization===verified});
 },
});
const video=new Uint8Array(24);video.set([0,0,0,24,102,116,121,112]);
const first='00000000-0000-4000-8000-000000000001',second='00000000-0000-4000-8000-000000000002';
const request=async(query,{method='GET',token,body,type='video/mp4',from=origin,poll}={})=>{
 const response=await handler(new Request(base+query,{method,body,headers:{Origin:from,...(token?{Authorization:token}:{}),...(body?{'Content-Type':type}:{}),...(poll?{'X-Salah-Story-Poll':encodeURIComponent(JSON.stringify(poll))}:{})}}));
 return {status:response.status,data:await response.json().catch(()=>null)};
};
const post=(id,hours,token=verified,bytes=video,highlight=0)=>request(`?id=${id}&hours=${hours}&highlight=${highlight}`,{method:'POST',token,body:bytes});
const patch=(id,change,token=verified)=>request('?id='+id,{method:'PATCH',token,body:JSON.stringify(change),type:'application/json'});

assert.equal((await request('',{from:'https://elsewhere.invalid'})).status,403);
assert.equal((await post(first,24,unverified)).status,403);
assert.equal((await request('?archive=1',{token:unverified})).status,403);
assert.equal((await post(first,12)).status,400);
assert.equal((await post(first,24,verified,new Uint8Array(24))).status,400);
assert.equal(uploads,0);
failedUpload=true;
assert.equal((await post(first,24)).status,503);
assert.equal((await request('?id='+first)).status,404,'A failed upload must never be visible');
assert.equal((await request('')).data.items.length,0);
const publication=await post(first,24);
assert.equal(publication.status,200);
assert.equal(Date.parse(publication.data.item.expiresAt)-Date.parse(publication.data.item.publishedAt),24*3600000);
assert.deepEqual((await post(first,24)).data,publication.data);
assert.equal(uploads,2,'Retrying a committed publication never uploads a second copy');
const different=video.slice();different[12]=1;
assert.equal((await post(first,24,verified,different)).status,409);
assert.equal((await request('?id='+first)).status,200);
assert.equal(lastLifetime,300);
await sql`update salah_video_stories_private.stories set published_at=now()-interval '25 hours',expires_at=now()-interval '1 hour' where id=${first}::uuid`;
assert.equal((await request('')).data.items.length,0);
assert.equal((await request('?id='+first)).status,404);
assert.equal((await request('?archive=1',{token:verified})).data.items.length,1);
assert.equal((await request('?id='+first+'&archive=1',{token:verified})).status,200);
assert.equal((await patch(first,{highlighted:true},unverified)).status,403);
assert.equal((await patch(first,{highlighted:true})).status,200);
assert.equal((await request('')).data.items[0].highlighted,true);
assert.equal((await request('?id='+first)).status,200);
assert.equal((await patch(first,{highlighted:false})).status,200);
assert.equal((await request('?id='+first)).status,404);
const secondPublication=(await post(second,48,verified,video,1)).data.item;
assert.equal(Date.parse(secondPublication.expiresAt)-Date.parse(secondPublication.publishedAt),48*3600000);
assert.equal(secondPublication.highlighted,true);
assert.equal((await patch(second,{remove:true})).status,200);
assert.equal((await request('?id='+second)).status,404);
assert.equal((await post(second,48,verified,video,1)).status,409);
const [settings]=await sql`select public, file_size_limit::int, allowed_mime_types from storage.buckets where id='salah-video-stories'`;
assert.deepEqual(settings,{public:false,file_size_limit:storyCore.VIDEO_STORY_MAX_BYTES,allowed_mime_types:['video/mp4','video/quicktime']});
assert.equal(storyCore.storyUrlLifetime({published_at:new Date(1000),expires_at:new Date(10000)},false,7100),2);

const engagementRequest=(id,{token,change,archive=false}={})=>request('?engagement=1&id='+id+(archive?'&archive=1':''),{
 method:change?'POST':'GET',token,body:change?JSON.stringify(change):undefined,type:'application/json',
});
const viewerA='Bearer valid-story-viewer-a',viewerB='Bearer valid-story-viewer-b';
const [personA,personB]=['00000000-0000-4000-8000-000000000121','00000000-0000-4000-8000-000000000122'];
for(const [token,id] of [[viewerA,personA],[viewerB,personB]]){
 storyTestActors.set(token.slice(7),{id,email_confirmed_at:'2026-11-25T00:00:00Z'});
 await sql`insert into auth.users(id) values(${id}::uuid)`;
}
storyTestActors.set('valid-unconfirmed-viewer',{id:personA});
const poll={question:'Когда смотреть?',choices:['Утром','Вечером','И то и другое']};
const third='00000000-0000-4000-8000-000000000003';
const commentId='00000000-0000-4000-8000-000000000004';
assert.equal((await request('?id='+third+'&hours=24&highlight=0',{method:'POST',token:verified,body:video,poll:{question:'Broken',choices:['Same','Same']}})).status,400);
assert.equal((await request('?id='+third+'&hours=24&highlight=0',{method:'POST',token:verified,body:video,poll})).status,200);
assert.equal((await post(third,24)).status,409,'Publication retry cannot change poll');
assert.deepEqual((await engagementRequest(third)).data.poll,poll);
assert.equal((await engagementRequest(third,{change:{action:'like',value:true}})).status,401);
assert.equal((await engagementRequest(third,{token:'Bearer valid-unconfirmed-viewer',change:{action:'like',value:true}})).status,401);
assert.equal((await engagementRequest(third,{token:viewerA,change:{action:'vote',value:3}})).status,400);
assert.equal((await engagementRequest(third,{token:viewerA,change:{action:'vote',value:1}})).data.vote,1);
assert.equal((await engagementRequest(third,{token:viewerA,change:{action:'vote',value:0}})).data.vote,1,'Committed ballot is retained across retries');
assert.equal((await engagementRequest(third,{token:viewerB,change:{action:'vote',value:0}})).data.vote,0);
assert.deepEqual((await engagementRequest(third)).data.counts,[1,1,0]);
for(let attempt=0;attempt<2;attempt++){
 assert.equal((await engagementRequest(third,{token:viewerA,change:{action:'like',value:true}})).data.likes,1);
 assert.equal((await engagementRequest(third,{token:viewerA,change:{action:'react',value:'🤲'}})).data.reaction,'🤲');
}
await db.exec('begin;'+await readFile(new URL('../supabase/migrations/20261213124500_story_fire_reaction.sql',import.meta.url),'utf8')+'commit;');
await db.exec('begin;'+await readFile(new URL('../supabase/migrations/20261213171500_story_clap_reaction.sql',import.meta.url),'utf8')+'commit;');
assert.equal((await engagementRequest(third,{token:viewerA,change:{action:'react',value:'👏'}})).data.reactionCounts['👏'],1);
assert.equal((await engagementRequest(third,{token:viewerA,change:{action:'react',value:'👏'}})).data.reactionCounts['👏'],1);
assert.equal((await engagementRequest(third,{token:viewerA,change:{action:'react',value:'🔥'}})).data.reactionCounts['🔥'],1);
assert.equal((await engagementRequest(third,{token:viewerA,change:{action:'react',value:'❌'}})).status,400);
assert.equal((await engagementRequest(third,{token:viewerA,change:{action:'react',value:null}})).data.reaction,null);
assert.equal((await engagementRequest(third,{token:viewerA,change:{action:'react',value:'🤲'}})).data.reaction,'🤲');
await db.exec("alter table auth.users add column raw_user_meta_data jsonb");
await sql`update auth.users set raw_user_meta_data='{"nickname":"Test nickname","private":"hidden"}' where id=${personA}::uuid`;
const viewsQuery='?archive=1&viewerPage=0&id='+third;
const viewers=async()=> (await request(viewsQuery,{token:verified})).data;
const recordView=(token,id=third)=>engagementRequest(id,{token,change:{action:'view'}});
for(const token of [null,unverified,viewerA])assert.equal((await request(viewsQuery,{token})).status,403);
assert.equal((await request('?viewerPage=0&id='+third,{token:viewerA})).status,403);
assert.equal((await request(viewsQuery.replace('Page=0','Page=-1'),{token:verified})).status,400);
assert.deepEqual(await viewers(),{total:0,viewers:[],more:false},'A reaction alone is not consent');
storyTestActors.set('valid-anonymous-viewer',{id:personA,is_anonymous:true,email_confirmed_at:'2026-11-25'});
for(const token of [null,'Bearer valid-unconfirmed-viewer','Bearer valid-anonymous-viewer'])assert.equal((await recordView(token)).status,401);
assert.equal((await recordView(viewerA,second)).status,404);
assert.equal((await engagementRequest(third,{token:viewerA,change:{action:'view',user_id:personB}})).status,400);
for(let n=0;n<3;n++)assert.deepEqual((await recordView(viewerA)).data,{ok:true});
assert.deepEqual(await viewers(),{total:1,viewers:[{nickname:'Test nickname',liked:true,reaction:'🤲'}],more:false});
await engagementRequest(third,{token:viewerA,change:{action:'react',value:'👏'}});
assert.equal((await viewers()).viewers[0].reaction,'👏');
assert.equal((await request('?archive=1&reactorPage=0&id='+third,{token:verified})).data.reactors[0].reaction,'👏');
await engagementRequest(third,{token:viewerA,change:{action:'react',value:'🤲'}});
assert.equal((await recordView(viewerB)).status,200);
assert.equal((await viewers()).total,2);
assert.equal((await request('?archive=1',{token:verified})).data.items.find(s=>s.id===third).viewers,2);
assert.equal((await request('')).data.items.find(s=>s.id===third).viewers,undefined);
assert.equal((await request(viewsQuery.replace(third,second),{token:verified})).data.total,0);
assert.ok(!JSON.stringify((await engagementRequest(third)).data).includes('Test nickname'));
const peopleQuery='?archive=1&reactorPage=0&id='+third;
for(const token of [null,unverified,viewerA]){
 assert.equal((await request(peopleQuery,{token})).status,403);
}
assert.equal((await request('?reactorPage=0&id='+third,{token:verified})).status,403);
assert.equal((await request(peopleQuery.replace('Page=0','Page=-1'),{token:verified})).status,400);
assert.deepEqual((await request(peopleQuery,{token:verified})).data,{reactors:[{nickname:'Test nickname',liked:true,reaction:'🤲'}],more:false});
assert.equal(JSON.stringify((await engagementRequest(third)).data).includes('Test nickname'),false);
assert.deepEqual((await request(peopleQuery.replace(third,second),{token:verified})).data.reactors,[]);
assert.equal((await engagementRequest(third,{token:viewerA,change:{action:'react',value:null}})).data.reaction,null);
assert.equal((await request(peopleQuery,{token:verified})).data.reactors[0].reaction,null);
console.log('PASS: owner-only reaction names, no voter-only accounts or private metadata, no public or removed-story disclosure.');
assert.equal((await engagementRequest(third,{token:viewerB})).data.liked,false);
const comment={action:'comment',text:'Ас-саляму алейкум!',id:commentId,userId:personB};
for(let attempt=0;attempt<2;attempt++){
 const response=await engagementRequest(third,{token:viewerA,change:comment});
 assert.equal(response.status,200);
 assert.equal(response.data.comments.length,1,'One comment across retries');
 assert.equal(response.data.comments[0].body,comment.text);
 assert.equal(response.data.comments[0].user_id,undefined);
}
assert.equal((await engagementRequest(third,{token:viewerB})).data.comments.length,0);
assert.equal((await engagementRequest(third)).data.comments.length,0);
assert.equal((await engagementRequest(third,{archive:true,token:viewerB})).status,403);
assert.equal((await engagementRequest(third,{archive:true,token:verified})).data.comments.length,1);
await sql`update salah_video_stories_private.stories
 set published_at=now()-interval '25 hours',expires_at=now()-interval '1 hour' where id=${third}::uuid`;
assert.equal((await engagementRequest(third,{token:viewerA})).status,404);
assert.equal((await engagementRequest(third,{token:viewerA,change:comment})).status,404);
assert.equal((await engagementRequest(third,{archive:true,token:verified})).status,200);
assert.equal((await recordView(viewerB)).status,404);
assert.equal((await viewers()).total,2);
await db.exec('set role authenticated');
await assert.rejects(db.query('select * from salah_video_stories_private.story_views'),/permission denied/);
await assert.rejects(db.query("select salah_video_stories_private.interact(null,null,false,'read','{}')"),/permission denied/);
await db.exec('reset role');
console.log('PASS: verified account binding, private comments, stored like/reaction, one vote per account, results, expiration, and restricted database access.');

await db.exec("insert into auth.users(id) select gen_random_uuid() from generate_series(1,51)");
await sql`insert into salah_video_stories_private.story_views(story_id,user_id) select ${third}::uuid,id from auth.users on conflict do nothing`;
assert.equal((await viewers()).viewers.length,50);assert.equal((await viewers()).more,true);
const last=(await request(viewsQuery.replace('Page=0','Page=1'),{token:verified})).data;
assert.equal(last.viewers.length,3);assert.equal(last.more,false);assert.equal(last.total,53);
assert.equal((await patch(third,{remove:true})).status,200);
assert.equal((await viewers()).total,0);
assert.equal((await sql`select * from salah_video_stories_private.story_views`).length,0);
console.log('PASS: story-scoped unique viewer receipts, no inferred views, owner MFA, expiration and removal.');
await db.close();
console.log('PASS: owner MFA gate, bounded storage, upload retry, expiration at 24/48 hours, private archive, highlights and unpublishing.');

const window=new Window({url:'https://test.invalid/#more'}),document=window.document;
let playbackClaims=0;
const viewSource=await readFile(new URL('../dist/js/video-stories.js',import.meta.url),'utf8');
let tickCapture,clockOffset=0;
const clock=class extends Date{static now(){return Date.now()+clockOffset;}};
const completePart=()=>{clockOffset=55100;try{tickCapture();}finally{clockOffset=0;}};
let stallClock;
const view=vm.runInNewContext(viewSource.replace(/^import .*\n/gm,'').replace(/^export /gm,'')+'\n({videoStoriesMarkup,mountVideoStories,mountHomeVideoStories,weeklyReciter})',{
 RECITERS:[{id:'blocked',name:'Hidden',portrait:'private'},{id:'valid',name:'Test Reader',portrait:'reader.webp'}],reciterIsAvailable:id=>id==='valid',reciterImageUrl:p=>'./'+p,
 personalDataAllowed:()=>true,window,document,MutationObserver:window.MutationObserver,AbortController,AbortSignal,crypto,URL,URLSearchParams,Date:clock,Intl,clearInterval,setTimeout:(fn,ms,...args)=>ms===12000&&stallClock?stallClock(fn):setTimeout(fn,ms,...args),clearTimeout,
 setInterval:(fn,delay)=>{if(delay===150){tickCapture=fn;return;}return setInterval(fn,delay);},
 fetch:async(url,opts)=>String(url).endsWith('.mp4')?new Response(video,{headers:{'content-type':'video/mp4'}}):Response.json({items:shared}),esc,uiLeaf,t,getLocale,translateUi:()=>{},subscribeLanguage:()=>()=>{},OWNER_PROJECT_URL:'https://test.invalid',OWNER_PUBLIC_KEY:'local fixture',
 registerPlayback:()=>()=>{},claimPlayback:()=>{playbackClaims++;},setForegroundAudio:()=>{},createPlayerWindowHistory,
});
document.body.innerHTML=view.videoStoriesMarkup();
const storyStyle=document.createElement('style');
storyStyle.textContent=await readFile(new URL('../dist/css/video-stories.css',import.meta.url),'utf8');
document.head.append(storyStyle);
const storyCss=selector=>window.getComputedStyle(document.querySelector(selector));
assert.equal(storyCss('.video-story-inputs').display,'grid');
assert.equal(storyCss('.video-story-actions').display,'flex');
assert.equal(storyCss('.video-story-stage video').objectFit,'contain');
// The app-wide header is a fixed-height flex row. The viewer needs a separate row for progress.
const generalHeader=document.createElement('style');
generalHeader.textContent='header{display:flex;height:84px;border-bottom:1px solid}';
document.head.insertBefore(generalHeader,storyStyle);
assert.equal(storyCss('.video-story-player-head').display,'block');
assert.equal(storyCss('.video-story-player-head').height,'auto');
generalHeader.remove();
assert.equal(document.querySelector('.video-story-stage [data-story-step="1"]').type,'button');
assert.equal(storyCss('.video-story-form input[name=highlight]').width,'22px');
assert.equal(storyCss('.video-story-form input[name=highlight]').height,'22px');
assert.equal(storyCss('.video-story-form .button-row').display,'grid');
storyStyle.remove();
const root=document.body.firstElementChild,camera=root.querySelector('[capture]'),form=root.querySelector('form');
assert.equal(camera.getAttribute('capture'),'user');
assert.deepEqual([...form.querySelectorAll('option')].map(option=>option.value),['24','48']);
for(const media of root.querySelectorAll('video')){media.pause=()=>{};media.load=()=>{};media.play=async()=>{};}

let onActorChange,failNextComment=false,commentIds=[];
function newStorySocial(){
 return {likes:0,liked:false,reaction:null,reactionCounts:{},poll,counts:[0,0,0],vote:null,comments:[]};
}
let viewSocial=newStorySocial();

const keyboard=new window.EventTarget();
Object.assign(keyboard,{height:812,offsetTop:0});
Object.defineProperty(window,'visualViewport',{value:keyboard,configurable:true});
let failQuick=false,holdQuick=null;
let shared=[],attempts=[],requestedIds=[],ownerActive=true,ownerChanged,delayedList,failPeoplePage=true;
const weeklySource=async signal=>view.weeklyReciter(signal,async(url,options)=>{
 assert.equal(options.credentials,'omit');assert.match(url,/period=week$/);
 return Response.json({windowDays:7,items:['unknown','blocked','valid']});
});
assert.equal(await view.weeklyReciter(new AbortController().signal,async()=>Response.json({windowDays:30,items:['valid']})),null);
const unmount=view.mountVideoStories(root,{loadWeek:weeklySource,watchActor:fn=>{onActorChange=actor=>{viewSocial=newStorySocial();fn(actor);};onActorChange('test-account');return ()=>{};},ownerAccess:()=>ownerActive,confirmAccess:async()=>true,observeAccess:fn=>{ownerChanged=fn;return()=>{};},resolveMedia:value=>value,request:async(params,options)=>{

 if(params.viewerPage!==undefined){
  assert.ok(options.owner);assert.equal(params.archive,'1');requestedIds.push(params.id);
  if(failPeoplePage){failPeoplePage=false;throw new TypeError('offline');}
  if(params.id===second)return new Promise(resolve=>{delayedList=resolve;});
  return {viewers:[{nickname:'<img src=x>',liked:true,reaction:'🔥'}],more:false,total:1};
 }
 if(params.reactorPage!==undefined){
  assert.equal(options.owner,true);assert.equal(params.archive,'1');
  return {reactors:[{nickname:'<img src=x>',liked:true,reaction:'🤲'}],more:false};
 }
 if(params.engagement){
  if(options.method==='POST'){
   const change=JSON.parse(options.body);
   if(change.action==='like')Object.assign(viewSocial,{likes:1,liked:change.value});
   if(change.action==='react'){
    if(failQuick){failQuick=false;throw new Error('offline');}
    if(holdQuick)await new Promise(resolve=>{holdQuick=resolve;});
    viewSocial.reaction=change.value;
   }
   if(change.action==='vote')Object.assign(viewSocial,{vote:change.value,counts:[0,1,0]});
   if(change.action==='comment'){
    commentIds.push(change.id);
    if(failNextComment){failNextComment=false;throw Error('offline');}
    viewSocial.comments=[{body:change.text}];
   }
  }
  return structuredClone(viewSocial);
 }
 if(options.method!=='POST')return params.id?{url:'https://test.invalid/'+params.id+'.mp4'}:{items:shared};
 attempts.push(params.id);
 if(attempts.length===1)throw Error('offline');
 assert.equal(JSON.stringify(options.poll),JSON.stringify(poll));
 assert.equal(params.hours,'48');assert.equal(params.highlight,'1');
 const item={id:params.id,publishedAt:new Date().toISOString(),expiresAt:new Date(Date.now()+48*3600000).toISOString(),highlighted:true};
 shared=[item,{...item,id:second}];return {item};
}});
await new Promise(r=>setImmediate(r));
assert.equal(root.querySelector('.story-week strong')?.textContent,'Test Reader');
assert.equal(root.querySelector('.story-week a').getAttribute('href'),'#quran?view=reciters&reciter=valid');
const preview=form.querySelector('video'),submit=form.querySelector('[type="submit"]');
Object.defineProperty(camera,'files',{value:[new File([video],'sample.mp4',{type:'video/mp4'})]});
Object.defineProperty(preview,'duration',{value:30});
camera.onchange();preview.onloadedmetadata();
assert.equal(form.hidden,false);assert.equal(submit.disabled,false);assert.equal(attempts.length,0,'Selecting or recording does not publish');
form.elements.hours.value='48';form.elements.highlight.checked=true;
form.elements.pollQuestion.value=poll.question;form.elements.pollChoice1.value=poll.choices[0];
await form.onsubmit({preventDefault(){}});assert.equal(attempts.length,0);
form.elements.pollChoice2.value=poll.choices[1];form.elements.pollChoice3.value=poll.choices[2];
await form.onsubmit({preventDefault(){}});
assert.equal(submit.disabled,false);assert.match(root.querySelector('[data-story-editor-status]').textContent,/Попробуйте ещё раз/);
await form.onsubmit({preventDefault(){}});
assert.equal(attempts[0],attempts[1]);assert.equal(form.hidden,true);assert.match(root.querySelector('[data-story-editor-status]').textContent,/Видео опубликовано/);
await Promise.resolve();
const viewer=root.querySelector('[data-story-player]'),list=root.querySelector('[data-story-list]'),player=viewer.querySelector('video');
const route=window.location.href;
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const homeSlot=document.body.appendChild(document.createElement('span')),unmountHome=view.mountHomeVideoStories(homeSlot);
await settle();
assert.equal(homeSlot.hidden,false);assert.equal(homeSlot.firstElementChild.classList.contains('is-unseen'),true);
const original=root.querySelector('[data-story-collection="active"] [data-story-play]');
original.click();await settle();
assert.equal(viewer.hidden,false);assert.equal(list.hidden,true);assert.equal(window.location.href,route);
assert.ok(window.history.state.salahStoryViewer);
assert.equal(player.getAttribute('src'),'https://test.invalid/'+attempts[0]+'.mp4');

const stage=viewer.querySelector('.video-story-stage'),surface=stage.querySelector('[data-story-toggle]');
const nextTap=stage.querySelector('[data-story-step="1"]'),prevTap=stage.querySelector('[data-story-step="-1"]');
const press=(target,type,x=142)=>target.dispatchEvent(new window.PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:29,clientX:x,clientY:120,button:0,isPrimary:true}));
const tap=target=>target.dispatchEvent(new window.MouseEvent('click',{bubbles:true,cancelable:true,detail:1}));
let starts=0,stops=0;
Object.defineProperty(document,'hidden',{value:false,configurable:true});
Object.defineProperty(player,'paused',{value:false,writable:true,configurable:true});
player.pause=()=>{stops++;player.paused=true;player.dispatchEvent(new window.Event('pause'));};
player.play=async()=>{starts++;player.paused=false;player.dispatchEvent(new window.Event('play'));};

assert.equal(player.hasAttribute('controls'),false,'One transport only in the inline story viewer');
assert.equal(viewer.querySelectorAll('[data-story-toggle]').length,1);
assert.ok(preview.hasAttribute('controls'),'Keep native controls for unpublished previews');

let stalled;
try{
 stallClock=fn=>(stalled=fn,1234567);
 Object.defineProperties(player,{currentTime:{value:6,writable:true,configurable:true},duration:{value:30,configurable:true}});
 player.dispatchEvent(new window.Event('timeupdate'));assert.equal(typeof stalled,'function');
 const firstTimeout=stalled;player.dispatchEvent(new window.Event('timeupdate'));assert.equal(stalled,firstTimeout,'Identical timestamps cannot hide a frozen video');
 stalled();assert.ok(player.paused);assert.ok(surface.classList.contains('is-paused'));assert.match(viewer.querySelector('[data-story-play-status]').textContent,/Повторить/);
 surface.click();await settle();player.currentTime=0;player.dispatchEvent(new window.Event('loadedmetadata'));
 assert.equal(player.currentTime,6,'Retry keeps the position');assert.equal(player.paused,false);
 firstTimeout();assert.equal(player.paused,false,'Expired watchdog cannot stop a later attempt');
 assert.equal(viewer.querySelector('[data-story-play-status]').textContent,'');
 const scrub=viewer.querySelector('[data-story-seek]');assert.equal(scrub.disabled,false);
 scrub.value='8';scrub.oninput();assert.equal(player.currentTime,8);
 surface.click();stalled();assert.equal(viewer.querySelector('[data-story-play-status]').textContent,'','An explicit pause is not a stall');
 surface.click();await settle();
}finally{stallClock=null;starts=0;stops=0;}
console.log('PASS: single inline transport, six-second stall, renewed URL, resume, stale timeout, scrub and user pause.');
const waitHold=()=>new Promise(resolve=>setTimeout(resolve,300));
assert.ok(surface,'A story needs a central play/pause target');
press(nextTap,'pointerdown');await waitHold();assert.equal(player.paused,true);
press(nextTap,'pointerup');tap(nextTap);await settle();
assert.equal(starts,1);assert.equal(stops,1);
assert.equal(player.getAttribute('src'),'https://test.invalid/'+attempts[0]+'.mp4','Release after holding cannot skip a story');
surface.click();assert.equal(player.paused,true);
press(surface,'pointerdown');await waitHold();press(surface,'pointerup');tap(surface);
assert.equal(starts,1,'A hold on an already paused story cannot resume it');
surface.click();assert.equal(starts,2);
press(nextTap,'pointerdown');press(nextTap,'pointermove',76);press(nextTap,'pointerup',76);tap(nextTap);
assert.equal(player.getAttribute('src'),'https://test.invalid/'+attempts[0]+'.mp4','A drag cannot skip a story');
press(surface,'pointerdown');await waitHold();
Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new window.Event('visibilitychange'));
press(surface,'pointerup');tap(surface);
Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new window.Event('visibilitychange'));
await settle();assert.equal(starts,2,'Backgrounding must not restart a held video');
console.log('PASS: story tap, hold to pause, release on the same clip, manual pause, drag suppression and background cancellation.');
surface.click();assert.equal(player.paused,false);
const socialPanel=viewer.querySelector('[data-story-engagement]');
const responsePanel=viewer.querySelector('[data-story-responses]');
assert.equal(socialPanel.hidden,false);
const action=name=>socialPanel.querySelector('[data-story-action="'+name+'"]');
action('like').click();await settle();
assert.equal(action('like').getAttribute('aria-pressed'),'true');
action('react').click();
responsePanel.querySelector('[data-story-reaction="🤲"]').click();await settle();
assert.equal(action('react').textContent,'🤲');
const originalAnimation=window.HTMLElement.prototype.animate;
const flights=[];
window.HTMLElement.prototype.animate=function(frames,timing){flights.push({frames,timing});};
const oldBounds=viewer.getBoundingClientRect;
viewer.getBoundingClientRect=()=>({left:0,top:0,width:375,height:812});
const react=async value=>{if(responsePanel.hidden)action('react').click();responsePanel.querySelector('[data-story-reaction="'+value+'"]').click();await settle();};
const originalMotion=window.matchMedia;
window.matchMedia=()=>({matches:false});
const burst=()=>viewer.querySelector('.story-reaction-burst');
const expectBurst=value=>{
 const layer=burst();
 assert.equal(viewer.querySelectorAll('.story-reaction-burst').length,1);
 assert.equal(layer.getAttribute('aria-hidden'),'true');
 assert.equal([...layer.children].filter(n=>n.textContent===value).length,18);
 assert.equal(flights.length,36);
 const end=Math.max(...flights.map(({timing:t})=>t.duration+t.delay));
 assert.ok(end>=1950&&end<=2150);
 assert.ok(flights.every(f=>f.frames.at(-1).opacity===0));
 flights.length=0;
};
for(const value of ['🔥','🤲','❤️','👍','✨','👏']){
 await react(value);assert.equal(action('react').textContent,value);assert.ok(responsePanel.hidden);
 expectBurst(value);
 await react(value);assert.equal(burst(),null);assert.equal(flights.length,0);
}
action('react').click(); // Close the picker after removing the last reaction.
action('like').click();await settle();assert.equal(flights.length,0);
action('like').click();await settle();expectBurst('❤️');
const likeBurst=burst();await react('👍');expectBurst('👍');assert.equal(likeBurst.isConnected,false);
window.matchMedia=()=>({matches:true});await react('🔥');assert.equal(flights.length,0);assert.equal(burst(),null);assert.ok(action('react').classList.contains('story-confirmed'));
window.matchMedia=originalMotion;window.HTMLElement.prototype.animate=originalAnimation;viewer.getBoundingClientRect=oldBounds;
await react('🤲');action('react').click();
console.log('PASS: all six confirmed story reactions, like, duration, removal, replacement and reduced motion.');
responsePanel.querySelector('[data-people-page]').click();await settle();
assert.ok(responsePanel.querySelector('[data-reactors]').textContent.includes('<img src=x>'));
assert.equal(responsePanel.querySelector('[data-reactors] img'),null);
assert.ok(responsePanel.querySelector('[data-reactors]').textContent.includes('🤲'));
assert.equal(action('viewers').hidden,true);
action('react').click();assert.equal(action('viewers').hidden,false);
action('viewers').click();await settle();
assert.equal(player.paused,true);
const retryPeople=responsePanel.querySelector('[data-reactors] [data-people-page="0"]');
assert.ok(retryPeople,'The owner must be able to retry loading viewers without closing the list');
retryPeople.click();await settle();
assert.equal(player.paused,true);
assert.equal(responsePanel.querySelector('[data-viewer-count]').textContent,'1');
assert.ok(responsePanel.querySelector('[data-reactors]').textContent.includes('🔥'));
assert.equal(responsePanel.querySelector('[data-reactors] img'),null);
assert.equal(requestedIds.at(-1),attempts[0]);
action('react').click();
const testFile=window.File;window.File=File;
let shareArgs;
window.navigator.canShare=payload=>payload.files?.[0]?.type==='video/mp4';
let finishShare,shareCount=0;
window.navigator.share=payload=>new Promise((resolve,reject)=>{
 shareCount++;shareArgs=payload;finishShare={resolve,reject};
});
action('share').click();await settle();await settle();
assert.equal(player.paused,true);
assert.equal(shareArgs,undefined);
assert.match(responsePanel.querySelector('[data-save-clip]').href,/^blob:/);
const sendFile=()=>responsePanel.querySelector('[data-share-send]').click();
sendFile();sendFile();
assert.equal(shareCount,1,'Ignore duplicate taps while sharing');
assert.equal(responsePanel.hidden,true,'Hide the SALAH sheet while the system share sheet is open');
assert.equal(action('share').getAttribute('aria-expanded'),'false');
assert.equal(player.paused,true);
finishShare.reject(new DOMException('Cancelled','AbortError'));await settle();
assert.equal(responsePanel.hidden,false);
assert.deepEqual(Object.keys(shareArgs),['files']);
assert.deepEqual(new Uint8Array(await shareArgs.files[0].arrayBuffer()),video);
assert.ok(responsePanel.querySelector('[data-share-send]'),'Cancellation is not a failure');
sendFile();finishShare.resolve();await settle();
assert.equal(responsePanel.hidden,true,'A completed share closes the SALAH sheet');
assert.equal(action('share').getAttribute('aria-expanded'),'false');
action('share').click();await settle();await settle();
sendFile();finishShare.reject(new Error('Unavailable'));await settle();
assert.equal(responsePanel.hidden,false);
assert.ok(responsePanel.querySelector('[data-save-clip]'));
assert.equal(responsePanel.querySelector('[data-share-send]'),null);
action('share').click();action('share').click();await settle();await settle();
sendFile();action('react').click();finishShare.resolve();await settle();
assert.equal(action('react').getAttribute('aria-expanded'),'true','An old share must not close a newer panel');
window.navigator.canShare=()=>false;
action('share').click();await settle();await settle();
assert.ok(responsePanel.querySelector('[data-save-clip]'));
assert.equal(responsePanel.querySelector('[data-share-send]'),null);
window.File=testFile;
console.log('PASS: safe reaction names, share a real file on tap only, cancel, download fallback.');
action('poll').click();
assert.equal(responsePanel.querySelector('.video-story-poll-options progress'),null,'No empty totals before the first vote');
responsePanel.querySelector('[data-story-vote="1"]').click();await settle();
assert.equal(responsePanel.querySelector('[data-story-vote="1"]').getAttribute('aria-pressed'),'true');
assert.equal(responsePanel.querySelector('[data-story-vote="0"]').disabled,true);
assert.deepEqual([...responsePanel.querySelectorAll('.video-story-poll-options progress')].map(bar=>bar.value),[0,1,0]);
assert.match(responsePanel.querySelector('[data-story-vote="1"] small').textContent,/100/);
action('comment').click();
let textarea=responsePanel.querySelector('textarea');
assert.equal(document.activeElement,textarea,'Reply opens directly on the private input');
assert.ok(action('like').querySelector('svg'));assert.ok(action('poll').querySelector('svg'));
textarea.value='<em>Мой комментарий</em>';
textarea.dispatchEvent(new window.Event('input',{bubbles:true}));
textarea.dispatchEvent(new window.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
const quick=emoji=>responsePanel.querySelector('.story-quick [data-story-reaction="'+emoji+'"]');
assert.equal(responsePanel.querySelectorAll('.story-quick [data-story-reaction]').length,6);
assert.equal(socialPanel.querySelector('.video-story-actions').hidden,true,'The toolbar is replaced by the composer');
assert.equal(socialPanel.querySelectorAll('textarea').length,1);
assert.equal(responsePanel.querySelectorAll('form').length,1);
const expand=responsePanel.querySelector('[data-story-expand]');
const grid=responsePanel.querySelector('[data-story-emoji-grid]');
assert.equal(grid.hidden,true);
const originalDraft=textarea.value;
textarea.setSelectionRange(4,4);
expand.click();assert.equal(grid.hidden,false);assert.equal(expand.getAttribute('aria-expanded'),'true');
assert.equal(grid.querySelectorAll('button').length,18);
assert.equal(responsePanel.querySelectorAll('.story-quick .story-mini-emoji').length,6);
assert.equal(grid.querySelectorAll('button .story-mini-emoji').length,18);
assert.match(storyStyle.textContent,/@media\(prefers-reduced-motion:no-preference\)\{[^@]*body:not\(\.reduce-motion,\.no-transitions\)[^{]*\.story-mini-emoji\{[^}]*animation:/);
grid.querySelector('[data-story-insert="😊"] .story-mini-emoji').click();
assert.equal(textarea.value,originalDraft.slice(0,4)+'😊'+originalDraft.slice(4));
assert.equal(textarea.selectionStart,6);assert.equal(commentIds.length,0);
assert.equal(document.activeElement,textarea);
textarea.value='a'.repeat(499);textarea.setSelectionRange(499,499);
grid.querySelector('[data-story-insert="😊"]').click();
assert.equal(textarea.value.length,499);
textarea.value=originalDraft;textarea.dispatchEvent(new window.Event('input',{bubbles:true}));
expand.click();assert.equal(grid.hidden,true);
assert.equal(socialPanel.querySelectorAll('textarea').length,1);
assert.ok(quick('👏'));
viewer.getBoundingClientRect=()=>({left:0,top:0,width:375,height:812,bottom:812});
keyboard.height=430;keyboard.offsetTop=20;keyboard.dispatchEvent(new window.Event('resize'));
assert.equal(socialPanel.style.getPropertyValue('--story-covered'),'362px');
keyboard.offsetTop=60;keyboard.dispatchEvent(new window.Event('scroll'));
assert.equal(socialPanel.style.getPropertyValue('--story-covered'),'322px');
textarea.setSelectionRange(4,4);
const quickDraft=textarea.value;
const quickPress=new window.PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerType:'touch'});
quick('👏').dispatchEvent(quickPress);assert.ok(quickPress.defaultPrevented);
window.HTMLElement.prototype.animate=function(frames,timing){flights.push({frames,timing});};
window.matchMedia=()=>({matches:false});
failQuick=true;quick('👏').click();await settle();
assert.equal(quick('👏').getAttribute('aria-pressed'),'false');assert.equal(burst(),null);
assert.equal(responsePanel.querySelector('[type=submit]').disabled,false);
holdQuick=true;quick('👏').click();
assert.equal(burst(),null);assert.equal(responsePanel.querySelector('[type=submit]').disabled,true);
assert.equal(quick('👏').getAttribute('aria-pressed'),'false');
holdQuick();holdQuick=null;await settle();
expectBurst('👏');
assert.equal(quick('👏').getAttribute('aria-pressed'),'true');
assert.equal(action('react').textContent,'👏');
assert.equal(responsePanel.querySelector('textarea'),textarea);
assert.equal(document.activeElement,textarea);
assert.equal(textarea.selectionStart,4);assert.equal(textarea.value,quickDraft);
assert.equal(commentIds.length,0);assert.equal(player.paused,true);
quick('👏').click();await settle();assert.equal(burst(),null);assert.equal(quick('👏').getAttribute('aria-pressed'),'false');
assert.equal(document.activeElement,textarea);assert.equal(textarea.value,quickDraft);
window.matchMedia=originalMotion;window.HTMLElement.prototype.animate=originalAnimation;
keyboard.height=812;keyboard.offsetTop=0;keyboard.dispatchEvent(new window.Event('resize'));
viewer.getBoundingClientRect=oldBounds;
console.log('PASS: six quick reactions, viewport offsets, caret and draft, paused video, no text submission, confirmed animation, removal and offline retry.');
assert.equal(player.getAttribute('src'),'https://test.invalid/'+attempts[0]+'.mp4','Editing a comment must not navigate between stories');
viewer.querySelector('[data-story-step="1"]').click();
assert.equal(responsePanel.hidden,true);
assert.ok(!socialPanel.classList.contains('story-reply-open'));
assert.equal(socialPanel.querySelector('.video-story-actions').hidden,false);
action('comment').click();await settle();
const grip=responsePanel.querySelector('[data-story-grip]');
const pull=(name,y)=>grip.dispatchEvent(new window.PointerEvent(name,{bubbles:true,pointerType:'touch',pointerId:17,clientX:145,clientY:y,isPrimary:true,button:0}));
pull('pointerdown',10);pull('pointercancel',70);pull('pointerup',100);
assert.equal(responsePanel.hidden,false);
pull('pointerdown',10);pull('pointerup',65);
assert.equal(responsePanel.hidden,true);assert.equal(socialPanel.querySelector('.video-story-actions').hidden,false);
console.log('PASS: one reply field above the keyboard, one inline emoji tray, insertion at caret, length limit, cancelled and completed swipe.');
assert.equal(socialPanel.style.getPropertyValue('--story-covered'),'');
action('comment').click();await settle();
assert.equal(player.getAttribute('src'),'https://test.invalid/'+attempts[0]+'.mp4','Dismissing a reply must not skip the story');
assert.equal(responsePanel.querySelector('textarea').value,textarea.value);
const sendComment=()=>responsePanel.querySelector('form').dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true}));
failNextComment=true;
sendComment();await settle();assert.equal(responsePanel.querySelector('textarea').value,textarea.value);
responsePanel.querySelector('[data-story-response-close]').click();
press(nextTap,'pointerdown');press(nextTap,'pointerup');tap(nextTap);await settle();
assert.equal(player.getAttribute('src'),'https://test.invalid/'+second+'.mp4');
action('comment').click();assert.equal(responsePanel.querySelector('textarea').value,'','No draft crossover between stories');
surface.click();prevTap.click();await settle();action('comment').click();
assert.equal(responsePanel.querySelector('textarea').value,textarea.value,'Keep failed reply when revisiting a story');
sendComment();await settle();assert.equal(commentIds.length,2);assert.equal(commentIds[0],commentIds[1]);
assert.equal(responsePanel.querySelector('li').textContent,'<em>Мой комментарий</em>');
assert.equal(responsePanel.querySelector('li em'),null);
assert.equal(socialPanel.querySelector('.video-story-actions').hidden,true);
assert.equal(responsePanel.querySelector('textarea').value,'');
const unsent=responsePanel.querySelector('textarea');unsent.value='private';unsent.dispatchEvent(new window.Event('input',{bubbles:true}));
onActorChange('another-account');
await settle();
assert.equal(responsePanel.hidden,true);assert.equal(action('like').getAttribute('aria-pressed'),'false');
action('comment').click();assert.equal(responsePanel.querySelector('li'),null);assert.equal(responsePanel.querySelector('textarea').value,'');
responsePanel.querySelector('[data-story-response-close]').click();
assert.equal(responsePanel.hidden,true);

assert.equal(window.localStorage.getItem('salah:video-stories-seen'),null);
player.dispatchEvent(new window.Event('playing'));
assert.deepEqual(JSON.parse(window.localStorage.getItem('salah:video-stories-seen')),[attempts[0]]);
assert.equal(homeSlot.firstElementChild.classList.contains('is-unseen'),true);
Object.defineProperties(player,{duration:{value:30},currentTime:{value:12}});player.paused=false;
player.dispatchEvent(new window.Event('play'));
assert.equal(player.muted,true);assert.equal(playbackClaims,0,'Muted stories leave ongoing audio alone');
viewer.querySelector('[data-story-sound]').click();player.dispatchEvent(new window.Event('volumechange'));
assert.equal(player.muted,false);assert.ok(playbackClaims>0);
const speed=viewer.querySelector('[data-story-speed]');speed.value='1.5';speed.dispatchEvent(new window.Event('change'));
assert.equal(player.playbackRate,1.5);
player.dispatchEvent(new window.Event('timeupdate'));
assert.deepEqual([...viewer.querySelectorAll('progress')].map(bar=>bar.value),[0.4,0]);
player.dispatchEvent(new window.Event('ended'));await settle();
assert.equal(player.getAttribute('src'),'https://test.invalid/'+second+'.mp4');
assert.deepEqual([...viewer.querySelectorAll('progress')].map(bar=>bar.value),[1,0]);
player.dispatchEvent(new window.Event('playing'));
assert.equal(homeSlot.firstElementChild.classList.contains('is-unseen'),false);
window.history.replaceState({},'',route);window.dispatchEvent(new window.PopStateEvent('popstate'));
assert.equal(viewer.hidden,true);assert.equal(list.hidden,false);
assert.deepEqual([...list.querySelectorAll('.story-series progress')].map(bar=>bar.value),[1,1],'Back updates watched stripes');
assert.equal(document.activeElement?.getAttribute('data-story-play'),attempts[0],'Back restores focus to the initiating story');
assert.equal(player.hasAttribute('src'),false);assert.equal(window.location.href,route);
const archiveClip=list.querySelector('[data-archive="1"]');
archiveClip.click();await settle();
assert.equal(action('share').hidden,true,'Never export private archive grants');
action('comment').click();assert.equal(responsePanel.querySelector('.story-quick'),null);action('comment').click();
action('react').click();await settle();
assert.ok(responsePanel.querySelector('[data-people-page]'));
action('react').click();action('viewers').click();await settle();
const tabFor=id=>[...responsePanel.querySelectorAll('[data-view-clip]')].find(btn=>shared[Number(btn.dataset.viewClip)].id===id);
assert.ok(tabFor(second));
tabFor(second).click();await settle();
assert.equal(requestedIds.at(-1),second);
ownerActive=false;ownerChanged();
delayedList({viewers:[{nickname:'Private'}],total:1});await settle();
assert.equal(viewer.hidden,true);assert.ok(!responsePanel.textContent.includes('Private'));
unmountHome();unmount();
{
 document.body.innerHTML=view.videoStoriesMarkup();
 const wrapper=document.body.firstElementChild;
 for(const el of wrapper.querySelectorAll('video')){el.pause=()=>{};el.load=()=>{};el.play=async()=>{};}
 let release;
 const closing=view.mountVideoStories(wrapper,{ownerAccess:()=>false,confirmAccess:async()=>false,
  observeAccess:()=>()=>{},watchActor:()=>()=>{},resolveMedia:v=>v,openStories:shared,
  request:async(params,opts)=>{
   if(params.engagement)return newStorySocial();
   if(params.id&&!opts.owner)return new Promise(resolve=>{release=resolve;});
   return params.id?{url:'https://test.invalid/demo.mp4'}:{items:shared};
  }});
 await settle();
 const guestAction=name=>wrapper.querySelector('[data-story-action="'+name+'"]');
 guestAction('react').click();
 assert.equal(wrapper.querySelector('[data-people-page]'),null);
 guestAction('share').click();
 assert.ok(release);
 wrapper.querySelector('[data-story-response-close]').click();
 release({url:'https://test.invalid/demo.mp4'});await settle();
 assert.equal(wrapper.querySelector('[data-save-clip]'),null);
 closing();
 console.log('PASS: archive cannot be exported, guest cannot list identities, closed share ignores late download.');
}
{
 document.body.innerHTML=view.videoStoriesMarkup();
 const wrapper=document.body.firstElementChild,clip=wrapper.querySelector('[data-story-player] video'),reports=[];
 for(const el of wrapper.querySelectorAll('video')){el.pause=()=>{};el.load=()=>{};el.play=async()=>{};}
 Object.defineProperty(clip,'paused',{value:false,configurable:true});
 let account,transientFailures=0,deny=false;
 const close=view.mountVideoStories(wrapper,{ownerAccess:()=>false,confirmAccess:async()=>false,
  observeAccess:()=>()=>{},watchActor:fn=>{account=fn;return()=>{};},resolveMedia:v=>v,openStories:shared,
  request:async(params,opts)=>{
   if(opts.method==='POST'){reports.push([params.id,opts.expectedActor,JSON.parse(opts.body)]);
    if(deny)throw Error('sign_in');
    if(transientFailures>0){transientFailures--;throw new TypeError('offline');}
    return {ok:true};}
   if(params.engagement)return newStorySocial();
   return params.id?{url:'https://test.invalid/demo.mp4'}:{items:shared};
  }});
 await settle();
 const emit=event=>clip.dispatchEvent(new window.Event(event));
 const checkHeader=()=>{
  const header=wrapper.querySelector('.video-story-player-head');
  assert.ok(!wrapper.querySelector('[data-story-view-notice]'),'No viewer-name notice above the clip');
  assert.ok(!header.querySelector('[data-i18n="videoStories.viewNotice"]'));
  assert.equal(header.children.length,2,'Only progress and controls belong in the story header');
  for(const key of ['sound','speed','close'])assert.ok(header.querySelector('[data-story-'+key+']'));
 };
 checkHeader();
 assert.equal(wrapper.querySelector('[data-view-choice]'),null);
 assert.ok(wrapper.querySelector('[data-story-action="viewers"]').hidden);
 emit('playing');clip.currentTime=1;emit('timeupdate');assert.equal(reports.length,0);
 window.localStorage.setItem('salah:story-name:reader-1','no');
 account('reader-1');await settle();checkHeader();
 emit('playing');clip.currentTime=2;emit('timeupdate');assert.equal(reports.length,0);
 assert.equal(window.localStorage.getItem('salah:story-name:reader-1'),'no');
 wrapper.querySelector('[data-story-action="react"]').click();await settle();
 assert.equal(wrapper.querySelector('[data-name-choice="no"]')?.getAttribute('aria-pressed'),'true');
 assert.ok(wrapper.querySelector('[data-name-choice="yes"]'));
 wrapper.querySelector('[data-story-response-close]').click();await settle();checkHeader();
 account('reader-2');await settle();
 checkHeader();assert.equal(reports.length,0);
 assert.equal(wrapper.querySelector('[data-name-choice]'),null,'Opening a story does not prompt');
 assert.equal(window.localStorage.getItem('salah:story-name:reader-2'),null);
 emit('playing');emit('timeupdate');assert.equal(reports.length,0);
 clip.currentTime=3;emit('timeupdate');await settle();
 assert.equal(reports.length,1);assert.equal(reports[0][1],'reader-2');assert.deepEqual(reports[0][2],{action:'view'});
 emit('playing');clip.currentTime=4;emit('timeupdate');await settle();assert.equal(reports.length,1);
 account('reader-3');await settle();emit('playing');account(null);clip.currentTime=5;emit('timeupdate');await settle();
 assert.equal(reports.length,1);checkHeader();
 window.doNotTrack='1';account('reader-4');await settle();
 emit('playing');clip.currentTime=6;emit('timeupdate');checkHeader();assert.equal(reports.length,1);
 delete window.doNotTrack;
 account('reader-5');await settle();
 emit('playing');window.localStorage.setItem('salah:story-name:reader-5','no');
 clip.currentTime=7;emit('timeupdate');assert.equal(reports.length,1);
 account('reader-6');await settle();transientFailures=1;
 emit('playing');clip.currentTime=8;emit('timeupdate');await settle();
 assert.equal(reports.length,2);
 Object.defineProperty(window.navigator,'onLine',{value:false,configurable:true});
 clockOffset=4000;clip.currentTime=8.5;emit('timeupdate');await settle();
 assert.equal(reports.length,2,'Buffered playback while offline does not burn the retry');
 delete window.navigator.onLine;clockOffset=0;
 window.dispatchEvent(new window.Event('online'));await settle();
 assert.equal(reports.length,3,'A transient error must not drop a view when the network returns');
 assert.deepEqual(reports[1],reports[2]);
 clockOffset=10000;clip.currentTime=9;emit('timeupdate');await settle();
 window.dispatchEvent(new window.Event('online'));await settle();assert.equal(reports.length,3);
 clockOffset=0;
 account('reader-7');await settle();transientFailures=3;
 emit('playing');clip.currentTime=10;emit('timeupdate');await settle();assert.equal(reports.length,4);
 clip.currentTime=11;emit('timeupdate');await settle();assert.equal(reports.length,4);
 clockOffset=5000;clip.currentTime=12;emit('timeupdate');await settle();assert.equal(reports.length,5);
 clockOffset=12000;clip.currentTime=13;emit('timeupdate');await settle();
 window.dispatchEvent(new window.Event('online'));await settle();assert.equal(reports.length,5,'No unbounded retries');
 clockOffset=0;
 account('reader-8');await settle();emit('playing');clip.currentTime=14;emit('timeupdate');await settle();
 assert.equal(reports.length,6);account(null);await settle();
 window.dispatchEvent(new window.Event('online'));await settle();assert.equal(reports.length,6,'No resend after logout');
 account('reader-9');await settle();transientFailures=1;
 emit('playing');clip.currentTime=15;emit('timeupdate');await settle();assert.equal(reports.length,7);
 window.localStorage.setItem('salah:story-name:reader-9','no');
 window.dispatchEvent(new window.Event('online'));await settle();assert.equal(reports.length,7,'Retry respects an updated choice');
 account('reader-10');await settle();deny=true;
 emit('playing');clip.currentTime=16;emit('timeupdate');await settle();
 clockOffset=5000;clip.currentTime=17;emit('timeupdate');await settle();
 window.dispatchEvent(new window.Event('online'));await settle();assert.equal(reports.length,8,'No retry after auth denial');
 clockOffset=0;
 close();
 console.log('PASS: bounded retry for the same clip and account during playback or reconnection.');
 console.log('PASS: automatic unique signed-in views with a compact header, no prompt, respecting hidden names, DNT and account changes.');
}
// Exercise the real composer with a deterministic MP4 recorder and no physical camera.
{
 document.body.innerHTML=view.videoStoriesMarkup();
 const wrapper=document.body.firstElementChild,editor=wrapper.querySelector('form');
 const film=wrapper.querySelector('[data-series-start]'),stop=wrapper.querySelector('[data-series-stop]');
 const media=editor.querySelector('video'),send=editor.querySelector('[type=submit]');
 for(const el of wrapper.querySelectorAll('video')){el.pause=()=>{};el.load=()=>{};el.play=async()=>{};}
 Object.defineProperty(media,'duration',{value:25,configurable:true});
 Object.defineProperty(document,'hidden',{value:false,configurable:true});
 Object.defineProperty(wrapper.querySelector('[data-series-live] video'),'srcObject',{value:null,writable:true});
 let grant=0,stopped=0,recorder,fail=true,track,waitForPermission,allowed=true,accessChanged;
 const remove=editor.querySelector('[data-series-remove]'),earlier=editor.querySelector('[data-series-earlier]'),later=editor.querySelector('[data-series-later]');
 const partButtons=()=>[...editor.querySelectorAll('.series-parts button')];
 const cancel=()=>editor.querySelector('[data-story-discard]').click();
 const metadata=seconds=>{Object.defineProperty(media,'duration',{value:seconds,configurable:true});media.onloadedmetadata();};
 Object.defineProperty(window,'Blob',{value:Blob,configurable:true});
 Object.defineProperty(window.navigator,'mediaDevices',{value:{getUserMedia:async()=>{
  grant++;if(waitForPermission)await waitForPermission;
  track=new window.EventTarget();track.stop=()=>{stopped++;};
  return{getTracks:()=>[track]};
 }},configurable:true});
 window.MediaRecorder=class{
  static isTypeSupported(type){return type==='video/mp4';}
  start(){recorder=this;this.state='recording';}
  stop(){this.state='inactive';this.ondataavailable({data:new Blob([video])});this.onstop();}
 };
 const sent=[],published=[];
 const close=view.mountVideoStories(wrapper,{ownerAccess:()=>allowed,confirmAccess:async()=>true,watchActor:()=>()=>{},observeAccess:fn=>{accessChanged=fn;return()=>{};},request:async(params,options)=>{
  if(options.method!=='POST')return {items:published.slice().reverse()};
  sent.push({id:params.id,poll:options.poll});
  if(sent.length===2&&fail){fail=false;throw Error('offline');}
  const item={id:params.id,publishedAt:new Date(Date.now()+published.length*1000).toISOString(),expiresAt:new Date(Date.now()+86400000).toISOString(),highlighted:false};
  published.push(item);return {item};
 }});
 assert.equal(grant,0);assert.equal(film.hidden,false);
 await film.onclick();assert.equal(grant,1);const initial=recorder;
 assert.equal(wrapper.querySelectorAll('[data-series-live] progress').length,5);
 completePart();assert.notEqual(initial,recorder);assert.equal(grant,1);assert.equal(stopped,0);
 stop.onclick();assert.equal(stopped,1);
 assert.equal(editor.hidden,false);assert.equal(sent.length,0);
 assert.equal(wrapper.querySelectorAll('.series-parts button').length,2);
 media.onloadedmetadata();media.onloadedmetadata();media.onloadedmetadata();
 assert.equal(send.disabled,false);
 editor.elements.pollQuestion.value='Test?';editor.elements.pollChoice1.value='A';editor.elements.pollChoice2.value='B';
 const submit=()=>editor.onsubmit({preventDefault(){}});
 await submit();assert.equal(published.length,1);assert.equal(send.disabled,false);
 assert.equal(remove.disabled,true);assert.equal(later.disabled,true);
 remove.click();assert.equal(partButtons().length,2);
 await submit();await settle();
 assert.equal(published.length,2);assert.equal(sent.length,3);
 assert.equal(sent[1].id,sent[2].id);assert.notEqual(sent[0].id,sent[1].id);
 assert.equal(sent[0].poll.question,'Test?');assert.equal(sent[1].poll,null);
 assert.equal(wrapper.querySelectorAll('.story-series progress').length,2);
 assert.equal(wrapper.querySelector('.story-series').dataset.storyPlay,published[0].id);
 const gallery=wrapper.querySelector('input[multiple]');
 Object.defineProperty(gallery,'files',{value:[new File([video],'a.mp4'),new File([video],'b.mov')]});
 gallery.onchange();assert.equal(wrapper.querySelectorAll('.series-parts button').length,2);
 metadata(61);assert.equal(send.disabled,true);
 editor.elements.pollQuestion.value='Keep this?';
 window.confirm=()=>false;remove.click();assert.equal(partButtons().length,2);
 window.confirm=()=>true;remove.click();metadata(22);
 assert.equal(send.disabled,false);assert.equal(editor.elements.pollQuestion.value,'Keep this?');
 assert.equal(editor.querySelector('[data-series-preview]').hidden,true);
 cancel();gallery.onchange();metadata(12);metadata(23);metadata(12);
 assert.equal(earlier.disabled,true);const url=media.src;
 later.click();assert.equal(media.src,url);assert.equal(later.disabled,true);
 assert.equal(partButtons()[1].getAttribute('aria-pressed'),'true');
 assert.match(partButtons()[0].textContent,/0:23/);
 earlier.click();assert.equal(earlier.disabled,true);
 cancel();
 await film.onclick();completePart();const interrupted=recorder;
 track.readyState='ended';track.dispatchEvent(new window.Event('ended'));
 assert.equal(stopped,2);assert.equal(recorder,interrupted);assert.equal(editor.hidden,false);
 assert.equal(partButtons().length,2);assert.equal(send.disabled,true);assert.equal(sent.length,3);
 interrupted.onstop?.();assert.equal(partButtons().length,2);
 cancel();await film.onclick();completePart();
 Object.defineProperty(document,'hidden',{value:true,configurable:true});
 document.dispatchEvent(new window.Event('visibilitychange'));
 assert.equal(stopped,3);assert.equal(partButtons().length,2);
 Object.defineProperty(document,'hidden',{value:false,configurable:true});
 document.dispatchEvent(new window.Event('visibilitychange'));await settle();
 assert.equal(stopped,3);assert.equal(grant,3);cancel();
 await film.onclick();completePart();recorder.stop=()=>{throw Error('interrupted');};
 stop.click();assert.equal(stopped,4);assert.equal(partButtons().length,1);cancel();
 await film.onclick();allowed=false;accessChanged();assert.equal(stopped,5);assert.equal(editor.hidden,true);
 allowed=true;accessChanged();await settle();
 await film.onclick();const unexpected=recorder;recorder.stop();
 assert.equal(recorder,unexpected,'Only the recording timer may advance to the next part');
 assert.equal(stopped,6);assert.equal(partButtons().length,1);cancel();
 let release;waitForPermission=new Promise(resolve=>{release=resolve;});
 const waiting=film.onclick();close();release();await waiting;
 assert.equal(stopped,7);assert.equal(sent.length,3);
 console.log('PASS: interrupted series, denied access, background stop, late permissions, editing, confirmed removal, locked retries and watched stripes.');
 console.log('PASS: one camera stream, standalone parts, ordered progress, explicit publication, retry from failed part, first poll, gallery selection, duration guard and teardown.');
}
await window.happyDOM.close();
console.log('PASS: interaction controls, text escaping, preserved comment retry, poll editor, no account crossover.');
console.log('PASS: camera draft, 48-hour publishing and retry, muted opening, speed, playback progress, automatic advance, in-app unread indicator and Back.');
