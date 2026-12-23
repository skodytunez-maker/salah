const key='salah.quick-access.v1';
const copy={
 ru:['Быстрый доступ · Проба','Топ SALAH','Слушатели','Распознать','По звуку','Чтецы','Слушать'],
 en:['Quick access · Preview','SALAH Top','Listeners','Identify','By sound','Reciters','Listen'],
 ar:['وصول سريع · تجريبي','صدارة SALAH','المستمعون','تعرّف','بالصوت','القرّاء','استمع'],
 az:['Sürətli giriş · Sınaq','SALAH Top','Dinləyicilər','Tanı','Səslə','Qarilər','Dinlə'],
 uz:['Tezkor menyu · Sinov','SALAH Top','Tinglovchilar','Aniqlash','Ovoz orqali','Qorilar','Tinglash'],
 tg:['Дастрасии зуд · Озмоиш','Топ SALAH','Шунавандагон','Шинохтан','Аз рӯи садо','Қориён','Гӯш кардан'],
 kk:['Жылдам кіру · Сынақ','SALAH үздігі','Тыңдарман','Анықтау','Дыбыспен','Қарилар','Тыңдау'],
 de:['Schnellzugriff · Test','SALAH Top','Zuhörer','Erkennen','Per Audio','Rezitatoren','Anhören']
};
const paths=['reciters&filter=salah-top','recognize','reciters'];
const icons=['M4 20v-8h4v8zm6 0V4h4v16zm6 0V9h4v11z','M3 10v4m4-8v12m5-16v20m5-16v12m4-8v4','M3 16v-4a9 9 0 0 1 18 0v4M3 13h4v7H5a2 2 0 0 1-2-2Zm18 0h-4v7h2a2 2 0 0 0 2-2Z'];
function enabled(){try{return localStorage.getItem(key)==='1'}catch{return false}}
export function mountQuickChoice(host,lang){
 const label=document.createElement('label');
 label.style.cssText='display:flex;align-items:center;gap:12px;min-height:48px;cursor:pointer';
 const input=document.createElement('input');
 input.type='checkbox';input.checked=enabled();input.style.cssText='width:22px;height:22px;accent-color:#13634f';
 input.onchange=()=>{
  try{localStorage.setItem(key,input.checked?'1':'0')}
  catch{input.checked=enabled();input.disabled=true}
 };
 const caption=document.createElement("span");caption.dataset.quickCaption="";caption.textContent=(copy[lang]||copy.en)[0];label.append(input,caption);host.append(label);
}
export function quickAccess(lang){
 if(!enabled())return '';
 const words=copy[lang]||copy.en;
 return '<div role="group" data-quick-access aria-label="'+words[0]+'" style="position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;width:100%;margin:8px auto;flex:none">'+paths.map((path,i)=>
  '<a href="#quran?view='+path+'" style="display:grid;justify-items:center;align-content:center;gap:3px;padding:10px 2px;background:'+(i===0?'#114c43;color:white':'#e6f4ed;color:#123e36')+';border-radius:16px;text-decoration:none;text-align:center;overflow-wrap:anywhere;line-height:1.25">'+
  '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[i]+'"/></svg>'+
  '<strong style="font-size:.84rem">'+words[1+i*2]+'</strong><span style="font-size:.74rem">'+words[2+i*2]+'</span></a>').join('')+'</div>';
}
export function translateQuickAccess(lang){
 const words=copy[lang]||copy.en;
 for(const caption of document.querySelectorAll('[data-quick-caption]'))caption.textContent=words[0];
 for(const group of document.querySelectorAll('[data-quick-access]')){
  group.setAttribute('aria-label',words[0]);
  group.querySelectorAll('strong,span').forEach((el,i)=>el.textContent=words[i+1]);
 }
}
