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
const layers=read('css/home-theme.css').split('/* End generated light sections */')[0];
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
await w.happyDOM.close();
console.log('PASS: light sections in sync, reading choices isolated, five and six pillars with source.');

