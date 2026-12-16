import{t,subscribeLanguage,translateUi}from './i18n.js';
import{uiLeaf}from './ui.js';
import{escapeStaff as esc}from './staff-markup.js';
import{swipeDecision}from './swipe-motion.js';
import{CHAT_REACTIONS}from './message-emojis.js';
export function bindChatGestures(panel,{isActive,back=false,replyFor=()=>null,onReply}){
 const doc=panel.ownerDocument,win=doc.defaultView;
 const cue=doc.createElement('span');
 cue.className='support-swipe-reply';cue.setAttribute('aria-hidden','true');
 cue.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6 4 12l6 6M4 12h9a7 7 0 0 1 7 7"/></svg>';
 const threshold=52;
 const blocked=()=>!isActive()||doc.hidden||doc.querySelector('dialog[open]')||win.getSelection?.()?.toString();
 const typing=()=>doc.activeElement?.matches?.('input,textarea,select,[contenteditable="true"]');
 let drag=null,skipClickUntil=0;
 function reset(){
  const g=drag;drag=null;
  if(!g)return;
  if(g.locked){
   skipClickUntil=win.performance.now()+400;
   cue.remove();
   g.bubble?.style.removeProperty('--support-reply-offset');
   g.bubble?.classList.remove('is-reply-dragging');
   try{panel.releasePointerCapture?.(g.id);}catch{}
  }
 }
 function down(e){
  if(drag){reset();return;}
  skipClickUntil=0;
  if(e.pointerType!=='touch'||e.isPrimary===false||e.button>0||blocked())return;
  const target=e.target;
  if(target.closest('a,button:not([data-reply-source]),input,textarea,select,summary,audio,video,[contenteditable="true"],[data-no-swipe]'))return;
  const bubble=target.closest('[data-message] .staff-bubble'),row=bubble?.closest('[data-message]');
  const id=row?.dataset.message,canBack=back&&!typing()&&!target.closest('[data-reply-source]');
  const reply=!!(id&&onReply&&replyFor(id));
  if(!canBack&&!reply)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,at:win.performance.now(),speed:0,bubble,row,messageId:id,canBack,reply};
 }
 function move(e){
  const g=drag;if(!g||e.pointerId!==g.id)return;
  const dx=e.clientX-g.x,dy=e.clientY-g.y,ax=Math.abs(dx),ay=Math.abs(dy);
  if(!g.locked){
   if(ay>9&&ay>=ax){reset();return;}
   if(ax<10||ax<ay*1.5)return;
   if(blocked()||(dx<0 ? !g.reply : !g.canBack)){reset();return;}
   g.locked=dx<0?'reply':'back';
   try{panel.setPointerCapture?.(g.id);}catch{}
   if(g.locked==='reply'){
    g.bubble.classList.add('is-reply-dragging');g.bubble.append(cue);
   }
  }
  e.preventDefault();
  if(g.locked==='back'){
   const now=win.performance.now();
   if(now>g.at)g.speed=(e.clientX-g.lastX)/(now-g.at);
   g.lastX=e.clientX;g.at=now;
   return;
  }
  const distance=Math.max(0,-dx);
  g.bubble.style.setProperty('--support-reply-offset',-Math.min(48,distance*.82)+'px');
  cue.classList.toggle('is-ready',distance>=threshold&&distance>ay*1.5);
 }
 function up(e){
  const g=drag;if(!g||g.id!==e.pointerId)return;
  reset();
  if(!g.locked||blocked()||!panel.isConnected)return;
  const dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(g.locked==='back'){
   if(!typing()&&swipeDecision({dx,dy,width:panel.getBoundingClientRect().width,velocity:win.performance.now()-g.at<100?g.speed:0,minDistance:48,maxDistance:100,distanceRatio:.18,flingDistance:g.bubble?threshold:32})===1)panel.querySelector('[data-support-back]')?.click();
   return;
  }
  if(-dx<threshold||-dx<=Math.abs(dy)*1.5||!panel.contains(g.bubble)||g.row.dataset.message!==g.messageId)return;
  // Resolve the current record again. A refresh can remove or close a case mid-gesture.
  const message=replyFor(g.messageId);
  if(message)onReply(message);
 }
 const cancel=e=>{if(e.pointerId===drag?.id&&(e.type!=='lostpointercapture'||e.target===panel))reset();};
 const click=e=>{if(e.isTrusted&&win.performance.now()<skipClickUntil&&e.target.closest('[data-message]')){e.preventDefault();e.stopImmediatePropagation();}};
 const listeners=[
  [panel,'pointerdown',down],[panel,'pointermove',move,{passive:false}],[panel,'pointerup',up],
  [panel,'pointercancel',cancel],[panel,'lostpointercapture',cancel],[panel,'click',click,true],
  [doc,'visibilitychange',reset],...['pagehide','blur','popstate','hashchange','resize'].map(name=>[win,name,reset])
 ];
 for(const [node,name,fn,opts]of listeners)node.addEventListener(name,fn,opts);
 return()=>{reset();for(const [node,name,fn,opts]of listeners)node.removeEventListener(name,fn,opts);};
}

function reactionPicker(message){
 const buttons=CHAT_REACTIONS.map(emoji=>{
  const picked=message.reactions?.some?.(row=>row.emoji===emoji&&row.mine===true);
  return '<button type="button" data-chat-reaction="'+emoji+'" aria-pressed="'+!!picked+'">'+emoji+'</button>';
 });
 return '<div class="chat-reaction-picker" dir="ltr">'+buttons.slice(0,6).join('')+
  '<button type="button" data-reaction-more aria-expanded="false" aria-label="'+esc(t('deviceUi.more'))+'" data-i18n-aria-label="deviceUi.more"><span aria-hidden="true">+</span></button>'+
  '<div hidden data-reaction-extra>'+buttons.slice(6).join('')+'</div></div>';
}
export function mountStaffMessageActions(root,{getMessage,getRoom=()=>null,canReply=()=>true,onMissingSource=null,onTheme=null,onReply,onReact=null,swipeReply=true,onDelete,onClear=()=>{},onNotice=()=>{},isActive=()=>true,actorId}={}){
 const doc=root.ownerDocument,win=doc.defaultView,dialog=doc.createElement('dialog');dialog.className='staff-message-menu';dialog.setAttribute('aria-label',t('messageDeletionUi.actions'));root.append(dialog);
 let disposed=false,selected=null,mode='message',trigger=null,press=null,timer=null,highlight=null,highlightTimer=null;
 const live=()=>!disposed&&isActive();
 const unbindSwipe=swipeReply&&onReply?bindChatGestures(root,{isActive:live,onReply,replyFor:id=>{
  const m=getMessage(id);return m&&!m.redacted&&canReply(m)?m:null;
 }}):null;
 let blockClickUntil=0;
 function react(message,emoji){
  if(!onReact||!message||message.redacted||!CHAT_REACTIONS.includes(emoji))return;
  const mine=message.reactions?.some?.(r=>r?.emoji===emoji&&r.mine===true);
  onReact(message,mine?null:emoji);
 }
 function place(){
  const target=trigger?.closest('[data-message]')?.querySelector('.staff-bubble');
  if(!target||!dialog.open)return;
  const v=win.visualViewport,box=target.getBoundingClientRect(),size=dialog.getBoundingClientRect();
  const top=(v?.offsetTop||0)+12,left=(v?.offsetLeft||0)+12;
  const height=(v?.height||win.innerHeight)-24,width=(v?.width||win.innerWidth)-24;
  if(!size.width||!size.height)return;
  const x=target.closest('.is-mine')?box.right-size.width:box.left;
  dialog.style.left=Math.max(left,Math.min(x,left+width-size.width))+'px';
  dialog.style.top=Math.max(top,Math.min(box.top-62,top+height-Math.min(size.height,height)))+'px';
  dialog.style.maxHeight=height+'px';
  dialog.classList.add('is-anchored');
 }
 function clearHighlight(){if(highlightTimer!==null)win.clearTimeout(highlightTimer);highlightTimer=null;if(highlight){highlight.element.classList.remove('is-reply-source');if(highlight.tabIndex===null)highlight.element.removeAttribute('tabindex');else highlight.element.setAttribute('tabindex',highlight.tabIndex);}highlight=null;}
 function jumpToSource(id){if(!live())return;const message=getMessage(id);if(!message){if(onMissingSource)onMissingSource(id);else onNotice('messageDeletionUi.sourceNotLoaded',true);return;}if(message.redacted){onNotice('messageDeletionUi.unavailable',true);return;}const target=[...root.querySelectorAll('[data-message]')].find(element=>element.dataset.message===id);if(!target){onNotice('messageDeletionUi.sourceNotLoaded',true);return;}close();highlight={element:target,tabIndex:target.getAttribute('tabindex')};target.tabIndex=-1;target.classList.add('is-reply-source');const reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true||doc.body.classList.contains('reduce-motion');target.scrollIntoView?.({block:'center',behavior:reduced?'auto':'smooth'});target.focus({preventScroll:true});highlightTimer=win.setTimeout(clearHighlight,1600);}
 function cancelPress(){if(timer!==null)win.clearTimeout(timer);timer=null;press=null;}
 function close({restore=true}={}){cancelPress();clearHighlight();selected=null;mode='message';if(dialog.open)dialog.close();dialog.replaceChildren();dialog.classList.remove('is-anchored');dialog.removeAttribute('style');doc.body.classList.remove('staff-message-menu-open');if(restore&&trigger?.isConnected)trigger.focus({preventScroll:true});trigger=null;}
 function show(id,source){if(!live())return;const message=getMessage(id);if(!message)return;cancelPress();if(dialog.open)close();selected=message;trigger=source||root.querySelector('[data-message="'+id+'"] [data-message-actions]');
  dialog.innerHTML=(onReact&&!message.redacted?reactionPicker(message):'')+'<div class="staff-message-selection" dir="auto"><strong>'+esc(message.author_name)+'</strong><p>'+(message.redacted?uiLeaf('staffUi.helperMessageRemoved'):esc(String(message.body||message.preview||'').slice(0,800)))+'</p></div><div class="staff-message-menu-buttons">'+(!message.redacted&&canReply(message)?'<button type="button" data-message-menu="reply">'+uiLeaf('messageDeletionUi.reply')+'</button>':'')+(!message.redacted&&message.body?'<button type="button" data-message-menu="copy">'+uiLeaf('messageDeletionUi.copy')+'</button>':'')+'<button type="button" data-message-menu="self">'+uiLeaf('messageDeletionUi.self')+'</button>'+(message.author_id===actorId&&!message.redacted?'<button type="button" data-message-menu="everyone">'+uiLeaf('messageDeletionUi.everyone')+'</button>':'')+'</div>';
  dialog.setAttribute('aria-label',t('messageDeletionUi.actions'));dialog.showModal();place();doc.body.classList.add('staff-message-menu-open');dialog.querySelector('button')?.focus({preventScroll:true});
 }
 function openConversation(source){if(!live())return;const room=getRoom();if(!room)return;if(dialog.open)close();cancelPress();mode='room';selected={id:room.id};trigger=source;dialog.innerHTML='<div class="staff-message-selection"><strong dir="auto">'+esc(room.title)+'</strong></div><div class="staff-message-menu-buttons">'+(onTheme?'<button type="button" data-message-menu="theme">'+uiLeaf('conversationThemeUi.title')+'</button>':'')+'<button type="button" data-message-menu="clear-self">'+uiLeaf('messageDeletionUi.clearSelf')+'</button>'+(room.canClearEveryone===true?'<button type="button" data-message-menu="clear-everyone">'+uiLeaf('messageDeletionUi.clearEveryone')+'</button>':'')+'</div>';dialog.setAttribute('aria-label',t('messageDeletionUi.chatActions'));dialog.showModal();doc.body.classList.add('staff-message-menu-open');dialog.querySelector('button')?.focus({preventScroll:true});}
 const preventNative=e=>{
  if(e.target.closest('input,textarea,select,[contenteditable="true"],audio,video'))return;
  if(e.target.closest('[data-message],.staff-message-menu,.support-photo,.staff-message-heading'))e.preventDefault();
 };
 const intercept=e=>{
  if(win.performance.now()<blockClickUntil&&e.isTrusted&&e.target.closest('[data-message]')){e.preventDefault();e.stopImmediatePropagation();}
 };
 const click=e=>{
  const chip=e.target.closest('button[data-chat-reaction]');
  if(chip&&!dialog.contains(chip)&&live()){
   const row=chip.closest('[data-message]');
   if(row&&root.contains(row)){e.preventDefault();react(getMessage(row.dataset.message),chip.dataset.chatReaction);}
   return;
  }
  const quote=e.target.closest('button[data-reply-source]');if(quote&&root.contains(quote)){e.preventDefault();jumpToSource(quote.dataset.replySource);return;}const button=e.target.closest('[data-message-actions]');if(button&&root.contains(button)){e.preventDefault();show(button.closest('[data-message]').dataset.message,button);}};
 const down=e=>{blockClickUntil=0;if(press){cancelPress();return;}if(e.pointerType!=='touch'||e.isPrimary===false||e.button&&e.button!==0||e.target.closest('button,a:not(.support-photo),input,textarea,video,audio')||doc.getSelection?.()?.toString())return;const bubble=e.target.closest('[data-message]');if(!bubble||!root.contains(bubble))return;cancelPress();press={x:e.clientX,y:e.clientY,id:bubble.dataset.message,pointer:e.pointerId};timer=win.setTimeout(()=>{const pending=press;cancelPress();if(pending&&live()&&root.contains(bubble)&&bubble.dataset.message===pending.id&&!doc.getSelection?.()?.toString()){blockClickUntil=win.performance.now()+700;show(pending.id,bubble.querySelector('[data-message-actions]'));}},500);};
 const move=e=>{if(press&&(e.pointerId!==press.pointer||Math.hypot(e.clientX-press.x,e.clientY-press.y)>8))cancelPress();};
 const context=e=>{
  preventNative(e);
  const target=e.target.closest('[data-message]');
  if(target&&!dialog.open&&!press&&e.defaultPrevented&&live())show(target.dataset.message,target.querySelector('[data-message-actions]'));
 };
 const navigation=()=>close({restore:false}),hidden=()=>{if(doc.hidden)navigation();};
 dialog.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();close();});
 dialog.addEventListener('click',e=>{if(e.target===dialog){close();return;}
  if(mode==='message'&&selected&&live()){
   const more=e.target.closest('[data-reaction-more]');
   if(more){
    const extra=dialog.querySelector('[data-reaction-extra]');
    extra.hidden=!extra.hidden;more.setAttribute('aria-expanded',String(!extra.hidden));place();return;
   }
   const emoji=e.target.closest('[data-chat-reaction]');
   if(emoji){
    const message=getMessage(selected.id);
    close();react(message,emoji.dataset.chatReaction);return;
   }
  }
  const button=e.target.closest('[data-message-menu]');if(!button||!selected||!live())return;if(mode==='room'){if(button.dataset.messageMenu==='theme'){const source=trigger;close();onTheme?.(source);return;}const room=getRoom(),scope=button.dataset.messageMenu==='clear-everyone'?'everyone':button.dataset.messageMenu==='clear-self'?'self':null;if(!room||room.id!==selected.id||!scope){close();return;}close();if(scope==='self'||room.canClearEveryone===true)onClear(room,scope);return;}const message=getMessage(selected.id),action=button.dataset.messageMenu;if(!message){close();return;}close();if(action==='reply'){if(!message.redacted&&canReply(message))onReply(message);return;}if(action==='self'||action==='everyone'){if(action==='self'||message.author_id===actorId&&!message.redacted)onDelete(message,action);return;}if(action==='copy'&&!message.redacted&&message.body){void(async()=>{try{if(win.navigator.clipboard?.writeText)await win.navigator.clipboard.writeText(message.body);else{const copyFocus=doc.activeElement,input=doc.createElement('textarea');input.value=message.body;input.className='staff-copy-buffer';root.append(input);try{input.select();if(!doc.execCommand?.('copy'))throw Error('copy_denied');}finally{input.remove();if(copyFocus?.isConnected)copyFocus.focus({preventScroll:true});}}if(live())onNotice('messageDeletionUi.copied');}catch{if(live())onNotice('messageDeletionUi.copyFailed',true);}})();}});
 dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return;}if(e.key==='Tab'){const buttons=[...dialog.querySelectorAll('button:not([disabled])')].filter(b=>!b.closest('[hidden]'));if(!buttons.length)return;if(e.shiftKey&&doc.activeElement===buttons[0]){e.preventDefault();buttons.at(-1).focus();}else if(!e.shiftKey&&doc.activeElement===buttons.at(-1)){e.preventDefault();buttons[0].focus();}}});
 const extraBindings=[[root,'selectstart',preventNative],[root,'dragstart',preventNative],[root,'click',intercept,true],[win,'resize',place],[win.visualViewport,'resize',place]];
 for(const [node,name,fn,opts] of extraBindings)node?.addEventListener(name,fn,opts);
 root.addEventListener('click',click);root.addEventListener('pointerdown',down);root.addEventListener('pointermove',move);root.addEventListener('pointerup',cancelPress);root.addEventListener('pointercancel',cancelPress);root.addEventListener('contextmenu',context);root.addEventListener('scroll',cancelPress,true);doc.addEventListener('visibilitychange',hidden);win.addEventListener('pagehide',navigation);win.addEventListener('popstate',navigation);win.addEventListener('hashchange',navigation);
 const off=subscribeLanguage(()=>{if(live()){dialog.setAttribute('aria-label',t(mode==='room'?'messageDeletionUi.chatActions':'messageDeletionUi.actions'));translateUi(dialog);}});
 return{close,openConversation,jumpToSource,dispose(){if(disposed)return;close();disposed=true;off();unbindSwipe?.();for(const [node,name,fn,opts] of extraBindings)node?.removeEventListener(name,fn,opts);root.removeEventListener('click',click);root.removeEventListener('pointerdown',down);root.removeEventListener('pointermove',move);root.removeEventListener('pointerup',cancelPress);root.removeEventListener('pointercancel',cancelPress);root.removeEventListener('contextmenu',context);root.removeEventListener('scroll',cancelPress,true);doc.removeEventListener('visibilitychange',hidden);win.removeEventListener('pagehide',navigation);win.removeEventListener('popstate',navigation);win.removeEventListener('hashchange',navigation);dialog.remove();}};
}
