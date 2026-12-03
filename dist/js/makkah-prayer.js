export const makkahCoordinates=Object.freeze({latitude:21.42664,longitude:39.82563,timezone:'Asia/Riyadh'});
export const makkahArabicName='مكة المكرمة';
export const makkahCountry='Саудовская Аравия';

export function isMakkahArabicName(value){
 const name=String(value??'').normalize('NFKC').replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670]/gu,'').trim().replace(/\s+/gu,' ');
 return /^مك[ةه](?: المكرم[ةه])?$/u.test(name);
}

export function isMakkahName(value){
 const name=String(value??'').trim().toLowerCase();
 return /^(?:мекка|макка|makkah|mecca|makka)(?: al[- ]mukarramah)?$/u.test(name)||isMakkahArabicName(name);
}

export function isSaudiMakkah(city){
 if(city?.timezone!==makkahCoordinates.timezone)return false;
 if(!Number.isFinite(city.latitude)||!Number.isFinite(city.longitude))return false;
 if(Math.abs(city.latitude-makkahCoordinates.latitude)>.25||Math.abs(city.longitude-makkahCoordinates.longitude)>.25)return false;
 return isMakkahName(city.name);
}

export function usesMakkahIsha({city,method,mosque}){return Number(method)===3&&!mosque&&isSaudiMakkah(city);}

export function makkahIshaTime(maghribIso,hijriMonth){
 const month=Number(hijriMonth),maghrib=Date.parse(maghribIso);
 if(!Number.isInteger(month)||month<1||month>12||!Number.isFinite(maghrib))return null;
 // AlAdhan method 4 uses 90 minutes after unadjusted Maghrib, or 120 in Ramadan.
 return maghrib+(month===9?120:90)*60_000;
}
