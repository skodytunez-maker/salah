// Coordinates belong to the artwork. Temperature and daylight belong to the selected city.
const clamp=n=>Math.min(1,Math.max(0,n));
const smooth=n=>clamp(n)**2*(3-2*clamp(n));
export function nextSurface(last,now,view,temp,depth){
 const valid=last&&Number.isFinite(last.at)&&last.at<=now&&now-last.at<86400000;
 const dt=valid?Math.min(900,(now-last.at)/1000):0;
 const wet=['rain','storm'].includes(view.kind),snowing=view.kind==='snow'&&temp<=2;
 const strength=clamp(view.precipitation||0);
 let snow=valid?last.snow:0,water=valid?last.water:0;
 if(snowing)snow+=dt*(.24+strength)/2700;
 else if(temp>0||wet)snow-=dt*(.3+Math.max(0,temp)*.12+(wet?1:0))/1800;
 if(wet)water=Math.max(water,.22+strength*.38)+dt*(.3+strength)/300;
 else water-=dt/1100;
 // Ease changes between snow-depth reports. A single missing reading is
 // not a thaw. Never carry the previous city's ground state into a new one.
 const measured=Number.isFinite(depth)&&depth>=0&&depth<=100;
 const previous=valid&&Number.isFinite(last.depth)?last.depth:null;
 let settled=measured?depth:previous;
 if(previous!==null){
  const maxStep=dt*.075/900;
  if(measured&&dt<900){
   const from=Math.min(previous,.075),to=Math.min(depth,.075);
   if(Math.abs(to-from)>maxStep)settled=from+Math.sign(to-from)*maxStep;
  }else if(!measured&&(temp>0||wet))settled=Math.max(0,Math.min(previous,.075)-maxStep*.35);
 }
 return {at:now,water:clamp(water),snow:clamp(snow),depth:settled};
}
let saved=null,place,lastWrite=0;
export function observeSurface(key,now,view,temp,preview,depth){
 const city=Array.from(key||'').reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261);
 if(preview)return {snow:view.kind==='snow'?.8:0,water:view.kind==='rain'?.85:0};
 if(!view.fresh||!Number.isFinite(temp))return {snow:0,water:0};
 if(place!==city){
  place=city;saved=null;lastWrite=0;
  try{
   const item=JSON.parse(localStorage.getItem('salah:weather-surface-v1'));
   if(item?.city===place&&Number.isFinite(item.snow)&&Number.isFinite(item.water))saved=item;
  }catch{}
 }
 saved=nextSurface(saved,now,view,temp,depth);
 if(now-lastWrite>=60000&&(saved.water>0||saved.snow>0||saved.depth>0||lastWrite)){
  lastWrite=now;
  try{localStorage.setItem('salah:weather-surface-v1',JSON.stringify({...saved,city}));}catch{}
 }
 return {depth:Math.round((saved.depth||0)*1000)/1000,snow:Math.round(saved.snow*100)/100,water:Math.round(saved.water*100)/100};
}
const random=i=>{const f=Math.sin(343*i+128)*22343;return f-Math.floor(f);};
// A stable, shallow height field. Fine grain stays fixed as the snow line
// advances. Cache by canvas so that cloud animation never creates new noise.
const pavement=new WeakMap();
function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);
 const row=k=>random(k*317+i)*(1-a)+random(k*317+i+1)*a;
 return row(j)*(1-b)+row(j+1)*b;
}
function texture(canvas,width,height){
 const w=Math.min(448,width),h=Math.max(1,Math.min(360,Math.round(height*w/width)));
 let map=pavement.get(canvas);
 if(map?.w===w&&map.h===h)return map;
 const make=()=>{
  const el=(canvas.ownerDocument||document).createElement('canvas');
  el.width=w;el.height=h;return el.getContext('2d');
 };
 const mask=make(),mirror=make(),pixels=mask.createImageData(w,h);
 const relief=new Float32Array(w*h),bank=new Float32Array(w*h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const u=i/w,v=j/h,p=j*w+i;
  const x=(u-.5)/(v+.52),z=1/(v+.52);
  relief[p]=noise(x*5+12,z*11)*.43+noise(x*17+10,z*27)*.29+
   noise(x*50,z*79)*.16+random(p)*.12;
  // Snow first settles on each side and at the rear edge of the yard.
  bank[p]=Math.abs(u-.5)**2*1.1+.2*Math.exp(-v*15)-.13*Math.exp(-x*x*26);
 }
 map={w,h,mask,mirror,pixels,relief,bank};pavement.set(canvas,map);
 return map;
}
// The curb and the doorstep are not coplanar in the 853 x 1844 photograph.
const threshold=[[0,1538],[122,1538],[188,1520],[402,1520],[676,1519],[732,1530],[853,1529]];
function tyumenSnow(c,x,y,day,snow,water){
 const sx=x(1)-x(0),sy=y(1)-y(0);
 if(sx<=0||sy<=0)return;
 const depth=smooth(snow/.79);
 const edge=threshold.map(([u,v])=>[x(u/853),y((v-2*depth)/1844)]);
 const start=Math.floor(y(1515/1844));
 c.save();c.beginPath();
 c.moveTo(-1,edge[0][1]);
 for(const [u,v] of edge)c.lineTo(u,v);
 c.lineTo(c.canvas.width+1,edge.at(-1)[1]);c.lineTo(c.canvas.width+1,c.canvas.height);
 c.lineTo(-1,c.canvas.height);c.clip();
 courtyard(c,start,day,snow,water,false,true);
 c.restore();
 c.save();c.translate(x(0),y(0));c.scale(sx/853,sy/1844);
 // Ambient occlusion at the foot of the wall and diffuse lamplight.
 c.globalAlpha=depth;
 c.save();c.translate(423,1519);c.scale(275,16);
 const shadow=c.createRadialGradient(0,0,.01,0,0,1);
 shadow.addColorStop(0,'#2c415f5a');shadow.addColorStop(1,'#394e7200');
 c.fillStyle=shadow;c.fillRect(-1,0,2,1);c.restore();
 for(const u of [133,403,652]){
  c.save();c.translate(u,1520);c.scale(1,1.8);
  const lamp=c.createRadialGradient(0,0,0,0,0,59);
  lamp.addColorStop(0,'#ffe4b2');lamp.addColorStop(1,'#ffdea300');
  c.globalAlpha=depth*(.09+.47*(1-day));c.fillStyle=lamp;c.fillRect(-59,0,118,59);c.restore();
 }
 snowBanks(c,day,snow,false);
 c.restore();
}
// Colour the small garden beyond the Omsk gate without painting over its
// dark ironwork. Work in the photo's coordinates, including when cropped.
const gardens=new WeakMap();
function frostBehindGate(c,x,y,day,snow){
 const left=x(0),top=y(1536/1844),w=x(1)-left,h=y(1616/1844)-top;
 if(w<=0||h<=0||top>=c.canvas.height||top+h<=0)return;
 let layer=gardens.get(c.canvas);
 if(!layer){
  const el=(c.canvas.ownerDocument||document).createElement('canvas');
  el.width=853;el.height=80;layer=el.getContext('2d',{willReadFrequently:true});
  gardens.set(c.canvas,layer);
 }
 const shade=Math.round(day*32),level=Math.round(snow*40);
 const key=[shade,level,left,top,w,h,c.canvas.width,c.canvas.height].join(':');
 if(layer.gardenKey!==key){
  layer.clearRect(0,0,853,80);
  layer.drawImage(c.canvas,left,top,w,h,0,0,853,80);
  const image=layer.getImageData(0,0,853,80),d=image.data;
  for(let u=0;u<853;u++){
   const crown=22+7*Math.sin(.022*u)+6*noise(u/13,17)-8*snow;
   for(let v=0;v<80;v++){
    const i=4*(853*v+u),r=d[i],g=d[i+1],b=d[i+2];
    const path=u>300-.94*v&&u<500+1.24*v;
    const start=path?25:crown;
    const grain=(random(i)-.5)*4;
    const rise=smooth((v-start+grain)/14);
    const metal=smooth((g-10-day*20)/(path?53+day*78:42+day*67));
    const foliage=!path&&g>r*.73&&g>b*1.25;
    const dull=foliage?smooth((v-2)/23)*smooth(snow/.46)*.84:0;
    const lamp=(1-day)*smooth((r-g-13)/45);
    const lit=.7+.29*smooth((g-12)/(80+day*100));
    const amount=rise*metal*smooth(snow/(path?.79:.49))*(1-lamp*.85);
    const opacity=dull+(1-dull)*amount;
    const k=opacity?amount/opacity:0;
    d[i]=(84+day*137)*lit*k+g*.79*(1-k)+grain;
    d[i+1]=(110+day*120)*lit*k+g*.86*(1-k)+grain;
    d[i+2]=(142+day*101)*lit*k+g*.91*(1-k)+grain;
    d[i+3]*=opacity;
   }
  }
  layer.putImageData(image,0,0);layer.gardenKey=key;
 }
 c.drawImage(layer.canvas,left,top,w,h);
}
function snowBanks(c,day,snow,omsk){
 const color=(r,g,b)=>'rgb('+[r,g,b].map((n,i)=>Math.round(n*(day+(1-day)*[.414,.49,.59][i]))).join(',')+')';
 // Several irregular overlapping banks in front of the shrubs. Leave the
 // taller evergreens and the porch visible even under the deepest cover.
 function bank(left,right,base,profile,rise,seed){
  const n=profile.length-1,span=right-left;
  const height=t=>{
   const f=t*n,j=Math.min(n-1,Math.floor(f));
   return (profile[j]+(profile[j+1]-profile[j])*smooth(f-j))*rise+
    rise*(noise(t*12,seed)*2+noise(t*39,seed+7)*.9);
  };
  c.beginPath();c.moveTo(left,base);
  for(let i=0;i<=100;i++)c.lineTo(left+i*span/100,base-height(i/100));
  c.lineTo(right,base);
  for(let j=19;j>=0;j--)c.lineTo(left+span*j/20,base+rise*(.5+noise(j*.4,seed)*3));
  c.closePath();
  const top=base-(Math.max(...profile)+1)*rise;
  const g=c.createLinearGradient(0,top,0,base);
  g.addColorStop(0,color(255,253,248));g.addColorStop(.26,color(233,242,252));
  g.addColorStop(.68,color(177,197,225));g.addColorStop(.84,color(191,211,233));g.addColorStop(1,color(222,232,245));
  c.fillStyle=g;c.fill();
  c.save();c.clip();
  for(let k=0;k<n;k++){
   const u=left+span*(k+.16)/n,v=base-height(k/n);
   const patch=c.createRadialGradient(u,v,0,u,v,span/n*1.35);
   patch.addColorStop(0,k%3===0?'#344f792d':'#fffdf794');patch.addColorStop(1,'#e3eeff00');
   c.fillStyle=patch;c.fillRect(left,top-5,span,base-top+5);
  }
  c.restore();
 }
 const rise=Math.sqrt(snow);
 if(omsk){
  c.globalAlpha=smooth(snow/.56);
  bank(-4,306,1618,[21,24,21,24,19,17,20,19,14,10,9,0],rise,42);
  bank(532,858,1618,[0,8,11,14,18,16,19,23,17,24,20,23,22],rise,35);
  c.globalAlpha=smooth(snow/.74);
  bank(-4,255,1625,[15,13,16,11,9,10,13,9,6,0],rise,17);
  bank(585,859,1623,[0,6,7,10,14,12,10,14,12,11,9],rise,49);
  return;
 }
 c.globalAlpha=smooth(snow/.53);
 bank(-4,181,1532,[40,36,32,35,34,37,35,38,33,31,24,12,0],rise,53);
 bank(661,859,1522,[0,17,26,29,34,35,38,34,34,38,35,38,34],rise,46);
 c.globalAlpha=smooth(snow/.73);
 bank(-4,202,1540,[20,24,19,20,15,16,19,14,14,8,0],rise,27);
 bank(629,859,1531,[0,6,9,16,17,20,14,16,20,21,14,16],rise,39);
}
function courtyard(c,y,day,snow,water,marble,traced=false){
 const {width:w,height:h}=c.canvas;
 if(y<1||y>=h)return;
 const depth=h-y;
 const {mask,mirror,pixels,relief,bank,w:mw,h:mh}=texture(c.canvas,w,depth);
 const data=pixels.data;
 c.save();
 c.beginPath();c.rect(0,y,w,depth);c.clip();
 if(water>0){
  // Wet stone darkens between the areas reflecting sky and windows.
  c.globalAlpha=water*(marble?.1:.34);c.fillStyle='#061527';c.fillRect(0,y,w,depth);
  const reach=Math.min(y,Math.ceil(depth*.94));
  mirror.clearRect(0,0,mw,mh);
  mirror.save();mirror.translate(0,mh);mirror.scale(1,-1);
  mirror.drawImage(c.canvas,0,y-reach,w,reach,0,0,mw,mh);mirror.restore();
  for(let i=0;i<relief.length;i++){
   const puddle=smooth((water*.74+.05-relief[i])/.3);
   const v=Math.floor(i/mw)/mh;
   data[i*4+3]=255*water*(.12+.55*puddle)*(1-.36*v)*smooth(v*18);
  }
  mask.putImageData(pixels,0,0);
  mirror.globalCompositeOperation='destination-in';mirror.drawImage(mask.canvas,0,0);
  mirror.globalCompositeOperation='source-over';
  c.globalCompositeOperation='screen';
  for(let j=0;j<mh;j++){
   const z=j/mh,shift=(random(j+37)-.5)*(.002+z*.016)*w;
   const band=clamp(z+(random(j+63)-.5)*(.022+.046*z));
   c.globalAlpha=(marble?.38:1)*(.73+.26*random(j+18))*(1-.45*day);
   c.drawImage(mirror.canvas,0,Math.min(mh-1,Math.floor(band*mh)),mw,1,shift-w*.01,y+j*depth/mh,w*1.02,depth/mh+.42);
  }
  c.globalCompositeOperation='source-over';
 }
 if(snow>0){
  for(let i=0;i<relief.length;i++){
   const shade=relief[i],v=Math.floor(i/mw)/mh;
   const cover=traced?smooth((snow+bank[i]+(shade-.5)*.8-.29)/.29):smooth((snow*.97+bank[i]+shade*.6-.52)/.51);
   const transition=traced?1:smooth((v+.078*(shade-.52))/.075);
   const light=day*(.86+.2*shade)+.11*(1-v);
   const k=i*4;
   data[k]=54+light*155;data[k+1]=70+light*153;data[k+2]=92+light*148;
   const full=traced?smooth((snow-.32)/.45):0;
   if(traced){
    const glow=(shade-.5)*23+7*(1-v)+4*Math.cos(7*(i%mw)/mw+v*3);
    data[k]=95+day*125+glow;data[k+1]=119+day*111+glow;data[k+2]=151+day*92+glow;
   }
   data[k+3]=255*transition*Math.min(1,snow*5)*(full*.992+(1-full)*(traced?.045*snow+.926*cover:.22*snow+.69*cover));
  }
  mask.putImageData(pixels,0,0);c.globalAlpha=1;
  c.drawImage(mask.canvas,0,y,w,depth);
 }
 c.restore();
}
export function paintSurface(canvas,source,plan,b,day,{snow,water,depth=0}){
 const c=canvas.getContext('2d');
 const rect=plan.main;
 const x=f=>(rect.left-b.left+rect.width*f)*b.scaleX;
 const y=f=>(rect.top-b.top+rect.height*f)*b.scaleY;
 const medina=source?.includes('/madinah/'),wide=medina&&!source.includes('phone');
 const floor=medina?(wide?.886:.669):source?.endsWith('/tyumen/day-mosque-v1.webp')?.837:source?.endsWith('/omsk/day-mosque-v1.webp')?.88:null;
 if(!floor)return;
 if(!medina){
  // Thick banks stay on the beds after the central path begins to thaw.
  snow=Math.max(snow,clamp(depth/.075));
  if(snow>0){
   const wet=water*(1-smooth(snow/.77));
   if(source.endsWith('/tyumen/day-mosque-v1.webp'))tyumenSnow(c,x,y,day,snow,wet);
   else{
    // Omsk has a level fence, ending at source row 1615.
    frostBehindGate(c,x,y,day,snow);
    courtyard(c,Math.round(y(1615/1844)),day,snow,wet,false,true);
    c.save();c.translate(x(0),y(0));c.scale((x(1)-x(0))/853,(y(1)-y(0))/1844);
    snowBanks(c,day,snow,true);c.restore();
   }
   return;
  }
 }
 if(snow||water)courtyard(c,Math.round(y(floor)),day,snow,water,medina);
}
