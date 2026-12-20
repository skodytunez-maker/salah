import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import{Window}from '../tests/staff/node_modules/happy-dom/lib/index.js';
const w=new Window({url:'https://skodytunez-maker.github.io/salah/#knowledge',settings:{disableIframePageLoading:true}}),doc=w.document;
Object.assign(globalThis,{window:w,document:doc,location:w.location,localStorage:w.localStorage});
const probe={verified:false,claims:0,token:async()=>'test-access-token',revalidate:async()=>probe.verified,authChanged:null};globalThis.__ownerFrameProbe=probe;
let code=await fs.readFile(new URL('../dist/js/owner-learning-frame.js',import.meta.url),'utf8');code=code.replace(/import\{teamPreviewVerified,teamPreviewActor\}from '[^']+';/,"const teamPreviewVerified=()=>globalThis.__ownerFrameProbe.verified,teamPreviewActor=()=>globalThis.__ownerFrameProbe.verified?{owner:true,role:'owner'}:null;");code=code.replace(/import\{mountTeamLearningDemo,stopTeamLearningDemo\}from '[^']+';/,"const mountTeamLearningDemo=()=>false,stopTeamLearningDemo=()=>{};");
code=code.replace(/import\{mountOwnerNativePreview,stopOwnerNativePreview,ownerNativeActive,preloadOwnerCourse\}from '[^']+';/,"const mountOwnerNativePreview=()=>false,stopOwnerNativePreview=()=>{},ownerNativeActive=()=>false,preloadOwnerCourse=()=>{};");
code=code.replace(/import\{ownerVerified,ownerPreviewAccessToken,verifyOwner,onOwnerChange\}from '[^']+';/,"const ownerVerified=()=>globalThis.__ownerFrameProbe.verified,ownerPreviewAccessToken=()=>globalThis.__ownerFrameProbe.token(),verifyOwner=()=>globalThis.__ownerFrameProbe.revalidate(),onOwnerChange=fn=>{globalThis.__ownerFrameProbe.authChanged=fn;return()=>globalThis.__ownerFrameProbe.authChanged=null;};");
for(const module of ['i18n','ui','owner-native-progress'])code=code.replace("from './"+module+".js'","from '"+new URL('../dist/js/'+module+'.js',import.meta.url).href+"'");
code=code.replace("from './owner-frame-viewport.js'","from '"+new URL('../dist/js/owner-frame-viewport.js',import.meta.url).href+"'");
code=code.replace(/import\{claimPlayback\}from '[^']+';/,"const claimPlayback=()=>globalThis.__ownerFrameProbe.claims++;");
const{mountOwnerLearningPreview:mount,stopOwnerLearningPreview:stop,ownerLearningBusy:busy,validOwnerCourseProgress:valid,validOwnerBookProgress:validBook}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const host=doc.createElement('main');doc.body.append(host);
const sent=[],source={postMessage:(data,origin)=>sent.push({data,origin})},realCreate=doc.createElement.bind(doc);
doc.createElement=(tag,...rest)=>{const node=realCreate(tag,...rest);if(tag==='iframe'){
 Object.defineProperty(node,'contentWindow',{configurable:true,get:()=>source});
 // Happy DOM dispatches an artificial error when iframe loading is disabled.
 // This test supplies its own transport outcomes, including explicit failures.
 const dispatch=node.dispatchEvent.bind(node);node.dispatchEvent=event=>event.type==='error'&&!event.testFailure?true:dispatch(event);
}return node;};
assert.equal(mount(host,'muallim'),false);assert.equal(host.querySelector('iframe'),null);
probe.verified=true;assert.equal(mount(host,'unknown'),false);assert.equal(mount(host,'online-lessons'),true);
const frame=host.querySelector('iframe'),url=new URL(frame.src),origin=url.origin,nonce=new URLSearchParams(url.hash.slice(1)).get('nonce');
assert.equal(url.origin,'https://desktop-jecm5lt.taila4556d.ts.net');assert.equal(url.pathname,'/embed');assert.ok(!frame.src.includes('test-access-token'));assert.ok(frame.allow.includes('microphone'));
const message=(data,{from=origin,sourceWindow=source}={})=>w.dispatchEvent(new w.MessageEvent('message',{origin:from,source:sourceWindow,data:{nonce,...data}}));
for(const options of [{from:'https://attacker.invalid'},{sourceWindow:{}},{}]){
 const old=sent.length;message({type:'salah:owner-preview-ready',...(Object.keys(options).length?{}:{nonce:'wrong-nonce'})},options);await new Promise(r=>setTimeout(r,0));assert.equal(sent.length,old);
}
message({type:'salah:owner-preview-ready'});await new Promise(r=>setTimeout(r,0));assert.equal(sent.at(-1).data.token,'test-access-token');assert.equal(sent.at(-1).origin,origin);
message({type:'salah:owner-preview-busy',busy:true});assert.equal(busy(),true);assert.equal(probe.claims,1);
message({type:'salah:owner-preview-busy',busy:false});assert.equal(busy(),false);
const good={version:1,last:'fatha',completed:['letters','joining']};
assert.ok(valid(good));assert.ok(!valid({...good,role:'teacher'}));assert.ok(!valid({...good,completed:['__proto__']}));assert.ok(!valid({...good,completed:['letters','letters']}));
message({type:'salah:owner-preview-progress',value:{...good,role:'teacher'}});assert.equal(localStorage.getItem('salah:muallim-sani-progress'),null);
message({type:'salah:owner-preview-progress',value:good});assert.deepEqual(JSON.parse(localStorage.getItem('salah:muallim-sani-progress')),good);
message({type:'salah:owner-preview-navigate',hash:'https://attacker.invalid'});assert.equal(location.hash,'#knowledge');
message({type:'salah:owner-preview-navigate',hash:'#knowledge?view=alphabet'});assert.equal(location.hash,'#knowledge?view=alphabet');
stop();assert.ok(!frame.isConnected);assert.equal(busy(),false);
let resolve;probe.token=()=>new Promise(r=>resolve=r);mount(host,'online-lessons');const other=host.querySelector('iframe'),params=new URLSearchParams(new URL(other.src).hash.slice(1));
const old=sent.filter(x=>x.data.token).length;message({type:'salah:owner-preview-ready',nonce:params.get('nonce')});await new Promise(r=>setTimeout(r,0));
probe.verified=false;resolve('stale-token');await new Promise(r=>setTimeout(r,0));assert.equal(sent.filter(x=>x.data.token).length,old,'A late token cannot cross a revoked owner boundary');

stop();
const book={version:1,bookId:'muallim-sani-2010-3f6c0514',page:7};
assert.ok(validBook(book));for(const value of [{...book,page:0},{...book,page:89},{...book,role:'owner'},{...book,bookId:'https://attacker.invalid'}])assert.ok(!validBook(value));
probe.verified=true;probe.token=async()=>'renewed-token';mount(host,'online-lessons');
const backgroundFrame=host.querySelector('iframe'),backgroundNonce=new URLSearchParams(new URL(backgroundFrame.src).hash.slice(1)).get('nonce');
message({type:'salah:owner-preview-busy',nonce:backgroundNonce,busy:true});
Object.defineProperty(doc,'hidden',{configurable:true,value:true});probe.verified=false;
message({type:'salah:owner-preview-busy',nonce:backgroundNonce,busy:true});
assert.ok(backgroundFrame.isConnected&&busy(),'A grant aging while iOS suspends the page cannot tear down a live lesson');
Object.defineProperty(doc,'hidden',{configurable:true,value:false});let revalidated=0;
probe.revalidate=async()=>{revalidated++;probe.verified=true;return true;};
message({type:'salah:owner-preview-ready',nonce:backgroundNonce});await new Promise(r=>setTimeout(r,0));
assert.equal(revalidated,1);assert.equal(sent.at(-1).data.token,'renewed-token');
message({type:'salah:owner-preview-book-progress',nonce:backgroundNonce,value:book});
assert.deepEqual(JSON.parse(localStorage.getItem('salah:muallim-book-progress')),book);
const native={version:1,bookId:'muallim-sani-2010-3f6c0514',last:'letter-mim',completed:['letter-ra']};
message({type:'salah:owner-preview-native-progress',nonce:backgroundNonce,value:{...native,completed:['role-owner']}});assert.equal(localStorage.getItem('salah:muallim-native-progress'),null);
message({type:'salah:owner-preview-native-progress',nonce:backgroundNonce,value:native},{from:'https://attacker.invalid'});assert.equal(localStorage.getItem('salah:muallim-native-progress'),null);
message({type:'salah:owner-preview-native-progress',nonce:backgroundNonce,value:native});assert.deepEqual(JSON.parse(localStorage.getItem('salah:muallim-native-progress')),native);
message({type:'salah:owner-preview-ready',nonce:backgroundNonce});await new Promise(r=>setTimeout(r,0));assert.deepEqual(sent.at(-1).data.nativeProgress,native);
probe.verified=false;probe.authChanged();assert.ok(!backgroundFrame.isConnected&&!busy(),'Explicit revocation closes the preview immediately');
stop();
// Exercise the actual loading/error/retry lifecycle without waiting 20 seconds.
const realTimeout=globalThis.setTimeout;let connectionDeadline;
globalThis.setTimeout=(fn,delay,...args)=>{if(delay===20000){connectionDeadline=fn;return 987654321;}return realTimeout(fn,delay,...args);};
try{
 probe.verified=true;probe.token=async()=>'renewed-token';mount(host,'online-lessons');
 let f=host.querySelector('iframe'),n=new URLSearchParams(new URL(f.src).hash.slice(1)).get('nonce');
 assert.equal(f.hidden,true,'No white iframe is shown before its verified loaded handshake');
 message({type:'salah:owner-preview-loaded',nonce:n});assert.equal(f.hidden,true,'Loaded before ready is ignored');
 connectionDeadline();assert.equal(f.hidden,true);assert.equal(host.querySelector('button').hidden,false);assert.match(host.textContent,/Сервис занятий сейчас не отвечает/);
 message({type:'salah:owner-preview-ready',nonce:n});await new Promise(r=>realTimeout(r,0));
 assert.equal(f.hidden,true,'Ready alone still does not expose the frame');
 message({type:'salah:owner-preview-loaded',nonce:n});assert.equal(f.hidden,false);assert.equal(host.querySelector('button').hidden,true);
 f.dispatchEvent(Object.assign(new w.Event('error'),{testFailure:true}));assert.equal(f.hidden,true);assert.equal(host.querySelector('button').hidden,false);
 const previous=f,previousNonce=n;host.querySelector('button').click();f=host.querySelector('iframe');n=new URLSearchParams(new URL(f.src).hash.slice(1)).get('nonce');
 assert.notEqual(f,previous);assert.notEqual(n,previousNonce);assert.equal(previous.isConnected,false);
 message({type:'salah:owner-preview-loaded',nonce:previousNonce});assert.equal(f.hidden,true,'Old attempts cannot reveal the replacement frame');
 assert.equal(host.querySelector('button').hidden,true,'New attempt must begin loading: '+host.textContent);Object.defineProperty(doc,'hidden',{configurable:true,value:true});connectionDeadline();assert.equal(host.querySelector('button').hidden,true,'Suspending the app is not a connection failure: '+host.textContent);
 Object.defineProperty(doc,'hidden',{configurable:true,value:false});w.dispatchEvent(new w.Event('visibilitychange'));connectionDeadline();assert.equal(host.querySelector('button').hidden,false,'Retry is offered if the resumed attempt still cannot connect');
 message({type:'salah:owner-preview-ready',nonce:n});await new Promise(r=>realTimeout(r,0));message({type:'salah:owner-preview-error',nonce:n});assert.equal(f.hidden,true);assert.equal(host.querySelector('button').hidden,false,'Server access failure has an actionable retry');
 stop();
 probe.verified=true;probe.token=async()=>{throw Error('expired');};mount(host,'online-lessons');f=host.querySelector('iframe');n=new URLSearchParams(new URL(f.src).hash.slice(1)).get('nonce');message({type:'salah:owner-preview-ready',nonce:n});await new Promise(r=>realTimeout(r,0));
 assert.equal(f.isConnected,false);assert.equal(host.querySelector('button').hidden,false,'A failed grant removes the frame but keeps retry');
 probe.verified=false;probe.token=async()=>'renewed-token';probe.revalidate=async()=>{probe.verified=true;return true;};host.querySelector('button').click();await new Promise(r=>realTimeout(r,0));assert.ok(host.querySelector('iframe'),'Retry revalidates an expired owner grant before remounting');
 stop();
 // Simulate an interrupted load without starting a lesson or making network requests.
 const net=(connected,notify=true)=>{
  Object.defineProperty(w.navigator,'onLine',{configurable:true,value:connected});
  if(notify)w.dispatchEvent(new w.Event(connected?'online':'offline'));
 };
 const visibility=hidden=>{
  Object.defineProperty(doc,'hidden',{configurable:true,value:hidden});
  w.dispatchEvent(new w.Event('visibilitychange'));
 };
 const currentFrame=()=>host.querySelector('iframe');
 const frameId=node=>new URLSearchParams(new URL(node.src).hash.slice(1)).get('nonce');
 const tell=(node,type,extra={})=>message({type:'salah:owner-preview-'+type,nonce:frameId(node),...extra});
 probe.verified=true;
 net(false,false);mount(host,'online-lessons');
 const initial=currentFrame();
 connectionDeadline();assert.equal(host.querySelector('button').hidden,false);
 visibility(true);net(true);assert.equal(currentFrame(),initial,'Do not reconnect in the background');
 visibility(false);
 const replacement=currentFrame();
 assert.notEqual(frameId(replacement),frameId(initial),'Reconnect the interrupted lesson entry after network recovery');
 net(true);assert.equal(currentFrame(),replacement,'Repeated events must not restart a healthy attempt');
 const tokensBefore=sent.filter(x=>x.data.token).length;
 tell(initial,'ready');tell(initial,'loaded');await new Promise(r=>realTimeout(r,0));
 assert.equal(sent.filter(x=>x.data.token).length,tokensBefore);assert(replacement.hidden);
 tell(replacement,'ready');await new Promise(r=>realTimeout(r,0));
 net(false);net(true);assert.equal(currentFrame(),replacement,'Do not interrupt access verification');
 tell(replacement,'loaded');tell(replacement,'busy',{busy:true});
 net(false);net(true);visibility(true);visibility(false);
 assert.equal(currentFrame(),replacement);assert(busy());assert(!replacement.hidden);
 stop();net(false);net(true);assert.equal(currentFrame(),null);
 mount(host,'online-lessons');const interrupted=currentFrame();
 net(false);visibility(true);net(true,false);visibility(false);
 assert.notEqual(currentFrame(),interrupted,'Recover on foreground even when the online event was missed');
 const leaving=currentFrame(),previousHash=location.hash;
 net(false);location.hash='#home';net(true);
 assert.equal(currentFrame(),leaving,'Do not reconnect after navigation away');
 location.hash=previousHash;
 const denied=currentFrame();probe.verified=false;
 net(false);net(true);assert.equal(currentFrame(),denied,'No retry without current authorization');
 probe.authChanged();assert.equal(currentFrame(),null);net(true);assert.equal(currentFrame(),null);
 probe.verified=true;mount(host,'online-lessons');const stalled=currentFrame();
 connectionDeadline();net(true);assert.notEqual(currentFrame(),stalled,'A restored network can rescue a timed-out load');
 stop();
 console.log('PASS interrupted lesson entry, background recovery, missed online, token boundaries, no restart of a live lesson');
}finally{stop();globalThis.setTimeout=realTimeout;}
await w.happyDOM.close();
console.log('PASS: internal owner frame, strict origin/source/nonce handshake, token privacy, revocation, validated progress and audio/update state.');



