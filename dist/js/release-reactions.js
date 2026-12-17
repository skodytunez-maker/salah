import {personalDataAllowed} from './audience.js';
import {t} from './i18n.js';
import {accountAuthClient,OWNER_PUBLIC_KEY,OWNER_PROJECT_URL} from './owner-auth.js';

const emoji=['❤️','👍','🤲','😍','👏'];
export function bindNewsReactions(root,edition,{client=accountAuthClient,request=fetch,allowed=personalDataAllowed}={}){
 const cards=Array.from(root?.querySelectorAll('[data-news-topic]')||[]);
 if(!cards.length||edition!==627||!allowed())return;
 const dialog=root.closest('dialog');
 let rows=[],who='',generation=0,busy=false,stopped=false,controller;
 const groups=cards.map(card=>{
  const box=card.ownerDocument.createElement('div');
  box.className='news-feedback';
  box.innerHTML='<div class="news-reactions" role="group" data-i18n-aria-label="releaseUi.reactions627" aria-label="'+t('releaseUi.reactions627')+'">'+
   emoji.map(e=>'<button type="button" aria-pressed="false" data-emoji="'+e+'">'+e+'<span></span></button>').join('')+
   '</div><div role="status" aria-live="polite"></div>';
  card.append(box);
  const topic=card.dataset.newsTopic;
  const buttons=Array.from(box.querySelectorAll('button'));
  const status=box.querySelector('[role=status]');
  for(const button of buttons)button.onclick=()=>{
   if(!busy)void sync({topic,emoji:button.dataset.emoji,status});
  };
  return {topic,buttons,status,box};
 });
 function paint(){
  for(const {topic,buttons} of groups)for(const button of buttons){
   const row=rows.find(r=>r.topic===topic&&r.emoji===button.dataset.emoji);
   button.setAttribute('aria-pressed',String(row?.mine===true));
   button.querySelector('span').textContent=row?.n>0?String(row.n):'';
   button.disabled=busy;
  }
 }
 const current=id=>!stopped&&id===generation&&root.isConnected&&dialog?.open&&allowed();
 async function sync(choice){
  const id=++generation;
  busy=true;
  const selected=choice&&rows.find(r=>r.topic===choice.topic&&r.mine);
  paint();
  for(const g of groups)g.status.textContent='';
  try{
   if(!current(id))return;
   let auth;
   try{auth=client().auth}catch{if(choice)choice.status.textContent=t('releaseUi.login627');return}
   const {data,error}=await auth.getSession();
   if(!current(id))return;
   if(error)throw error;
   const session=data?.session,user=session?.user;
   if(!session?.access_token||!user?.email_confirmed_at||user.is_anonymous){
    rows=[];who='';if(choice)choice.status.textContent=t('releaseUi.login627');return;
   }
   if(who&&who!==user.id){
    rows=[];who='';void sync();return;
   }
   who=user.id;
   const body=choice?{edition,action:'set',topic:choice.topic,emoji:selected?.emoji===choice.emoji?null:choice.emoji}:{edition,action:'read'};
   controller=new AbortController();
   const ctrl=controller,timer=setTimeout(()=>ctrl.abort(),9000);
   try{
    const response=await request(OWNER_PROJECT_URL+'/functions/v1/release-reactions',{
     method:'POST',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:ctrl.signal,
     headers:{apikey:OWNER_PUBLIC_KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},
     body:JSON.stringify(body)
    });
    if(!response.ok)throw Error('offline');
    const result=await response.json();
    if(!Array.isArray(result.rows)||result.rows.some(r=>!emoji.includes(r.emoji)||!Number.isSafeInteger(r.n)||r.n<1))throw Error('response');
    if(current(id))rows=result.rows;
   }finally{clearTimeout(timer)}
  }catch{
   if(current(id)&&choice)choice.status.textContent=t('releaseUi.failed627');
  }finally{if(current(id)){busy=false;paint()}}
 }
 function accountChanged(){
  if(!root.isConnected||!allowed()){dispose();for(const g of groups)g.box.remove();return}
  let auth;
  try{auth=client().auth}catch{dispose();for(const g of groups)g.box.remove();return}
  const before=generation;
  auth.getSession().then(({data})=>{
   if(current(before)&&(data?.session?.user?.id||'')!==who){controller?.abort();rows=[];who='';void sync()}
  }).catch(()=>{});
 }
 function dispose(){
  stopped=true;generation++;controller?.abort();
  window.removeEventListener('salah:counter-status',accountChanged);
 }
 window.addEventListener('salah:counter-status',accountChanged);
 dialog?.addEventListener('close',dispose,{once:true});
 void sync();
 return dispose;
}
