import{getLanguage,subscribeLanguage,t}from './i18n.js';
import{createListeningCreditPolicy,NIGHT_CREDIT_LIMIT}from './listening-credit-core.js';
import{read,write,settings}from './storage.js';
export function createListeningCredit({getAccount,now=Date.now,beforeAction=()=>{},doc=document,win=window}={}){
 let active=false,settling=false,previous='',lastWheelAt=-Infinity;const source=()=>{const auth=getAccount();return auth?.signedIn&&auth.userId?'account:'+auth.userId:'guest:'+(read('guest-competition-v1',null)?.device||'device');};
 const aside=doc.createElement('aside');aside.className='listening-credit-notice';aside.hidden=true;aside.setAttribute('role','status');aside.setAttribute('aria-live','polite');aside.innerHTML='<div><strong></strong><p data-credit-explanation></p></div><button type="button" class="button" data-credit-resume></button>';doc.body.append(aside);
 const zone=()=>settings.city?.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
 const draw=()=>{const host=doc.querySelector('.quran-player-dialog[open]')||doc.body;if(aside.parentNode!==host)host.append(aside);const state=policy.status(),signature=JSON.stringify({...state,active,language:getLanguage()});if(signature===previous)return;previous=signature;aside.hidden=!active||!state.paused;
  aside.querySelector('strong').textContent=t('rankingUi.creditTitle');
  aside.querySelector('[data-credit-explanation]').textContent=state.morning?t('rankingUi.creditMorning'):state.night?t('rankingUi.creditNight',{minutes:NIGHT_CREDIT_LIMIT/60000}):t('rankingUi.creditHistory');
  aside.querySelector('button').textContent=t(state.pending?'rankingUi.creditPending':'rankingUi.creditResume');
  win.dispatchEvent(new Event('salah:listening-credit-status'));};
 const settle=()=>{if(settling)return;settling=true;try{beforeAction();}finally{settling=false;}};
 const policy=createListeningCreditPolicy({now,timeZone:zone,source,readState:()=>read('listening-credit-policy-v1',null),writeState:value=>write('listening-credit-policy-v1',value),changed:draw});
 const unsubscribe=subscribeLanguage(draw);
 const action=event=>{if(event.isTrusted!==true||doc.hidden||event.repeat||event.isPrimary===false||event.button!=null&&event.button!==0)return;const at=now();if(event.type==='wheel'){if(at-lastWheelAt<1000)return;lastWheelAt=at;}settle();policy.action(at);win.dispatchEvent(new Event('salah:listening-credit-action'));};
 doc.addEventListener('pointerdown',action,{capture:true,passive:true});doc.addEventListener('keydown',action,{capture:true,passive:true});doc.addEventListener('wheel',action,{capture:true,passive:true});aside.querySelector('button').addEventListener('click',action);
 return{segments:(seconds,at)=>policy.segments(seconds,at),tick(value){active=!!value;draw();},paused:key=>policy.paused(key),resumeToken:key=>policy.resumeToken(key),receive(key,result,options){settle();policy.receive(key,result,options);draw();},destroy(){unsubscribe();doc.removeEventListener('pointerdown',action,true);doc.removeEventListener('keydown',action,true);doc.removeEventListener('wheel',action,true);aside.remove();}};
}
