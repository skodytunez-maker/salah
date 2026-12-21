// Compile a colour-only companion to the linked SALAH stylesheets.
// Keep the original selectors, source order, breakpoints and interaction states.
// node scripts/build-light-sections.mjs [--check]
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const read=f=>fs.readFileSync(root+f,'utf8');
const dest='css/home-theme.css',begin='/* Generated light sections */',end='/* End generated light sections */';
const files=Array.from(read('index.html').matchAll(/href="\.\/([^"]+\.css)"/g),x=>x[1]);
const separate=new Set([dest,'day-night.css','weather.css','soft-depth.css','css/conversation-themes.css']);
const protectedSurface=/mushaf-print|mushaf-reading|data-theme=night|\.owner-home-update|\.quran-ayah-card|\.color-swatch|\.color-preview|\.theme-preview|\.quran-reader\.quran-light|tajweed-|mushaf-color|mushaf-word|mushaf-rule|mushaf-ayah|mushaf-line|mushaf-font|data-font-page|data-rule=|\.quran-light|home-page|home-scene|home-landscape|home-activity|home-listening|home-radio-|home-video-|home-prayer|central-prayer|central-table|\.scene-|#atmosphere|#weather-layer|\.weather-|glass-preview|\.wallpaper-|\.background-preview|\.theme-shot|\.release-motion|\.release-new-art|\.quran-nature-|\.qr-camera-|\.qr-viewfinder|qr-camera-watermark|\.quran-broadcast-screen|\.quran-live-audio|\.rs-panorama|\.story-viewer|\.story-video|\.video-story-player|\.support-media-|\.staff-media-|\.conversation-theme-|\.mushaf-paper|\.mushaf-page|\.ayah-card-preview|\.maplibre|\.leaflet|\.app-home-|::backdrop|data-conversation-theme|data-home-mint|\.salah-update-|\.home-theme-|\.kh-video|\.kh-cover|\.quran-playing-portrait|\.award-art|\.award-medal|\.qibla-map/;
function rgb(token){
 if(token.startsWith('#')){
  let h=token.slice(1);if(h.length<=4)h=[...h].map(c=>c+c).join('');
  return [0,2,4,6].map(i=>parseInt(h.slice(i,i+2)||'ff',16));
 }
 if(token==='white')return [255,255,255,255];
 if(token==='black')return [0,0,0,255];
 const [r,g,b,a=1]=token.match(/[\d.]+/g).map(Number);
 return [r,g,b,a*255];
}
function palette(t){
 const [r,g,b,a]=rgb(t.toLowerCase());
 const warm=r>b+22&&g>b+10,red=r>g+37&&r>b+25&&!warm;
 const green=g>r+22&&b<g+16,blue=b>r+35&&b>g+6;
 const ink=red?'#a1283a':warm||green?'#00634e':blue&&b>160?'#345c89':a<205||r<207&&r>110?'#47645c':'#132a24';
 const wash=red?'#ffecef':warm||green?'#ddf5eb':blue&&b>160?'#e7f2fe':r<23&&a>180?'#fff':'#f1f7f5';
 return {ink,wash,edge:red?'#e9b9be':warm||green?'#9bd4c1':'#d6e5df'};
}
const literal=/#(?:[a-f0-9]{8}|[a-f0-9]{6}|[a-f0-9]{4}|[a-f0-9]{3})\b|rgba?\(\s*[\d.]+[,\s]+[\d.]+[,\s]+[\d.]+(?:\s*[,/]\s*[\d.]+)?\s*\)|\b(?:white|black)\b/ig;
function colors(body,sel){
 const result=new Map();
 for(const declaration of body.split(';')){
  const i=declaration.indexOf(':');if(i<1)continue;
  const key=declaration.slice(0,i).trim(),raw=declaration.slice(i+1).trim();
  if(!/^(?:color|background(?:-color|-image)?|border(?:-(?:top|right|left|bottom|inline|block)(?:-start|-end)?)?(?:-color)?|outline|accent-color|caret-color|box-shadow|text-shadow|text-decoration-color)$/.test(key))continue;
  if(/url\(|var\(|transparent$|!important.*!important/.test(raw))continue;
  if(key.startsWith('background') && /(?:background-image|background-size|background-repeat)\s*:\s*[^;]*url\(/.test(body))continue;
  const tokens=raw.match(literal);if(!tokens)continue;
  const p=palette(tokens[0]),important=raw.includes('!important')?'!important':'';
  const add=(name,value)=>result.set(name,value+important);
  if(key==='color')add(key,p.ink);
  else if(key.startsWith('background')){
   if(/(?:overlay|scrim|backdrop|lightbox|dimmer|viewer|video|camera|player-nature|cover-photo|story-media|image-frame|^#home-|\.photo-|\.rs-photo|\.avatar img|::selection)/.test(sel))continue;
   // Native progress parts take priority over words in ancestor names such as "refill".
   if(/::-(?:webkit-progress-value|moz-progress-bar)$/.test(sel))add('background','#08775d');
   else if(sel.endsWith('::-webkit-progress-bar')||/(?:^|\s)progress$/.test(sel))add('background','#cfe7df');
   else if(/(?:progress|meter|track|range|bar|timeline|fill|dot|indicator|switch|toggle|slider)/.test(sel)&&!/(?:toolbar|topbar|sidebar|search-bar|tab-bar|player-bar|\.switch-row|\.quran-global-controls|[a-z]bar-)/.test(sel)){
    add('background',/(?:\bi\b|:checked|aria-checked=true|active|::after|thumb|fill|dot|indicator|meter i)/.test(sel)?'#08775d':'#cfe7df');
   }else if(/(?:badge|\.active\b|[[]aria-(?:pressed|selected|current)=|\.is-(?:selected|active|current|mine)|\.selected\b)/.test(sel))add('background','#d9f4e9');
   else add('background',p.wash);
  }else if(key.startsWith('border')){
   if(!/transparent|currentColor/.test(raw))add(key.replace(/-color$/,'')+'-color',p.edge);
  }else if(key==='box-shadow')add(key,/inset/.test(raw)?'none':'0 3px 14px #0e392810');
  else if(key==='text-shadow')add(key,'none');
  else add(key==='outline'?'outline-color':key,'#006651');
 }
 return Array.from(result,([k,v])=>k+':'+v).join(';');
}
function split(s){
 const parts=[];let d=0,start=0;
 for(let i=0;i<s.length;i++){
  if(s[i]==='('||s[i]==='[')d++;if(s[i]===')'||s[i]===']')d--;
  if(!d&&s[i]===','){parts.push(s.slice(start,i).trim());start=i+1}
 }
 return [...parts,s.slice(start).trim()];
}
function scoped(s){
 // Home owns the edge-to-edge canvas. Other pages set their own body colour.
 if(s==='body'||protectedSurface.test(s)||/^:root|^html$/.test(s)||!s)return '';
 if(/^html\b/.test(s))return s.replace(/^html/,'html:where([data-home-mint])');
 if(/^\.(?:quran-verse|quran-ayah|quran-reader|quran-word)/.test(s))return ':where(html[data-home-mint]) '+s+(/::/.test(s)?'':':where(:not(.quran-reader:not(.quran-light),.quran-reader:not(.quran-light) *))');
 return ':where(html[data-home-mint]) '+s;
}
function compile(s){
 let start=0,depth=0,head='',output='',inner=0;
 for(let i=0;i<s.length;i++){
  if(s[i]==='{'&&depth++===0){head=s.slice(start,i).trim();inner=i+1}
  if(s[i]!=='}'||--depth!==0)continue;
  const body=s.slice(inner,i);start=i+1;
  if(head.startsWith('@')){
   if(/^@(media|supports|container)/.test(head)&&!head.includes('forced-colors')){
    const nested=compile(body);if(nested)output+=head+'{\n'+nested+'}\n';
   }
   continue;
  }
  const selectors=split(head).map(scoped).filter(Boolean);
  if(!selectors.length)continue;
  const code=colors(body,head);if(code)output+=selectors.join(',')+'{'+code+'}\n';
 }
 if(depth)throw Error('Unbalanced CSS block');
 return output;
}
let compiled=begin+'\n@media not (forced-colors:active){\n';
for(const file of files){
 if(separate.has(file))continue;
 const source=read(file).split('/* Feature paths */')[0].replace(/\/\*[^]*?\*\//g,'').replace(/@import\s+url\([^)]*\);/g,'');
 const css=compile(source);
 if(css)compiled+='/* '+file+' */\n'+css;
}
compiled+='}\n'+end+'\n';
const base=read(dest);
const expected=compiled+(base.includes(end)?base.slice(base.indexOf(end)+end.length).trimStart():base);
if(process.argv.includes('--check')){
 if(expected!==base)throw Error('Run node scripts/build-light-sections.mjs before refreshing resource sizes');
}else fs.writeFileSync(root+dest,expected);
console.log(files.length+' sheets reviewed, '+compiled.length+' characters of scoped light rules');

