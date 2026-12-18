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
 if(!view.fresh||!Number.isFinite(temp)){
  // Preserve settled snow through a short weather outage. Never extend the
  // observation timestamp, transfer it to a new city or imply fresh rain.
  const age=now-saved?.at;
  if(place!==city||!(age>=0&&age<1800000))return {snow:0,water:0};
  const keep=1-smooth((age-1500000)/300000);
  return {water:0,snow:Math.round(saved.snow*keep*100)/100,depth:Math.round((saved.depth||0)*keep*1000)/1000};
 }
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
// Snow in the photograph's coordinates. Cache the relief separately from the
// sky: changes in daylight should never move the snow or reseed its texture.
const yards=new WeakMap();
let grain;
function field(x,y){
 const i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);
 const k=i+j*269;
 return (grain[k&65535]*(1-a)+grain[(k+1)&65535]*a)*(1-b)+
  (grain[(k+269)&65535]*(1-a)+grain[(k+270)&65535]*a)*b;
}
const falloff=x=>1/(1+x*x);
function makeYard(canvas,omsk,rows){
 if(!grain){
  grain=new Float32Array(65536);
  let seed=87343;
  for(let i=0;i<grain.length;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   grain[i]=seed/4294967296-.5;
  }
 }
 const el=(canvas.ownerDocument||document).createElement('canvas');
 el.width=853;el.height=rows+60;
 const ctx=el.getContext('2d'),image=ctx.createImageData(el.width,el.height);
 const relief=new Float32Array(853*rows),light=new Float32Array(relief.length);
 const lamp=new Float32Array(relief.length),ridge=new Float32Array(853*64);
 // Ground recedes rapidly towards the doors. Wind combs the fine grain
 // into broken ridges, while the path is flatter than the sheltered edges.
 for(let v=0;v<rows;v++){
  const scale=1+v/190,z=v/scale;
  for(let u=0;u<853;u++){
   const k=v*853+u,x=(u-420)/scale;
   const a=field(x/65,z/14),b=field(x/17,z/4+a),f=field(x/5,z/1.6);
   const path=smooth((81+17*a-Math.abs(x-10))/48);
   const ripple=field(x/38+8,z/1.65+x*.009+b*.5);
   relief[k]=(a*.53+b*.31+f*.24+ripple*.34)*(1-path*.47)-path*.12;
   const t=v-.15*u;
   // Soft oblique shadows follow the long shadows on the original paving.
   const shadow=omsk?.20+.31*falloff((v-8)/18):
    .58*falloff((t-51)/14)+.36*falloff((t-80)/8)+.18*falloff((t+18)/8);
   light[k]=shadow+.65*falloff(v/8)+.18*path+.18*falloff((v-34-a*8)/9)*smooth((Math.abs(u-426)-206)/84);
   const radius=34+v*.54;
   lamp[k]=omsk?(falloff((u-70)/radius)+falloff((u-819)/radius)+.45*falloff((u-375)/95))*falloff(v/53):
    (falloff((u-22)/26)+falloff((u-842)/26))*falloff(v/27)+
    (falloff((u-180)/radius)+.77*falloff((u-404)/radius)+.86*falloff((u-527)/radius)+.85*falloff((u-710)/radius))*falloff(v/58);
   if(v>=64)continue;
   // Each bed has a broad crest and a lower apron. Project the height
   // towards the camera instead of stacking opaque strips along the curb.
   const left=u<425,s=left?u:852-u;
   const limit=omsk?(left?296:310):(left?204:216);
   if(s>limit+40)continue;
   const edge=field(u/45,11)*12+field(u/13,17)*4;
   const shoulder=smooth((limit-s+edge)/85);
   const peak=(omsk?17:30)+field(u/57,73)*17+field(u/23,54)*5;
   const apron=13+field(u/42,19)*14;
   const center=(left?9:6)+edge*.48+field(u/55,31)*9;
   const lumps=field(u/26,v/7)*5+field(u/12,v/3)*1.65+field(u/3,v/2)*.7;
   const high=peak*smooth(1-Math.abs(v-center)/(omsk?20:24));
   const low=apron*(omsk?.57:1)*smooth(1-Math.abs(v-center-19-edge*.5)/16);
   ridge[k]=Math.max(0,high+low+lumps)*shoulder*smooth((55-v)/18);
  }
 }
 return {ctx,image,relief,light,lamp,ridge,omsk,rows};
}
function winterYard(c,x,y,day,snow,omsk,diffuse){
 const w=x(1)-x(0),h=y(1)-y(0),base=omsk?1615:1518,top=y(base/1844);
 if(w<=0||h<=0||top-h*60/1844>=c.canvas.height)return;
 const rows=Math.max(64,Math.min(640,Math.ceil((c.canvas.height-top)*1844/h)+1));
 let yard=yards.get(c.canvas);
 if(!yard||yard.omsk!==omsk||yard.rows!==rows){
  yard=makeYard(c.canvas,omsk,rows);yards.set(c.canvas,yard);
 }
 const {ctx,image,relief,light,lamp,ridge}=yard;
 day=Math.round(day*200)/200;
 // Cloud light lifts the dark side of snow banks without moving the snow.
 const soft=clamp(diffuse)*day;
 const key=day+':'+Math.round(snow*1000)+':'+soft;
 if(yard.key!==key){
  const data=image.data,full=smooth((snow-.30)/.44),rise=Math.sqrt(snow);
  data.fill(0,0,853*60*4);
  for(let k=0;k<relief.length;k++){
   const u=k%853,v=(k-u)/853,i=(k+853*60)*4;
   const side=Math.abs(u-426)/426;
   const drift=relief[k],fine=grain[(k*7)&65535];
   const cover=smooth((snow-.31+.25*side*side+.77*drift+.08*fine)/.29);
   const shade=light[k]*(1-.52*soft)+.10*soft,warm=lamp[k]*(1-day);
   const slope=drift-relief[k>=853?k-853:k];
   const micro=fine*(4+Math.min(7,v*.05))+drift*30+clamp(slope*2)*16;
   data[i]=65+day*164+micro-shade*(14+day*41)+warm*106;
   data[i+1]=85+day*152+micro-shade*(12+day*29)+warm*65;
   data[i+2]=118+day*128+micro-shade*(9+day*15)+warm*22;
   data[i+3]=255*Math.min(1,snow*5)*(full+(1-full)*(.03*snow+.95*cover));
  }
  if(!omsk){
   for(let p=1;p<threshold.length;p++){
    const [a,start]=threshold[p-1],[b,end]=threshold[p];
    for(let u=a;u<b;u++){
     const boundary=start+(end-start)*(u-a)/(b-a)-base-1.6*full;
     for(let v=0;v<boundary;v++)data[((v+60)*853+u)*4+3]*=clamp(v+1-boundary);
    }
   }
  }
  // Rasterise from back to front. The slant of the surface determines
  // illumination, and the foot of the bank blends into the same snow below.
  for(let u=0;u<853;u++){
   if(Math.min(u,852-u)>(omsk?353:241))continue;
   let prev;
   for(let v=0;v<55;v++){
    const k=v*853+u,height=ridge[k]*rise;
    const pos=v-height;
    if(v===0)prev=pos-1;
    if(pos>prev&&height>.01){
     const dx=(ridge[k+(u<852?1:0)]-ridge[k-(u>0?1:0)])*rise*.5;
     const dz=(ridge[k+853]-ridge[k-(v?853:0)])*rise*.23;
     const normal=1/Math.sqrt(1+dx*dx+dz*dz);
     const sun=clamp((.69+.55*dx+.64*dz)*normal);
     const shade=.09+normal*.27+(sun*(1-.64*soft)+.64*soft*.66)*.58;
     const heat=(1-day)*lamp[k]*(.34+.57*sun);
     const amount=smooth(snow/.42)*smooth(height/5.5);
     for(let j=Math.floor(prev)+1;j<=pos;j++){
      const i=((60+j)*853+u)*4;
      const old=data[i+3]/255*(1-amount),alpha=old+amount;
      if(!alpha)continue;
      const detail=grain[(k+j*157)&65535]*6+relief[k]*9+height*.26-9*falloff((height-5)/4);
      const r=31+day*119+(77+day*40)*shade+heat*114+detail;
      const g=48+day*126+(69+day*28)*shade+heat*77+detail;
      const b=77+day*129+(60+day*3)*shade+heat*27+detail;
      data[i]=(r*amount+data[i]*old)/alpha;
      data[i+1]=(g*amount+data[i+1]*old)/alpha;
      data[i+2]=(b*amount+data[i+2]*old)/alpha;
      data[i+3]=255*alpha;
     }
    }
    prev=pos;
   }
  }
  ctx.putImageData(image,0,0);yard.key=key;
 }
 c.drawImage(ctx.canvas,x(0),y((base-60)/1844),w,(rows+60)*h/1844);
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
function courtyard(c,y,day,snow,water,marble){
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
   const cover=smooth((snow*.97+bank[i]+shade*.6-.52)/.51);
   const transition=smooth((v+.078*(shade-.52))/.075);
   const light=day*(.86+.2*shade)+.11*(1-v);
   const k=i*4;
   data[k]=54+light*155;data[k+1]=70+light*153;data[k+2]=92+light*148;
   data[k+3]=255*transition*Math.min(1,snow*5)*(.22*snow+.69*cover);
  }
  mask.putImageData(pixels,0,0);c.globalAlpha=1;
  c.drawImage(mask.canvas,0,y,w,depth);
 }
 c.restore();
}
export function paintSurface(canvas,source,plan,b,day,{snow,water,depth=0,diffuse=0}){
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
   const omsk=source.endsWith('/omsk/day-mosque-v1.webp');
   if(omsk)frostBehindGate(c,x,y,day,snow);
   if(wet>0)courtyard(c,Math.round(y(floor)),day,0,wet,false);
   winterYard(c,x,y,day,snow,omsk,diffuse);
   return;
  }
 }
 if(snow||water)courtyard(c,Math.round(y(floor)),day,snow,water,medina);
}
