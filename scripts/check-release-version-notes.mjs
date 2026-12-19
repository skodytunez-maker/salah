import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash}from 'node:crypto';
import {Window}from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {APP_VERSION,APP_CHANGES,APP_ANNOUNCEMENT}from '../dist/js/app-release.js';
const scope=JSON.parse(await fs.readFile(new URL('../docs/change-scope.json',import.meta.url),'utf8'));
assert.equal(typeof scope.previousReleaseSource,'string','Record the exact previous release source when preparing a version');
const previousBytes=Buffer.from(scope.previousReleaseSource),previousSha=createHash('sha1').update(Buffer.from('blob '+previousBytes.length+'\0')).update(previousBytes).digest('hex');
assert.equal(previousSha,scope.baseline.find(x=>x.path==='dist/js/app-release.js').sha,'Notes must be compared with the actual frozen base');
const previousVersion=Number(scope.previousReleaseSource.match(/APP_VERSION=(\d+)/)[1]);
const previousChanges=JSON.parse(scope.previousReleaseSource.match(/APP_CHANGES=(\[[^\n]*\]);/)[1]);
assert.ok(APP_VERSION>previousVersion);if(APP_CHANGES.length||previousChanges.length)assert.notDeepEqual(APP_CHANGES,previousChanges,'A new version cannot recycle the preceding version’s notes');
if(APP_VERSION>APP_ANNOUNCEMENT.version)assert.notDeepEqual(APP_CHANGES,APP_ANNOUNCEMENT.changes,'A maintenance release cannot relabel the old feature announcement');
const w=new Window({url:'https://fixture.invalid/salah/',width:390,height:844}),doc=w.document;
Object.assign(globalThis,{window:w,document:doc,localStorage:w.localStorage,sessionStorage:w.sessionStorage,location:w.location,Event:w.Event,matchMedia:()=>({matches:false})});
doc.body.innerHTML='<dialog id="modal"><div id="modal-content"></div></dialog>';const dialog=doc.getElementById('modal');
localStorage.setItem('salah:settings','{"school":0}');
const{showAppRelease,hasSeenAnnouncement}=await import('../dist/js/pwa-updates.js');
const{setInterfaceLanguage,t}=await import('../dist/js/i18n.js');
localStorage.setItem('salah:update-announcement-seen-v2',String(APP_ANNOUNCEMENT.version));localStorage.setItem('salah:update-last-seen-v1','515');const before=[...Array(localStorage.length)].map((_,i)=>[localStorage.key(i),localStorage.getItem(localStorage.key(i))]).sort();
function assertLastAnnouncement(){
 if([636,637,638].includes(APP_ANNOUNCEMENT.version)){
  assert.equal(dialog.querySelectorAll('[data-theme-tour] .theme-shot img').length,2);
  assert.equal(dialog.querySelectorAll('[data-home-choice] input').length,2);
  return;
 }
 if(APP_ANNOUNCEMENT.version===627){
  assert.deepEqual([...dialog.querySelectorAll('[data-news-topic]')].map(x=>x.dataset.newsTopic),['radio','together','close','khutbah','ajr']);
 }else{
  const artwork=[583,600].includes(APP_ANNOUNCEMENT.version)?'[data-story-news]':'[data-theme-news]';
  assert.equal(dialog.querySelectorAll(artwork).length,1,'Keep the most recent substantive announcement');
 }
}
if(APP_CHANGES.length){
showAppRelease();assert.equal(dialog.querySelectorAll('.release-feature').length,APP_CHANGES.length);assert.equal(dialog.querySelector('[data-theme-news]'),null,'Manual What’s new must show current notes,not the523tour');assert.match(dialog.querySelector('.eyebrow').textContent,new RegExp(String(APP_VERSION)));assert.equal(hasSeenAnnouncement(),true);
const first=dialog.querySelector('.release-feature'),picture=first.querySelector('img');for(const code of ['en','az','tg','uz','kk','de','ar','ru']){setInterfaceLanguage(code);assert.equal(first.querySelector('img'),picture);for(const leaf of dialog.querySelectorAll('[data-i18n]'))assert.equal(leaf.textContent,t(leaf.getAttribute('data-i18n')),'Current release leaves translate without pinning future notes to a past feature');}

}else{showAppRelease();assertLastAnnouncement();assert.match(dialog.querySelector('.eyebrow').textContent,new RegExp(String(APP_ANNOUNCEMENT.version)));assert.equal(hasSeenAnnouncement(),true);}
dialog.querySelector('[data-close]').click();assert.equal(localStorage.getItem('salah:update-announcement-seen-v2'),String(APP_ANNOUNCEMENT.version),'Closing current notes preserves the old receipt instead of advancing it to a maintenance version');assert.equal(localStorage.getItem('salah:update-last-seen-v1'),'515');assert.equal(localStorage.getItem('salah:settings'),'{"school":0}');
showAppRelease(APP_ANNOUNCEMENT);assertLastAnnouncement();assert.match(dialog.querySelector('.eyebrow').textContent,new RegExp(String(APP_ANNOUNCEMENT.version)));dialog.querySelector('[data-close]').click();
localStorage.removeItem('salah:update-announcement-seen-v2');localStorage.removeItem('salah:update-last-seen-v1');showAppRelease(APP_ANNOUNCEMENT,{available:true});dialog.querySelector('[data-close]').click();assert.equal(hasSeenAnnouncement(),false,'An available,not installed,release cannot be acknowledged');showAppRelease(APP_ANNOUNCEMENT);dialog.querySelector('[data-close]').click();assert.equal(hasSeenAnnouncement(),true);
if([636,637,638].includes(APP_ANNOUNCEMENT.version)){
 showAppRelease(APP_ANNOUNCEMENT,{available:true});
 assert.equal(dialog.querySelector('[name=announcementTheme]'),null);
 dialog.querySelector('[data-close]').click();
 showAppRelease();
 assert.equal(localStorage.getItem('salah:settings'),'{"school":0}');
 const selected=()=>dialog.querySelector('[name=announcementTheme]:checked').value;
 const verify=value=>{
  assert.equal(selected(),value);
  assert.equal(JSON.parse(localStorage.getItem('salah:settings')).homeTheme,value);
  assert.equal(doc.documentElement.hasAttribute('data-home-mint'),value==='mint');
 };
 assert.equal(selected(),'classic');
 dialog.querySelector('[value=mint]').click();
 verify('mint');
 dialog.querySelector('[data-close]').click();
 showAppRelease();
 verify('mint');
 const track=dialog.querySelector('[data-home-choice] .home-theme-options');
 track.getBoundingClientRect=()=>({left:0,width:300});
 track.setPointerCapture=()=>{};
 function drag(x,y){
  const p={pointerId:1,button:0,clientX:240,clientY:20};
  track.onpointerdown(p);p.clientX=x;p.clientY=y;
  track.onpointermove(p);track.onpointerup(p);
 }
 drag(233,95);verify('mint');
 drag(36,20);verify('classic');
 doc.documentElement.dir='rtl';
 drag(36,20);verify('mint');
 doc.documentElement.dir='ltr';
 dialog.querySelector('[value=classic]').click();verify('classic');
 dialog.querySelector('[data-close]').click();
}
if(APP_ANNOUNCEMENT.version===600){
 localStorage.setItem('salah:update-announcement-seen-v2','583');
 assert.equal(hasSeenAnnouncement(),false);
 let opens=0,loads=0;
 const showVideoStories=(...args)=>{assert.equal(dialog.open,false);assert.equal(args.length,0);opens++;};
 const loadStories=async()=>{loads++;if(loads===1)throw Error('offline');return{showVideoStories};};
 showAppRelease(APP_ANNOUNCEMENT,{available:true,loadStories});
 assert.equal(dialog.querySelector('[data-story-open]').hidden,true);
 dialog.querySelector('[data-close]').click();
 showAppRelease(APP_ANNOUNCEMENT,{loadStories});
 const button=dialog.querySelector('[data-story-open]');
 assert.equal(loads,0);
 await button.onclick();
 assert.ok(dialog.open&&dialog.querySelector('[role=status]'));
 assert.equal(hasSeenAnnouncement(),false);
 await Promise.all([button.onclick(),button.onclick()]);
 await new Promise(resolve=>setTimeout(resolve,20));
 assert.equal(loads,2);
 assert.equal(opens,1);
 assert.equal(hasSeenAnnouncement(),true);
 showAppRelease(APP_ANNOUNCEMENT,{loadStories});
 const late=dialog.querySelector('[data-story-open]').onclick();
 dialog.close();
 await late;
 assert.equal(opens,1,'Late module cannot reopen a dismissed notice');
}
await w.happyDOM.close();
// Actual CSS cascade with explicit media flattening;no browser/layout-engine claim.
const css=await fs.readFile(new URL('../dist/home-selected.css',import.meta.url),'utf8');
const homeSource=await fs.readFile(new URL('../dist/js/app.js',import.meta.url),'utf8');
assert.match(homeSource,/centralSurface\(\)\+.{0,65}home-adhkar-suggestion.{0,24}<button type="button" id="home-khutbah" hidden><\/button><div id="home-owner-update/,'Show the azkar prompt directly under the timetable');
assert.match(css,/body\.home-page\.has-quran-audio \.app-home-shell:has\(\.central-prayer\.timetable\)\{[^}]*--quran-audio-reserve[^}]*overflow-y:auto/,'Scroll above the player when content does not fit');
function activeCSS(win,rules){return Array.from(rules).map(rule=>rule.type===4?(rule.conditionText.split(',').some(q=>win.matchMedia(q.trim()).matches)?activeCSS(win,rule.cssRules):''):rule.type===12?'':rule.cssText).join('\n');}
for(const[width,height]of [[390,844],[393,852],[375,812],[375,667],[390,780],[844,390],[768,1024]])for(const mode of ['timetable','focus']){
 const hw=new Window({width,height}),hd=hw.document;hd.body.className='home-page';hd.body.innerHTML='<div class="app-home-shell"><span class="home-listening-now" hidden></span><div class="home-prayer-center"><div class="app-home-top">SALAH · city</div><div class="prayer-stage"><button class="central-prayer '+mode+'"></button></div><div id="home-adhkar-suggestion">Adhkar</div></div></div><div id="quran-mini-player"></div>';
 const style=hd.createElement('style');style.textContent=css.replaceAll('@media(','@media (');hd.head.append(style);style.textContent=activeCSS(hw,style.sheet.cssRules);
 const stage=hd.querySelector('.prayer-stage'),adhkar=hd.querySelector('#home-adhkar-suggestion'),header=hd.querySelector('.app-home-top'),badge=hd.querySelector('.home-listening-now');const snapshot=()=>[stage,adhkar,header,hd.querySelector('#quran-mini-player')].map(x=>{const s=hw.getComputedStyle(x);return[s.position,s.top||'auto',s.transform||'none']});
 const actual=snapshot();assert.equal(actual[0][1],'auto');assert.equal(actual[1][1],'auto');assert.equal(actual[2][1],'auto','Brand/city remain at their approved height');assert.equal(actual[3][1],'auto','Fixed player is not displaced');badge.hidden=false;assert.deepEqual(snapshot(),actual,'Badge visibility cannot move the table or timer');badge.hidden=true;assert.deepEqual(snapshot(),actual);assert.equal(hw.getComputedStyle(badge).position,'absolute');assert.ok(actual.slice(0,2).every(x=>x[2]==='none'),'No transformed text layer'); if(mode==='timetable'){
  hd.body.classList.add('has-quran-audio');
  const copy=hd.querySelector('.app-home-shell').cloneNode(true),notice=hd.createElement('div');notice.id='home-owner-update';copy.querySelector('.home-prayer-center').append(notice);
  const shell=hd.body.appendChild(copy);
  assert.equal(hw.getComputedStyle(shell).height,'auto','Release card is outside the clipped timetable viewport');
  assert.equal(hw.getComputedStyle(shell).overflowY,'visible');
  const dismissed=copy.cloneNode(true);dismissed.querySelector('#home-owner-update').hidden=true;hd.body.append(dismissed);
  assert.equal(hw.getComputedStyle(dismissed).overflowY,'auto','Timetable resumes its own scroll after dismissal');
 }
 await hw.happyDOM.close();
}
console.log('PASS: actual base notes cannot be reused;manual current notes versus explicit historical announcement,version labels,eight languages,receipts and available-release semantics;timetable and adhkar in flow above the player,brand/player/short/focus/landscape/tablet and badge-independent geometry retained. No phone rendering claimed.');
