import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {collectMobileLicenses,saveMobileLicenseReport} from './collect-licenses.mjs';
import {excludeFromWebBundle} from './build-web-update.mjs';

const here=path.dirname(fileURLToPath(import.meta.url));
const mobileRoot=path.resolve(here,'..');
const source=path.resolve(mobileRoot,'../dist');
const target=path.resolve(mobileRoot,'www');
const runtime=path.join(mobileRoot,'node_modules/@capacitor/core/dist/index.js');

await fs.access(path.join(source,'index.html'));
await fs.access(runtime);
// Validate notices before replacing the previous generated web bundle.
const licenseEvidence=await collectMobileLicenses(mobileRoot);
const platformNotices=await Promise.all(['Apache-2.0.txt','Cordova-NOTICE.txt'].map(async name=>({name,bytes:await fs.readFile(path.join(mobileRoot,'licenses',name))})));
await fs.rm(target,{recursive:true,force:true});
await fs.mkdir(target,{recursive:true});
await fs.cp(source,target,{recursive:true,force:true,filter:src=>!excludeFromWebBundle(path.relative(source,src).split(path.sep).join('/'))});

await fs.mkdir(path.join(target,'js/vendor'),{recursive:true});
await fs.copyFile(runtime,path.join(target,'js/vendor/capacitor-core.js'));
await fs.copyFile(path.join(mobileRoot,'native/native-entry.js'),path.join(target,'js/native-entry.js'));
await fs.copyFile(path.join(mobileRoot,'native/native-startup-recovery.js'),path.join(target,'js/native-startup-recovery.js'));
await fs.copyFile(
  path.join(mobileRoot,'node_modules/@capacitor/core/LICENSE'),
  path.join(target,'js/vendor/capacitor-LICENSE.txt')
);

await fs.mkdir(path.join(target,'third-party'),{recursive:true});
await fs.writeFile(path.join(target,'third-party/Capacitor-NOTICES.txt'),licenseEvidence.nativeNotices);
await fs.mkdir(path.join(target,'third-party/native'),{recursive:true});
for(const notice of platformNotices)await fs.writeFile(path.join(target,'third-party/native',notice.name),notice.bytes);
await saveMobileLicenseReport(mobileRoot,licenseEvidence);

const entry='<script type="module" src="./js/app.js"></script>';
// Only native shells omit the presenter clips. Keep the web app same-origin.
const voiceRoot='https://skodytunez-maker.github.io/salah/assets/radio-host/';
for (const moduleName of ['radio-host','radio-station','quran-minute']){
 const modulePath=path.join(target,'js',moduleName+'.js');
 const source=await fs.readFile(modulePath,'utf8');
 const relative='./assets/radio-host/';
 if(source.split(relative).length!==2)throw Error('Missing or ambiguous radio voice path: '+moduleName);
 await fs.writeFile(modulePath,source.replace(relative,voiceRoot));
}
const html=await fs.readFile(path.join(target,'index.html'),'utf8');
if(!html.includes(entry))throw new Error('Unknown SALAH entry point: refusing to create an unregistered native bridge.');
await fs.writeFile(
  path.join(target,'index.html'),
  html.replace('media-src ','media-src '+voiceRoot+' ').replace(entry,'<script type="module" src="./js/native-entry.js"></script>')
);

console.log('SALAH native bundle copied to mobile/www; explicit Capacitor plugin registration installed.');

