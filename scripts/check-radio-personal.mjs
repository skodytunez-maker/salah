import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
import {Window} from '../tests/staff/node_modules/happy-dom/lib/index.js';
import {mountRadioStation} from '../dist/js/radio-station.js';
import {unpackAlbum,personalAlbum} from '../dist/js/radio-personal.js';
const real=process.argv[2];
const data=real?await readFile(real):Buffer.from('test mock audio');
const blob=new Blob([data],{type:'audio/mpeg'});
if(!real)personalAlbum.size=data.length;
const crypto=real?webcrypto:{subtle:{digest:async()=>Buffer.from(personalAlbum.sha,'hex')}};
assert.equal(await unpackAlbum(new Blob([Buffer.alloc(data.length)]),webcrypto),null);
const list=await unpackAlbum(blob,crypto);
assert.equal(list.length,8);
if(real)for(const t of list){
 assert.equal(t.file.size,t.length);
 const h=new Uint8Array(await t.file.slice(0,2).arrayBuffer());
 assert.equal(h[0],255);assert.equal(h[1],251);
}
const win=new Window({url:'https://test.invalid/'}),doc=win.document;
doc.body.innerHTML='<main><div class="radio-pages"></div></main>';
Object.defineProperty(win,'crypto',{value:crypto});
const opened=[],released=[],played=[];
win.URL.createObjectURL=()=>{const src='blob:local-'+opened.length;opened.push(src);return src;};
win.URL.revokeObjectURL=s=>released.push(s);
const mount=(listener=false)=>mountRadioStation(doc.querySelector('main'),{
 listener,host:{voice:()=>'warm',stop(){}},allowed:()=>true,readClock:()=>({}),
 initial:Array.from({length:30},(_,i)=>({kind:'quran',duration:30,title:'S'+i,src:'quran-'+i})),
 createAudio:()=>({pause(){},removeAttribute(){},load(){},play(){played.push(this);this.onplaying();return Promise.resolve()}})
});
const query=s=>doc.querySelector(s),last=()=>played.at(-1),end=()=>last().onended();
function load(){
 const input=query('input[type=file]');
 Object.defineProperty(input,'files',{value:[blob],configurable:true});
 input.dispatchEvent(new win.Event('change'));
}
const user=mount(true);assert.equal(query('input[type=file]'),null);assert.equal(query('.rs-personal'),null);assert.equal(opened.length,0);user.dispose();
const app=mount();load();
for(let i=0;i<200&&!opened.length;i++)await new Promise(r=>setTimeout(r,10));
assert.equal(opened.length,8);
assert.equal(played.length,0);
assert.deepEqual([...doc.querySelectorAll('[data-include-local]:checked')].map(e=>Number(e.dataset.includeLocal)),[0,1,7]);
for(let i=0;i<8;i++){
 const btn=query('[data-audition-local="'+i+'"]');btn.click();assert.equal(last().src,opened[i]);
 assert.equal(query('[data-title]').textContent,list[i].title);
 assert.equal(btn.getAttribute('aria-pressed'),'true');end();
}
played.length=0;
query('[data-track=stream]').click();const order=[];
for(let n=0;n<34;n++){order.push(last().src);end();}
assert.deepEqual(order.filter(s=>s.startsWith('blob:')), [opened[0],opened[1],opened[7]]);
query('[data-track=stream]').click();
for(const el of doc.querySelectorAll('[data-include-local]'))if(!el.checked)el.click();
query('[data-track=stream]').click();const all=[];
for(let n=0;n<39;n++){all.push(last().src);end();}
assert.deepEqual(all.filter(s=>s.startsWith('blob:')),opened);
app.dispose();assert.deepEqual(released,opened);await win.happyDOM.abort();
console.log('PASS personal library, listener isolation, 8 auditions, 3 and 8 selections, cleanup',real?'real MP3':'fixture');
