import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { RECITERS } from '../dist/js/quran-reciters.js';
import { reciterProfile } from '../dist/js/quran-reciter-profiles.js';

const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8');
const notes=await read('docs/reciter-profiles.md');
const people=RECITERS.filter(r=>!r.variantOf);
const get=(short,lang='ru')=>reciterProfile({id:'ar.'+short},lang);
for(const r of RECITERS){
  const ru=reciterProfile(r,'ru-RU');
  assert.ok(ru?.bio && ru.bio.length<=170,r.id);
  if(r.variantOf)assert.deepEqual(ru,reciterProfile({id:r.variantOf}));
  else assert.ok(notes.includes('['+r.id.slice(3)+'](https://'),r.id);
  for(const lang of ['en','ar','de','uz','az','kk','tg']){
    const info=reciterProfile(r,lang);
    assert.ok(info.bio && info.bioLang===lang && info.bio.length<=170,r.id+' '+lang);
    const script=lang==='ar'?/\p{Script=Arabic}/u:['tg','kk'].includes(lang)?/\p{Script=Cyrillic}/u:/\p{Script=Latin}/u;
    assert.match(info.bio,script,r.id+' '+lang);
    if(lang!=='en')assert.notEqual(info.bio,reciterProfile(r,'en').bio);
    if(ru.imam){
      assert.match(info.imam.title,script);
      assert.match(info.imam.mosque,script);
      assert.match(info.imam.location,script);
      if(lang!=='en')assert.notEqual(info.imam.mosque,reciterProfile(r,'en').imam.mosque);
    }else assert.equal(info.imam,null);
  }
}
assert.equal(get('unknown'),null);
assert.deepEqual(get('nabilalrifai','xx'),get('nabilalrifai','en'));
assert.equal(get('nabilalrifai','uz-UZ').imam.location,'Jidda, Saudiya Arabistoni');
assert.equal(get('nabilalrifai','ar-SA').imam.location,'جدة، السعودية');
assert.equal(get('salahalbudair','de-DE').imam.mosque,'Prophetenmoschee');
assert.equal(get('nabilalrifai').imam.location,'Джидда, Саудовская Аравия');
assert.equal(get('nabilalrifai').imam.mosque,'Мечеть Аль-Фарид');
assert.equal(get('mahermuaiqly').imam.mosque,'Мечеть аль-Харам');
assert.equal(get('abdullahalqarafi','ar').imam.mosque,'المسجد النبوي');
for(const id of ['saudalshuraim','ahmadtalib','abdullahkhayyat','abdulrahmanalsuwayid','haithamaljadani','obaidamuafaq'])assert.equal(get(id).imam,null);
const selected=people.map(r=>reciterProfile(r).imam).filter(Boolean);
assert.equal(selected.length,21);
assert.equal(new Set(selected.map(i=>i.location)).size,8);
const css=await read('dist/quran.css');
assert.doesNotMatch(css.match(/\.reciter-topnav\{([^}]+)\}/)[1],/background|border|sticky/);
assert.match(css,/\.reciter-back-catalog\{[^}]*min-height:44px/);
assert.match(css,/@media\(max-width:349px\)\{\s*\.reciter-profile\{grid-template-columns:minmax\(0,1fr\)/);
assert.match(css,/\[dir="rtl"\] \.reciter-back-catalog \.action-icon-back\{transform:scaleX\(-1\)/);
const sw=await read('dist/sw.js');
const assets=JSON.parse(sw.match(/const ASSETS=(\[[^\r\n]+\]);/)[1]);
assert.ok(assets.includes('./js/quran-reciter-profiles.js'));
console.log('PASS',people.length,'profiles,',selected.length,'confirmed appointments, variants, all eight languages, narrow screens, references and cache list');
