// Same equator-facing frame as bodyPoint in wallpapers.js. Weather bearings
// specify the source of the wind. Positive z points away from the viewer.
export function sceneWind(weather,latitude){
 const speed=weather?.wind_speed_10m,from=weather?.wind_direction_10m;
 if(!Number.isFinite(speed)||speed<=0||!Number.isFinite(from)||from<0||from>360)return {x:0,z:0};
 const a=from*Math.PI/180,sign=latitude<0?-1:1;
 return {x:sign*speed*Math.sin(a),z:sign*speed*Math.cos(a)};
}

const clamp=(x,low,high)=>Math.max(low,Math.min(x,high));
const tau=2*Math.PI;
function dot(c,x,y,r){
 c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}

// Project a short ballistic arc back onto the wet pavement. Each splash
// shares the impact position, time and scale of its incoming drop.
function splash(c,p,age,alpha){
 const t=age/p.life;
 const a=alpha*p.light*(1-t)*(1-t);
 c.fillStyle='#f2faff';c.globalAlpha=a;
 if(t<.24)dot(c,p.x,p.y,(1.35-t*3)*p.size);
 if(p.ring){
  const radius=(.012+.085*Math.sqrt(t))*p.scale;
  c.strokeStyle='#cbe5fc';c.lineWidth=.55+.3*p.size;c.globalAlpha=a*.72;
  c.beginPath();c.ellipse(p.x,p.y,radius,radius*p.flatten,0,.2,5.75);c.stroke();
 }
 for(const b of p.spray){
  const h=age*(b.up-4.905*age);
  if(h<=0)continue;
  const x=p.x+b.side*age*p.scale;
  c.globalAlpha=alpha*p.light*Math.min(1,h*90)*(1-.5*t);
  dot(c,x,p.y+(age*b.toward*p.flatten-h)*p.scale,b.radius);
 }
}

export function precipitationField(width,height,court,random=Math.random){
 const rain=[],snow=[];
 const unit=clamp(height/850,.7,1.35);
 const density=clamp(Math.sqrt(width*height/(402*874)),.9,1.55);
 const horizon=court?court.edge-height*.135:height*.55;
 const sample=(a,b)=>a+(b-a)*random();
 let time=0,windX=0,windZ=0,initialized=false,wet=0,cold=0;
 function spawn(p,ice,initial){
  const depth=random(),ground=!!court&&random()<(ice ? .46 : .64);
  p.yEnd=ground?court.edge+court.room*(.025+.94*depth):height+48;
  p.ground=ground;
  // Perspective scale in pixels per metre, with eye level about 1.6 m.
  p.scale=ground?(p.yEnd-horizon)/1.6:(110+depth*165)*unit;
  p.y=initial?sample(-24,p.yEnd):-sample(10,48);
  p.x=sample(-14,width+14);
  p.speed=ice?sample(.44,.94):sample(5.2,8.8);
  p.size=clamp(Math.sqrt(p.scale/130),.56,1.65);
  p.radius=ice?sample(.85,1.86)*p.size:sample(.56,1.06)*p.size;
  p.light=sample(.46,.93)*Math.min(1,p.size+.05);
  p.phase=sample(0,tau);p.spin=sample(1.25,4.8);
  p.flutter=sample(.045,.23);p.drag=sample(.65,1);
  p.age=-1;
  return p;
 }
 function impact(p){
  p.age=0;p.y=p.yEnd;p.life=sample(.18,.32);
  p.flatten=clamp((p.y-horizon)/height,.1,.34);
  p.ring=random()<.38;p.spray=[];
  const n=Math.floor(sample(1.4,4.6));
  for(let i=0;i<n;i++){
   const angle=sample(0,tau),speed=sample(.24,.83);
   p.spray.push({side:Math.cos(angle)*speed,toward:Math.sin(angle)*speed,
    up:sample(.32,.93),radius:sample(.33,.74)*p.size});
  }
 }
 function advance(c,p,ice,dt,alpha,day){
  if(p.age>=0){
   p.age+=dt;
   if(p.age>=p.life){spawn(p,ice,false);return;}
   if(ice){
    c.globalAlpha=alpha*p.light*(1-p.age/p.life)*.6;
    c.fillStyle='#e6f4ff';dot(c,p.x,p.y,p.radius*.7);
   }else splash(c,p,p.age,alpha);
   return;
  }
  const phase=time*p.spin+p.phase;
  const eddy=1+.14*Math.sin(time*1.6+p.y/height)+.09*Math.sin(time*.67+p.x/width);
  const drag=p.drag*(ice ? .32 : .54)*eddy;
  const vx=drag*(windX-windZ*(p.x-width*.5)/height)+(ice?p.flutter*Math.sin(phase):0);
  const vy=Math.max(.22,p.speed*(ice?1+.13*Math.cos(phase*.76):1)-drag*windZ*(p.y-horizon)/height);
  const dx=vx*p.scale,dy=vy*p.scale;
  const step=Math.min(dt,(p.yEnd-p.y)/dy);
  p.x+=dx*step;p.y+=dy*step;
  if(p.x<-42)p.x+=width+84;
  if(p.x>width+42)p.x-=width+84;
  if(step<dt||p.y>=p.yEnd){
   if(!p.ground){spawn(p,ice,false);return;}
   if(ice){p.age=0;p.life=sample(.28,.95);return;}
   impact(p);p.age=dt-step;splash(c,p,p.age,alpha);return;
  }
  const light=alpha*p.light*(1+.1*day);
  if(ice){
   // Slight changes in projected area as irregular flakes tumble.
   const tilt=Math.sin(phase),r=p.radius*(.88+.12*tilt);
   c.fillStyle='#d5e8ff';c.globalAlpha=.16*light;dot(c,p.x,p.y,1.6*r);
   c.fillStyle='#f2f8ff';c.globalAlpha=light*(.88+.12*tilt);
   c.beginPath();c.ellipse(p.x,p.y,r,r*(.72+.24*Math.abs(tilt)),phase*.57,0,tau);c.fill();
  }else{
   // Short exposure aligned with velocity. A thin tail and brighter tip.
   const shutter=Math.min(.019,34*unit/dy);
   c.strokeStyle='#dceeff';c.lineCap='round';c.lineWidth=p.radius;
   c.globalAlpha=.43*light;c.beginPath();c.moveTo(p.x-dx*shutter,p.y-dy*shutter);c.lineTo(p.x,p.y);c.stroke();
   c.globalAlpha=.5*light;c.beginPath();c.moveTo(p.x-.33*dx*shutter,p.y-.33*dy*shutter);c.lineTo(p.x,p.y);c.stroke();
  }
 }
 function draw(c,elapsed,target){
  const dt=clamp(elapsed,0,.065);
  time+=dt;
  const mix=initialized?1-Math.exp(-dt/1.5):1;
  const wind=target.wind;
  // A bounded response keeps strong winds readable in the foreground.
  const scale=7/Math.max(7,Math.hypot(wind.x,wind.z));
  windX+=(wind.x*scale-windX)*mix;windZ+=(wind.z*scale-windZ)*mix;
  const fade=initialized?Math.min(1,dt/2.5):1;
  wet+=clamp(target.rain-wet,-fade,fade);cold+=clamp(target.snow-cold,-fade,fade);
  initialized=true;
  c.clearRect(0,0,width,height);
  for(const ice of [false,true]){
   const amount=ice?cold:wet,list=ice?snow:rain;
   if(amount<=0){list.length=0;continue;}
   const count=Math.round(density*(ice?58+94*amount:24+50*amount));
   if(list.length>count)list.length=count;
   while(list.length<count)list.push(spawn({},ice,true));
   for(const p of list)advance(c,p,ice,dt,Math.sqrt(amount),target.day);
  }
  c.globalAlpha=1;
  return wet>0||cold>0;
 }
 return {draw,rain,snow};
}
