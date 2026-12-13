import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import{Window}from '../tests/staff/node_modules/happy-dom/lib/index.js';
const html=await fs.readFile(new URL('../dist/index.html',import.meta.url),'utf8');const paths=[...html.matchAll(/<link[^>]*href="(\.\/[^"?]+\.css)"[^>]*>/g)].map(m=>m[1]);const styles=(await Promise.all(paths.map(p=>fs.readFile(new URL('../dist/'+p.slice(2),import.meta.url),'utf8')))).join('\n');
const baselineStyles=styles.replace(/\/\* Ordinary phone reader[^]*?\n\}\n/,'');
function active(win,rules){return Array.from(rules).map(r=>r.type===4?(r.conditionText.split(',').some(q=>win.matchMedia(q.trim()).matches)?active(win,r.cssRules):''):r.type===12?active(win,r.cssRules):r.cssText).join('\n');}
function px(value,left,right){const expression=value.replace(/var\(--salah-safe-left(?:,\s*0px)?\)/g,String(left)).replace(/var\(--salah-safe-right(?:,\s*0px)?\)/g,String(right)).replaceAll('px','').replace(/\b(max|min)\(/g,'Math.$1(');assert.match(expression.replace(/Math\.(?:max|min)/g,''),/^[\d\s+\-*/().,]+$/);return Function('return ('+expression+')')();}
for(const[width,height,left,right]of [[390,844,0,0],[375,667,0,0],[568,320,44,0],[768,1024,0,0]])for(const mode of ['reader','library','mushaf']){
 const w=new Window({width,height}),d=w.document;d.body.className='quran-focus'+(mode==='mushaf'?' mushaf-reading':'');d.documentElement.style.setProperty('--salah-safe-left',left+'px');d.documentElement.style.setProperty('--salah-safe-right',right+'px');d.body.innerHTML='<div class="workspace"><main id="app">'+(mode==='reader'?'<section class="quran-reader"><div class="quran-reader-top">Toolbar</div><div class="quran-arabic" lang="ar">بِسْمِ اللَّهِ</div></section>':mode==='library'?'<section class="quran-library">Library</section>':'<section class="mushaf-shell"><div class="mushaf-paper">Mushaf</div></section>')+'</main></div>';
 const el=d.createElement('style');el.textContent=styles.replaceAll('@media(','@media (');d.head.append(el);el.textContent=active(w,el.sheet.cssRules);const workspace=w.getComputedStyle(d.querySelector('.workspace'));const actual=[px(workspace.paddingLeft,left,right),px(workspace.paddingRight,left,right)];
 if(mode==='reader'&&width<=600){assert.deepEqual(actual,[left,right],'Phone reader removes only the outer gutter while respecting physical safe insets');const inner=w.getComputedStyle(d.querySelector('.quran-reader'));assert.equal(inner.paddingLeft,'12px');assert.equal(inner.paddingRight,'12px');assert.equal(inner.getPropertyValue('--quran-arabic-size'),'34px');assert.equal(d.querySelector('.quran-arabic').textContent,'بِسْمِ اللَّهِ');}
 else if(mode==='mushaf')assert.deepEqual(actual,[0,0],'Printed/Unicode Mushaf keeps its existing edge-to-edge frame');
 else{el.textContent=baselineStyles.replaceAll('@media(','@media (');el.textContent=active(w,el.sheet.cssRules);const old=w.getComputedStyle(d.querySelector('.workspace'));assert.deepEqual(actual,[px(old.paddingLeft,left,right),px(old.paddingRight,left,right)],'Library and tablet reader keep the actual preceding cascade,including fixture limitations of max()/env()');}
 if(mode==='reader'){
  d.querySelector('.quran-reader').insertAdjacentHTML('beforeend','<article class="quran-verse"><div class="quran-verse-meta">2:1</div><p class="quran-transliteration">Алиф лам мим</p><div class="quran-verse-actions"><button>☆</button><details class="quran-verse-more"><summary>…</summary></details></div></article>');
  const css=selector=>w.getComputedStyle(d.querySelector(selector));
  if(width<=600){
   assert.equal(css('.quran-verse').display,'grid');
   assert.equal(css('.quran-transliteration').marginTop,'0px');
   for(const selector of ['button','summary']){
    assert.equal(css(selector).width,'44px');assert.equal(css(selector).height,'44px');
   }
  }else assert.notEqual(css('.quran-verse').display,'grid');
 }
 await w.happyDOM.close();
}
console.log('PASS: actual ordered CSS widens only ordinary phone reader;12px internal text gutter,sensor insets,tablet/library/Mushaf,Arabic bytes/font sizing and toolbar retained. Media/supports are flattened in a controlled DOM;not a Safari/phone layout claim.');
