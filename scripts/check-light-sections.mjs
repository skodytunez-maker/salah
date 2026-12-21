import {duaThemeGrid} from '../dist/js/daily-dua-themes.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {settings} from '../dist/js/storage.js';
import {readingOptions,readingTheme} from '../dist/js/home-theme.js';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import vm from 'node:vm';
import ru from '../dist/js/i18n/faith/ru.js';

execFileSync(process.execPath,['scripts/build-light-sections.mjs','--check']);
const read=f=>readFileSync('dist/'+f,'utf8');
const theme=read('css/home-theme.css'),base=read('style.css');
assert.match(theme,/\.theme-shot\{margin:0;/);
for(const selector of ['[data-theme-tour] h3','[data-theme-tour] p','.reciter-top-tab small','[data-referral-duration] strong','.radio-dock-brand svg','.radio-running-order .radio-tracks li[aria-current]','.qr-scanner-panel .qr-camera-frame::before','body #toast:not(.update-status)','body.support-conversation-open #support-root.support-chat-shell:not([data-conversation-theme])']){
 const line=theme.split('/* End generated light sections */')[1].split('\n').find(line=>line.includes('html[data-home-mint]')&&line.includes(selector));
 assert.ok(line,selector);
}
assert.match(base,/#ajr-menu-content\{background:#f4faf7;color:#112923/);
assert.match(base,/body\.adhkar-reading #toast:not\(\.update-status\)\{[^}]*bottom:auto/);
const chat=theme.split('body.support-conversation-open #support-root.support-chat-shell[data-support-grouped]{')[1].split('}')[0];
assert.ok(chat.includes('top:0;height:calc(var(--support-chat-height,100dvh) + var(--support-chat-top,0px))'));
assert.ok(chat.includes('padding-top:calc(var(--support-chat-top,0px) + max('));
const layers=theme.split('/* End generated light sections */')[0];
for(const file of ['knowledge.css','umrah.css','css/learning-cabinets.css','css/allah-names.css','css/adhkar-hub.css','quran-player.css','css/radio-preview.css','qibla.css','css/support.css','css/staff-cabinet.css','css/arabic-alphabet.css','css/reading-check.css']){
 assert.ok(layers.includes('/* '+file+' */'),file);
}
for(const line of layers.split('\n').filter(l=>l.includes('{')&&!l.startsWith('@')))assert.match(line,/data-home-mint/);
assert.doesNotMatch(layers,/tajweed-|mushaf-color|data-font-page|\.rs-panorama|\.home-scene|\.weather-/);
for(const [base,light] of [['dark','light'],['night','paper']]){
 const saved={theme:base,size:28};
 settings.homeTheme='mint';
 assert.equal(readingTheme(saved,light),light);
 const mint=readingOptions(saved,{theme:light,size:32});
 assert.equal(mint.theme,base);
 settings.homeTheme='classic';
 assert.equal(readingTheme(mint,light),base);
 const classic=readingOptions(mint,{theme:base,size:34});
 settings.homeTheme='mint';
 assert.equal(readingTheme(classic,light),light);
 const night=readingOptions(classic,{theme:base,size:34});
 assert.equal(readingTheme(night,light),base);
 assert.equal(night.size,34);
}
const w=new Window({url:'https://fixture.invalid/#knowledge?view=faith'});
const container=w.document.body;
const source=read('js/knowledge.js');
const code=source.slice(source.indexOf('const faithGroups='),source.indexOf('function showKnowledgeAccessStatus'));
vm.runInNewContext(code+';showFaithFoundations(container)',{container,uiLeaf:(k,d)=>ru[k]||d,stopKnowledgeLanguage(){},watchPracticeUi(){}});
assert.deepEqual(Array.from(container.querySelectorAll('.faith-group'),g=>g.querySelectorAll('li').length),[5,6]);
for(const item of container.querySelectorAll('.faith-group li'))for(const tag of ['h3','p'])assert.ok(item.querySelector(tag)?.textContent.trim());
assert.ok(container.querySelector('.faith-source[href="https://sunnah.com/muslim:8a"]'));
assert.ok(theme.includes('.knowledge-card:not(.knowledge-card-coming) .knowledge-action>span{font-size:inherit;line-height:inherit}')&&base.includes('.knowledge-action{grid-area:arrow;font-size:0')&&base.includes('.knowledge-card:first-child .knowledge-action{font-size:13px'),'Translated action follows its parent in list rows and the hero');
assert.ok(theme.includes('body:not(.reduce-motion):not(.no-transitions) #app .ajr-menu-entry [data-referral-duration] strong')&&theme.includes('animation:ajr-light-reveal')&&!theme.split('@keyframes ajr-light-reveal')[1].split('}}')[0].includes('color:'),'Reveal the actual duration without overriding the theme color');
assert.ok(theme.includes('.ajr-menu-entry [data-referral-duration] strong{color:#006651}')&&base.includes('background:#006651;color:#fff;border-color:#006651'),'Keep the invitation button color during and after ajr-time-reveal');
assert.ok(theme.includes('.reciter-top-tab:not([aria-current=page]){border-color:#d6e5df;background:#fff}'),'Keep both ranking cards equally framed');
assert.ok(theme.includes('.reciter-top-personal{color:#885016}')&&theme.includes('.reciter-top-global{color:#345c89;'),'Distinguish personal and global rankings');
assert.ok(theme.includes('body:is(.menu-page,.adhkar-hub-open) .workspace{padding-top:calc(var(--salah-safe-top,0px) + 24px)}'));
assert.ok(theme.includes('.knowledge-page > .knowledge-head,\n html[data-home-mint] #app .mint-section{padding-top:24px}'));
assert.ok(theme.includes('.mint-bar .quran-heading-tools{margin-block:-7px}')&&base.includes('width:44px;height:44px;min-height:44px'),'Keep Quran controls centred on the heading');
assert.ok(read('js/app.js').includes("settingsIcon('stories')")&&base.includes('.menu-video-stories .settings-icon{display:block}')&&base.includes('.video-story-menu-icon{display:none}'),'Light Video news uses a regular menu icon');
assert.ok(theme.includes('body.about-screen #atmosphere{visibility:hidden}'),'Keep inline atmosphere behind the light About page hidden');
assert.ok(theme.includes('body.about-screen .about-page .about-app{padding-bottom:20px}')&&theme.includes('body.about-screen .about-page .about-social-links{margin-top:12px}'),'Leave space around About actions');
assert.ok(theme.includes('body.about-screen .about-page .about-social-link{\n  border-radius:16px;'),'Round the light About action');
assert.match(theme,/\[data-owner-view="home"\],\[data-owner-view="users"\]\)>\.admin-intro\.owner-workspace\{\s*background:transparent;border:0;box-shadow:none/,'Remove only the outer owner panel');
for(const medal of ['gold','silver','bronze'])assert.ok(theme.includes(':is(.competition-card,.rank-podium-card).rank-medal-'+medal+' img.reciter-portrait{border-color:'),'Keep the light podium accent on the portrait border only');
// Test the cascade on real base styles as well as the generated colour layer.
{
 const view=new Window({width:393,height:852}),d=view.document;
 const sheet=d.createElement('style');
 sheet.textContent=['style.css','quran.css','css/radio-preview.css','css/video-stories.css',
  'reminders.css','daily-dua.css','css/staff-cabinet.css','css/home-theme.css'].map(read).join('\n');
 d.head.append(sheet);
 const markup=`<main id="app">
  <section class="daily-dua-shell">${duaThemeGrid(JSON.parse(read("data/daily-dua.json")))}</section>
  <details class="lesson-passage" open><summary class="passage-toggle"><span>Lesson</span></summary></details>
  <div class="rank-privacy-bar"><input role="switch" type="checkbox"></div>
  <label class="reminder-switch"><input type="checkbox"><span></span></label>
  <div class="radio-station">
   <div class="rb-audience"><svg></svg></div>
   <div class="rs-list"><button class="is-next"><i class="rs-play"></i></button></div>
   <div class="rb-listener-alerts"><label class="rb-alerts"><input type="checkbox"></label></div>
   <div class="rs-controls"><button data-auto aria-checked="false"><i></i></button></div>
  </div>
  <label class="staff-push-switch"><input type="checkbox"></label>
  <div class="video-story-engagement story-reply-open"><form><button></button></form><button data-share-send></button></div>
 </main>`;
 d.body.innerHTML=markup;
 const find=s=>d.querySelector(s),style=s=>view.getComputedStyle(find(s));
 const tracks=['.rank-privacy-bar input','.reminder-switch span','.rb-alerts input','.rs-controls i','.staff-push-switch input'];
 const snapshot=()=>[...tracks,'.dua-theme-card','.dua-theme-card strong','.dua-theme-card small','.lesson-passage','.rs-play','.rb-audience svg','form button','[data-share-send]'].map(s=>[
  style(s).backgroundColor,style(s).color,style(s).getPropertyValue('stroke'),style(s).backgroundImage]);
 const classic=snapshot();
 d.documentElement.setAttribute('data-home-mint','');
 d.body.innerHTML=markup;
 const cards=d.querySelectorAll('.dua-theme-card');
 assert.equal(cards.length,11);
 for(const card of cards){
  const css=el=>view.getComputedStyle(el);
  assert.equal(css(card).backgroundColor,'#f1f7f5',card.dataset.duaTheme);
  assert.equal(css(card.querySelector('strong')).color,'#132a24');
  assert.equal(css(card.querySelector('small')).color,'#47645c');
 }
 assert.equal(style('.lesson-passage').backgroundColor,'#f1f7f5');
 assert.equal(style('.passage-toggle span').color,'#132a24');
 assert.equal(style('.rb-audience svg').getPropertyValue('stroke'),'#006651');
 for(const s of ['.rs-play','form button','[data-share-send]']){
  assert.equal(style(s).color,'#fff',s);
  assert.equal(style(s).backgroundColor,'#006651',s);
 }
 for(const checked of [false,true,false]){
  d.body.innerHTML=checked?markup.replaceAll('type="checkbox"','type="checkbox" checked'):markup;
  find('[data-auto]').setAttribute('aria-checked',String(checked));
  for(const s of tracks)assert.equal(style(s).backgroundColor,checked?'#006651':'#607770',s);
  assert.ok(style('.staff-push-switch input').backgroundImage.includes(checked?'25px':'10px'));
 }
 // Happy DOM does not paint pseudo-elements. Check the actual light override group.
 const overrides=theme.slice(theme.indexOf('/* Mint surfaces with legacy'));
 const thumb=overrides.split('background:#fff;box-shadow:none')[0].split('}').pop();
 for(const s of ['.reminder-switch input+span:after','.rank-privacy-bar input[role=switch]::before',
  '.rb-listener-alerts .rb-alerts input:before','.rs-controls [data-auto] i:before'])assert.ok(thumb.includes(s),s);
 assert.ok(overrides.includes('.rb-head strong:before{background:#08775d;box-shadow:none}'));
 d.documentElement.removeAttribute('data-home-mint');
 d.body.innerHTML=markup;
 assert.deepEqual(snapshot(),classic);
 await view.happyDOM.close();
}
// Keep the full cascade. Older components still use fallback colours in var().
{
 // WebKit exposes a separate track and value. Firefox uses the element as the track.
 for(const selector of ['.award-refill-chip progress','.names-progress','.app-download-copy progress']){
  const rule=':where(html[data-home-mint]) '+selector;
  for(const [suffix,colour] of [['','#cfe7df'],['::-webkit-progress-bar','#cfe7df'],['::-webkit-progress-value','#08775d'],['::-moz-progress-bar','#08775d']]){
   const line=theme.split('\n').find(row=>row.startsWith(rule+suffix+'{'));
   assert.ok(line?.includes('background:'+colour),selector+suffix+' needs '+colour);
  }
 }
 const css=[...read('index.html').matchAll(/href="\.\/([^"]+\.css)"/g)].map(x=>read(x[1])).join('\n').replaceAll('@media(','@media (');
 const markup=`<div class="workspace"><main id="app">
  <div id="account-awards">
   <button class="award-streak-head"><img class="series-switch-arrow"></button>
   <button class="award-heading-switch"><img></button>
   <span class="award-refill-chip"><progress value="3" max="7"></progress></span>
  </div>
  <section class="app-bootstrap"><button class="app-bootstrap__retry">Retry</button></section>
  <div class="settings-save"><button class="button"><svg class="settings-icon"></svg></button></div>
  <div class="wallpaper-picker-tile"><button class="wallpaper-picker-face">Wallpaper</button>
   <details class="landmark-cities" id="wallpaper-picker"><summary>City</summary></details></div>
  <div class="background-mode-buttons" id="background-mode">
   <button aria-pressed="false">Day</button><button aria-pressed="true">Night</button></div>
  <section class="names-page"><a class="names-source">Source</a></section>
  <div class="owner-activity-card"></div><div class="owner-geo-tabs"><button aria-pressed="true"></button></div>
  <div class="salah-emoji-panel"></div><button class="competition-score-mode"></button>
  <div class="qibla-map-panel"><div class="qibla-map-toolbar"><button aria-pressed="true"></button></div>
   <div class="qibla-map-places"><button></button></div><p class="qibla-map-3d-note"></p></div>
  <section id="support-root" class="support-chat-shell"><div class="support-reply-video-draft"><button class="text-button">Cancel</button></div></section>
 </main></div>
 <div id="quran-global-player" class="is-expanded"><div class="quran-player-extras"><fieldset id="quran-nature-options">
  <label class="quran-nature-volume"><output></output></label></fieldset></div></div>
 <aside class="quran-broadcast-overlay is-audio"><section class="quran-broadcast-dialog"><div class="quran-broadcast-screen">
  <div class="quran-live-audio"><small data-audio-status></small></div></div></section></aside>
 <dialog id="modal" open><div class="video-stories"><button class="story-series"></button>
  <section class="video-story-player"><header class="video-story-player-head"><button class="video-story-rate"></button></header>
   <div class="video-story-engagement story-reply-open"><div class="video-story-actions"><button data-story-action="comment"></button></div>
    <section class="video-story-responses"><ul class="video-story-comments"><li>Text</li></ul><form><textarea></textarea><button></button></form></section>
   </div></section></div></dialog>`;
 const checks=[
  ['.award-refill-chip progress','#cfe7df'],
  ['.app-bootstrap__retry','#006651','#fff'],['.settings-save .settings-icon',null,'#fff'],
  ['.wallpaper-picker-tile','#f1f7f5'],['.wallpaper-picker-face',null,'#005943'],['#wallpaper-picker summary',null,'#005943'],
  ['#background-mode [aria-pressed=false]','#f1f7f5','#264c40'],['#background-mode [aria-pressed=true]','#d9f4e9','#005943'],
  ['.names-source',null,'#00634e'],['.owner-activity-card','#f1f7f5'],['.owner-geo-tabs button','#d9f4e9'],
  ['.salah-emoji-panel','#f1f7f5'],['.competition-score-mode','#f1f7f5'],
  ['.qibla-map-toolbar button','#006651','#fff'],['.qibla-map-places button','#edf7f3','#005943'],
  ['.qibla-map-3d-note',null,'#47645c'],['.support-reply-video-draft','#edf7f3','#132a24'],
  ['.support-reply-video-draft button',null,'#005943'],['.quran-broadcast-dialog','#fff','#112923'],
  ['.quran-broadcast-screen','#edf7f3'],['[data-audio-status]',null,'#47645c'],
  ['#quran-nature-options','#f1f7f5'],['.quran-nature-volume output',null,'#00634e'],
  ['.story-series','#edf7f3'],['.video-story-rate',null,'#fff'],['.video-story-actions','#f6fcf9'],
  ['.video-story-responses','#fff','#112923'],['.video-story-comments li','#edf7f3','#132a24'],
  ['.video-story-responses form button','#006651','#fff']
 ];
 for(const [width,height]of [[320,640],[393,852],[440,956]]){
  const view=new Window({width,height}),d=view.document,sheet=d.createElement('style');
  sheet.textContent=css;d.head.append(sheet);
  const snapshot=()=>{
   d.body.innerHTML=markup;
   return checks.map(([selector])=>{
    const c=view.getComputedStyle(d.querySelector(selector));return [c.backgroundColor,c.color];
   });
  };
  const classic=snapshot();
  d.documentElement.setAttribute('data-home-mint','');
  const mint=snapshot();
  for(const arrow of ['.series-switch-arrow','.award-heading-switch img']){
   assert.equal(view.getComputedStyle(d.querySelector(arrow)).filter,'none',width+' '+arrow);
  }
  checks.forEach(([selector,bg,fg],i)=>{
   if(bg)assert.equal(mint[i][0],bg,width+' background '+selector);
   if(fg)assert.equal(mint[i][1],fg,width+' foreground '+selector);
  });
  d.documentElement.removeAttribute('data-home-mint');
  assert.deepEqual(snapshot(),classic);
  await view.happyDOM.close();
 }
 console.log('PASS',checks.length,'light-theme controls at 320, 393 and 440 pixels and classic rollback');
}
await w.happyDOM.close();
console.log('PASS: light sections in sync, reading choices isolated, five and six pillars with source.');

