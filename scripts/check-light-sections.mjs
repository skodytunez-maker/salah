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
await w.happyDOM.close();
console.log('PASS: light sections in sync, reading choices isolated, five and six pillars with source.');

