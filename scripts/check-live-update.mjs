import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {inflateRawSync} from 'node:zlib';
import {packZip,crc32,buildWebUpdate,excludeFromWebBundle} from '../mobile/scripts/build-web-update.mjs';
// The editorial inputs are compiled into i18n-runtime. Keep shell cache
// dependencies, the separate owner UI and all eight generated languages.
for(const lang of ['ru','en','ar','de','uz','kk','tg','az']){
 for(const folder of ['i18n','i18n-runtime']){
  const name='js/'+folder+'/'+lang+'.js';
  assert(!excludeFromWebBundle(name));
  await fs.access(new URL('../dist/'+name,import.meta.url));
 }
}
assert(!excludeFromWebBundle('js/i18n/owner/ru.js'));
assert(excludeFromWebBundle('js/i18n-source-catalogues.js'));
assert(excludeFromWebBundle('js/i18n/quran/index.js'));
assert(excludeFromWebBundle('js/i18n/quran/ru.js'));
const dist=new URL('../dist/',import.meta.url);
for(const entry of await fs.readdir(new URL('js/',dist),{recursive:true})){
 const name='js/'+entry.replaceAll('\\','/');
 if(!name.endsWith('.js')||excludeFromWebBundle(name))continue;
 const contents=await fs.readFile(new URL(name,dist),'utf8');
 for(const [,ref] of contents.matchAll(/['"]((?:\.\.?\/)+[^'"]*?i18n(?:\/|-source-catalogues)[^'"]*?\.js)['"]/g)){
  assert(!excludeFromWebBundle(path.posix.join(path.posix.dirname(name),ref)),name+' imports '+ref);
 }
}
for(const [,ref] of (await fs.readFile(new URL('sw.js',dist),'utf8')).matchAll(/"\.\/(js\/i18n[^"]+\.js)"/g))assert(!excludeFromWebBundle(ref),ref);
const fixture=[{name:'index.html',bytes:Buffer.from('SALAH')},{name:'js/app.js',bytes:Buffer.from('console.log("سلام")')}];
const zip=packZip(fixture);let offset=0;
for(const file of fixture){assert.equal(zip.readUInt32LE(offset),0x04034b50);const length=zip.readUInt16LE(offset+26),size=zip.readUInt32LE(offset+18),start=offset+30+length;assert.equal(zip.subarray(offset+30,start).toString(),file.name);assert.deepEqual(inflateRawSync(zip.subarray(start,start+size)),file.bytes);assert.equal(zip.readUInt32LE(offset+14),crc32(file.bytes));offset=start+size;}
assert.equal(zip.readUInt32LE(offset),0x02014b50);
assert.deepEqual(packZip(fixture),zip);
for(const name of ['../outside','/outside','js/../secret','x:y'])assert.throws(()=>packZip([{name,bytes:Buffer.from('x')}]));
const root=await fs.mkdtemp(path.join(os.tmpdir(),'salah-live-update-'));
try{
 const source=path.join(root,'www'),out=path.join(root,'out');
 for(const name of ['index.html','js/native-entry.js','js/app-release.js','js/app.js','js/vendor/capacitor-core.js']){await fs.mkdir(path.dirname(path.join(source,name)),{recursive:true});await fs.writeFile(path.join(source,name),'fixture');}
 const manifest=await buildWebUpdate(source,out,333),bytes=await fs.readFile(path.join(out,manifest.file));
 assert.equal(manifest.sha256,createHash('sha256').update(bytes).digest('hex'));assert.equal(manifest.bytes,bytes.length);assert.equal(manifest.minNativeVersion,332);
 await assert.rejects(buildWebUpdate(source,out,445),/Missing native startup recovery/);
 await fs.writeFile(path.join(source,'js/native-startup-recovery.js'),'fixture');
 const nativeRepair=await buildWebUpdate(source,out,445);assert.equal(nativeRepair.minNativeVersion,445,'Startup repair needs the new native bootstrap, not just downloaded web files');
 await fs.writeFile(path.join(source,'secret.jks'),'private');await assert.rejects(buildWebUpdate(source,out,334));await fs.rm(path.join(source,'secret.jks'));
 await fs.rm(path.join(source,'index.html'));await assert.rejects(buildWebUpdate(source,out,334));
} finally{await fs.rm(root,{recursive:true,force:true});}
console.log('PASS: deterministic valid ZIP, CRC and SHA integrity, native/private-file exclusion, traversal and incomplete bundle rejection.');
