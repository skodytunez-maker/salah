import assert from 'node:assert/strict';
import {readdir,readFile,access} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {QURAN_AWARDS} from '../dist/js/quran-awards-core.js';
import {excludeFromWebBundle} from '../mobile/scripts/build-web-update.mjs';

const root=fileURLToPath(new URL('../dist/',import.meta.url));
const dir='assets/awards/';
const retired=(await readdir(path.join(root,dir))).filter(name=>excludeFromWebBundle(dir+name));
assert.equal(retired.length,8);
for(const name of retired)assert.match(name,/^(?:leader-(week|month)-v[123]|founder-gift-(open|closed)-v1)\.png$/);
for(const {artwork} of QURAN_AWARDS){
 assert.ok(artwork.startsWith(dir));
 assert.equal(excludeFromWebBundle(artwork),false,artwork);
 await access(path.join(root,artwork));
}
for(const file of await readdir(root,{recursive:true})){
 if(!/\.(?:js|mjs|css|html|json|webmanifest)$/i.test(file))continue;
 const contents=await readFile(path.join(root,file),'utf8');
 for(const name of retired)assert.ok(!contents.includes(name),file+' references '+name);
}
console.log('PASS: all current awards ship locally and no shell file references retired images.');
