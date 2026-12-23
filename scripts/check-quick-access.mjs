import assert from 'node:assert/strict';
import {RECITERS,reciterInfo} from '../dist/js/quran-reciters.js';
import {configureNameLanguage} from '../dist/js/reciter-labels.js';
import {quickAccess} from '../dist/js/quick-access.js';
const snapshot=RECITERS.map(r=>[r,r.name,r.server]);
assert.equal(quickAccess('en'),'');
globalThis.localStorage={getItem:()=> '1'};
let lang='ru';
configureNameLanguage(()=>lang);
for(lang of ['en','ar','de','uz','az','kk','tg','ru']){
 const html=quickAccess(lang);
 assert.deepEqual([...html.matchAll(/href="([^"]+)"/g)].map(m=>m[1]),['#quran?view=reciters&filter=salah-top','#quran?view=recognize','#quran?view=reciters']);
 for(const [r,original,server] of snapshot){
  assert.equal(reciterInfo(r.id),r);
  assert.equal(r.server,server);
  assert.ok(r.aliases.includes(original.split(' · ')[0]));
  if(lang==='ru')assert.equal(r.name,original);
  else if(lang==='ar')assert.match(r.name,/^[\p{Script=Arabic} ·]+$/u);
  else if(['tg','kk'].includes(lang))assert.match(r.name,/\p{Script=Cyrillic}/u);
  else assert.doesNotMatch(r.name,/\p{Script=Cyrillic}/u);
 }
 assert.notEqual(reciterInfo('ar.alafasy').name,reciterInfo('ar.alafasycontinuous').name);
}
console.log('PASS',snapshot.length,'records × 8 languages, original identities and routes');
const {mountQuickChoice}=await import('../dist/js/quick-access.js');
const values=new Map();
globalThis.localStorage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
globalThis.document={createElement:()=>({style:{},dataset:{},append(...nodes){this.nodes=nodes}})};
const host=document.createElement();
mountQuickChoice(host,'en');
const input=host.nodes[0].nodes[0];
assert.equal(input.checked,false);
for(const checked of [true,false]){
 input.checked=checked;
 input.onchange();
 assert.equal(Boolean(quickAccess('en')),checked);
 mountQuickChoice(host,'en');
 assert.equal(host.nodes[0].nodes[0].checked,checked);
}
console.log('PASS preference opt-in, remount and reset');
