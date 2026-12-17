export const portals={
 makkah:'https://services.prh.gov.sa/ar/khotab_makka.php?mode=makkah',
 madinah:'https://services.prh.gov.sa/ar/khotab_madina.php?mode=madina'
};
export function nearbyMosque(city){
 if(!Number.isFinite(city?.latitude)||!Number.isFinite(city?.longitude))return null;
 for(const [id,lat,lon] of [['makkah',21.4225,39.8262],['madinah',24.4672,39.6111]]){
  if(Math.hypot((city.latitude-lat)*111,(city.longitude-lon)*111*Math.cos(lat*Math.PI/180))<=25)return id;
 }
 return null;
}
export function fridayWindow(now){
 const saudi=new Date(Number(now)+10800000);
 return saudi.getUTCDay()===5&&saudi.getUTCHours()>=10&&saudi.getUTCHours()<14;
}
const dayMs=86400000;
let calendar;
function dateKey(at){
 calendar??=new Intl.DateTimeFormat('en-GB-u-ca-islamic-umalqura-nu-latn',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'});
 if(calendar.resolvedOptions().calendar!=='islamic-umalqura')return '';
 const v=Object.fromEntries(calendar.formatToParts(at).map(p=>[p.type,p.value]));
 return [v.year,v.month,v.day].join('-');
}
// Only the portal's Hijri date is authoritative. A Friday time window is not proof of live video.
export function sermonDate(date,now,locale){
 try{
  const today=dateKey(now);
  if(today){
   const delta=date.localeCompare(today);
   for(let i=0;i<36;i++){
    const at=now+Math.sign(delta)*i*dayMs;
    if(dateKey(at)===date)return {period:Math.sign(delta),text:new Intl.DateTimeFormat(locale,{timeZone:'Asia/Riyadh',day:'numeric',month:'long'}).format(at)};
   }
   if(delta<0)return {period:-1,text:date+' AH'};
  }
 }catch{}
 return {period:null,text:date+' AH'};
}
