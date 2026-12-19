import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import{Window}from '../tests/staff/node_modules/happy-dom/lib/index.js';
const [readerCSS,playerCSS,bar]=await Promise.all(['dist/quran.css','dist/quran-player.css','dist/js/quran-player-bar.js'].map(p=>fs.readFile(new URL('../'+p,import.meta.url),'utf8')));
const radioCSS=await fs.readFile(new URL('../dist/css/radio-preview.css',import.meta.url),'utf8');
const expression=bar.match(/^\s*panel\.innerHTML=(.*);$/m)?.[1];assert.ok(expression);
const markup=vm.runInNewContext(expression,{icon:()=>'',actionIcon:()=>'',previous:'',next:'',play:''});
for(const[width,height]of [[320,640],[360,740],[375,667],[393,852],[430,932]]){
 const w=new Window({width,height,url:'https://salah.invalid/#home'}),doc=w.document,style=doc.createElement('style');
 // Normalize optional whitespace for HappyDOM's media-rule tokenizer.
 style.textContent=(readerCSS+'\n'+playerCSS).replaceAll('@media(','@media (');doc.head.append(style);
 const active=rules=>Array.from(rules).map(r=>r.media?(w.matchMedia(r.conditionText||r.media.mediaText).matches?active(r.cssRules):''):/quran-player-dialog|quran-player-scroll-locked|has-player-window|quran-global-player|quran-now-playing|quran-playing-portrait|quran-playing-reader|quran-player-reciter|quran-playing-status|quran-player-progress|quran-global-controls|quran-output-actions/.test(r.selectorText||'')?r.cssText:'').join('\n');style.textContent=active(style.sheet.cssRules);
 const panel=doc.createElement('section');panel.id='quran-global-player';panel.className='quran-global-player is-expanded';panel.innerHTML=markup;doc.body.append(panel);
 const sheet=doc.createElement('dialog');sheet.className='quran-player-dialog';doc.body.append(sheet);sheet.append(panel);doc.documentElement.classList.add('quran-player-scroll-locked');doc.body.classList.add('has-player-window');assert.equal(w.getComputedStyle(sheet).overflowX,'hidden');assert.equal(w.getComputedStyle(sheet).overflowY,'auto','Settings keep a native interior scroll surface');assert.equal(w.getComputedStyle(sheet).overscrollBehavior,'none','The player boundary cannot show local elastic backing');assert.equal(w.getComputedStyle(sheet).transform,'none','Dismiss tracking never shifts the entire frame');assert.equal(w.getComputedStyle(doc.documentElement).overscrollBehavior,'none');assert.equal(w.getComputedStyle(doc.body).overscrollBehavior,'none');
 const now=panel.querySelector('.quran-now-playing'),computed=w.getComputedStyle(now);
 assert.equal(computed.display,'grid');assert.match(computed.gridTemplateColumns,/^minmax\(0,\s*1fr\)$/,width+'px: the reader stylesheet must not inject mini-player columns');assert.equal(computed.justifyItems,'center');
 for(const[selector,row]of [['.quran-playing-portrait','1'],['strong','2']]){const item=w.getComputedStyle(now.querySelector(selector));assert.equal(item.gridColumn,'1',width+'px '+selector+' stays in the same full-width column');assert.equal(item.gridRow,row,width+'px '+selector+' remains below the previous element');}
 const picker=panel.querySelector('.quran-player-reciter'),status=panel.querySelector('.quran-playing-status');
 assert.equal(w.getComputedStyle(picker).gridRow,'3');assert.equal(w.getComputedStyle(picker).gridColumn,'1');assert.equal(w.getComputedStyle(picker).justifySelf,'center');assert.equal(w.getComputedStyle(status).gridRow,'4');assert.equal(w.getComputedStyle(status).textAlign,'center');
 assert.equal(picker.querySelector('select').getAttribute('aria-label'),'Сменить чтеца');assert.equal(picker.closest('button'),null,'The native name picker is never nested inside the open-player button');assert.equal(picker.querySelector('svg'),null,'The selected design has no arrow');
 assert.equal(w.getComputedStyle(panel.querySelector('.quran-player-progress')).gridRow,'5');assert.equal(w.getComputedStyle(panel.querySelector('.quran-global-controls')).gridRow,'6');assert.equal(w.getComputedStyle(panel.querySelector('.quran-output-actions')).gridRow,'8');
 for(const button of panel.querySelectorAll('.quran-output-actions button'))assert.ok(button.getAttribute('aria-label'),'Each icon has an accessible name');
 const approvedRows=w.getComputedStyle(panel).gridTemplateRows,approvedReaderColor=w.getComputedStyle(picker.querySelector('.quran-playing-reader')).color;
 for(const nature of ['rain','wind','fire','forest','ocean']){const before=w.getComputedStyle(panel).getPropertyValue('--quran-nature-art');panel.dataset.nature=nature;assert.equal(w.getComputedStyle(panel).getPropertyValue('--quran-nature-art'),before,'A selected mode cannot expose an undecoded replacement');panel.dataset.naturePhoto=nature;const themed=w.getComputedStyle(panel);assert.ok(themed.getPropertyValue('--quran-nature-art').includes('/'+nature+'.jpg'),'Each committed decoded mode resolves its same approved real scene');assert.equal(themed.backgroundPosition,nature==='fire'?'70% center':'center center','Each decoded photo keeps its approved crop');assert.equal(themed.gridTemplateRows,approvedRows,'A backdrop must not move player rows');assert.equal(w.getComputedStyle(picker.querySelector('.quran-playing-reader')).color,approvedReaderColor,'The approved gold reader name stays the same');}
 const motion=doc.createElement('div');motion.className='quran-nature-motion';motion.setAttribute('data-ready','');motion.innerHTML='<video class="quran-nature-video-slot" data-kind="fire" data-layer="front" data-visible></video><video class="quran-nature-video-slot" data-kind="rain" data-layer="incoming"></video>';panel.prepend(motion);
 const front=motion.children[0],incoming=motion.children[1];assert.equal(w.getComputedStyle(motion).position,'absolute','Two video buffers cannot participate in the player grid');assert.equal(w.getComputedStyle(panel).gridTemplateRows,approvedRows);assert.equal(w.getComputedStyle(front).opacity,'1');assert.equal(w.getComputedStyle(incoming).opacity,'0','Incoming video stays transparent until its frame is ready');assert.equal(w.getComputedStyle(front).objectPosition,'70% center','Fire retains the approved hearth crop');assert.equal(w.getComputedStyle(incoming).objectPosition,'center');incoming.setAttribute('data-visible','');assert.equal(w.getComputedStyle(incoming).opacity,'1');assert.ok(Number(w.getComputedStyle(incoming).zIndex)>Number(w.getComputedStyle(front).zIndex),'The ready incoming frame covers the outgoing frame');assert.equal(w.getComputedStyle(picker.querySelector('.quran-playing-reader')).color,approvedReaderColor);
 panel.classList.remove('is-expanded');
 const rightButtons=[...panel.querySelectorAll('.quran-global-controls button')].filter(n=>w.getComputedStyle(n).display!=='none');
 assert.equal(rightButtons.length,2,'Only playback and dismiss sit beside the title at '+width);
 assert.ok(rightButtons[0].hasAttribute('data-toggle')&&rightButtons[1].hasAttribute('data-dismiss-player'));
 assert.notEqual(w.getComputedStyle(now).display,'none','Title opens the full player');
 assert.equal(w.getComputedStyle(motion).display,'none');assert.ok(!w.getComputedStyle(panel).backgroundImage.includes('player-nature-493'),'A nature scene never replaces the compact player background');assert.match(w.getComputedStyle(now).gridTemplateColumns,/34px\s+minmax\(0,\s*1fr\)/,'The compact portrait/title layout still uses its own columns');
 doc.body.append(panel);sheet.remove();doc.body.className='home-page';
 const extra=doc.createElement('style');extra.textContent=radioCSS.replaceAll('@media(','@media (');doc.head.append(extra);
 const radio=doc.createElement('section');radio.id='radio-home-player';radio.className='quran-global-player';doc.body.append(radio);
 const a=w.getComputedStyle(panel),b=w.getComputedStyle(radio);
 for(const key of ['minHeight','width','maxWidth','paddingLeft','paddingTop','bottom','position','borderRadius','gridTemplateColumns','gap']){
  assert.equal(b[key],a[key],width+'px: radio and personal dock share '+key);
 }
 assert.equal(b.minHeight,'68px');assert.equal(b.maxWidth,'350px');
 await w.happyDOM.close();
}
console.log('PASS: real player markup with both reader/player stylesheets keeps portrait/title and separate reader/status rows in one centred column across phone viewports; compact columns remain independent. CSS cascade check only, no pixel-layout claim.');
