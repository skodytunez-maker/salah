// Local files and a simulated CacheStorage. Never use a real profile or the network.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {loadIndex,loadSurah} from '../dist/js/quran-data.js';
import {readingPositions,readReadingPosition} from '../dist/js/quran-reading-progress.js';
import {translateQuranUi,uiLeaf} from '../dist/js/quran-ui.js';
import {setInterfaceLanguage} from '../dist/js/i18n.js';
import {esc} from '../dist/js/ui.js';
const file=path=>readFileSync(new URL('../dist/'+path,import.meta.url));
const index=JSON.parse(file('data/quran-index.json'));
const positions=Object.fromEntries(index.surahs.map(row=>[row.number,Math.min(row.ayahs,4)]));
delete positions[1];positions[2]=130;positions[3]=999;
const raw={'quran-last-position':JSON.stringify({surah:1,ayah:3}),'quran-reading-positions':JSON.stringify(positions)};
let reads=0;
const storage={read(key){reads++;return JSON.parse(raw[key]);}};
const code=file('js/quran.js').toString();
const parts=code.slice(code.indexOf('function positionUrl'),code.indexOf('function bookmarks'))+code.slice(code.indexOf('function surahCard'),code.indexOf('function paintReciterNote'));
const {render,filter}=vm.runInNewContext(parts+';({render:regularResults,filter:surahCards})',{index,libraryTab:'surahs',uiLeaf,esc,readingPositions:i=>readingPositions(i,storage),readReadingPosition:(i,n)=>readReadingPosition(i,n,storage)});
const html=render();
assert.equal(reads,2);assert.equal((html.match(/quran-surah-row/g)||[]).length,114);
for(const [n,a] of [[1,3],[2,130],[3,1],[114,4]])assert.ok(html.includes('surah='+n+'&ayah='+a+'"'));
raw['quran-last-position']=JSON.stringify({surah:1,ayah:6});
assert.ok(filter(index.surahs.slice(0,4)).includes('surah=1&ayah=6"'));assert.equal(reads,4);
const w=new Window(),root=w.document.body;
root.innerHTML=html;
const leaves=Array.from(root.querySelectorAll('[data-quran-ui-key]'));
const before=leaves.map(n=>n.firstChild),text=root.textContent;
translateQuranUi(root);assert.equal(root.textContent,text);
assert.ok(leaves.length>=342&&leaves.every((node,i)=>node.firstChild===before[i]));
setInterfaceLanguage('ar');translateQuranUi(root);assert.notEqual(root.textContent,text);
setInterfaceLanguage('ru');translateQuranUi(root);assert.equal(root.textContent,text);
await w.happyDOM.close();
console.log('PASS one position snapshot per list, legacy fallback, validation, search refresh and stable label nodes.');

globalThis.location={href:'https://test.invalid/'};
const matches=new Map(),unavailable=new Set(['/data/quran/1.json','/data/quran-reading/2.json']);
let corrupt=false,network=0,release;
globalThis.caches={open:async()=>({
 match:async url=>{
  const path=new URL(url).pathname;
  matches.set(path,(matches.get(path)||0)+1);
  if(unavailable.has(path))return;
  if(corrupt&&path==='/data/quran/4.json')return new Response('{}');
  if(path==='/data/quran/3.json'&&matches.get(path)===1)await new Promise(r=>{release=r;});
  return new Response(file(path.slice(1)));
 },
 put:async()=>{throw Error('quota');}
})};
globalThis.window={caches};
globalThis.fetch=async url=>{
 if(url==='./data/quran-index.json')return Response.json(index);
 const path=new URL(url).pathname;
 if(!unavailable.has(path)||network>=2)throw Error('offline');
 network++;return new Response(file(path.slice(1)));
};
await loadIndex();
const first=await loadSurah(1),second=await loadSurah(2);
assert.equal(network,2);assert.ok(second.salahReading);
const pending=loadSurah(3);
await new Promise(r=>setImmediate(r));
for(let n=4;n<=11;n++)await loadSurah(n);
await loadSurah(5);
const duplicate=loadSurah(3);release();assert.equal(await pending,await duplicate);
assert.equal(matches.get('/data/quran/3.json'),1);
await loadSurah(5);assert.equal(matches.get('/data/quran/5.json'),1);
corrupt=true;await assert.rejects(loadSurah(4),/offline/);
corrupt=false;assert.equal((await loadSurah(4)).number,4);
for(let n=12;n<=114;n++)assert.equal((await loadSurah(n)).number,n);
assert.equal(first,await loadSurah(1));assert.equal(second,await loadSurah(2));
assert.equal(matches.get('/data/quran/1.json'),1);assert.equal(matches.get('/data/quran/2.json'),1);
for(let n=107;n<=114;n++){await loadSurah(n);assert.equal(matches.get('/data/quran/'+n+'.json'),1);}
await loadSurah(106);assert.equal(matches.get('/data/quran/106.json'),2);
console.log('PASS bounded offline reuse, pending load sharing, corruption rejection and retry, quota fallback for text and transcription.');
