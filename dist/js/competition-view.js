import{watchDecodedImages}from './image-presentation.js';
import{t}from './i18n.js';
import{uiLeaf,uiAttribute,uiTextAttributes}from './ui.js';
import{esc,closeModal}from './ui.js';
import{reciterInfo}from './quran-reciters.js';
import{listenerRing,medalForRank}from './reciter-ranking-core.js';
import{competitionAvatar,competitionOwn}from './competition-client.js';
import{awardArtwork}from './quran-awards-core.js';
import{ownerVerified,verifyOwner,ownerNeedsMfa}from './owner-auth.js';
import{counterSyncStatus}from './counter-account.js';
import{rankingTime,rankingModal}from './ranking-ui.js';
let entries=[],rings={};
const label=p=>p.mode==='profile'?p.nickname:p.initial;
export function competitionProfilePreview(id){const entry=entries.find(row=>row.id===id);return entry&&['profile','initial'].includes(entry.mode)?label(entry):'';}
const medalRings={gold:'var(--rank-gold)',silver:'var(--rank-silver)',bronze:'var(--rank-bronze)'};
// Only use public board IDs. Never persist the list of participants.
// Keep a returning colour unless it would blend with a neighbouring row.
function boardRings(rows,previous){
 const result=Object.create(null),recent=[],used=new Set();
 const distance=(a,b)=>Math.min(Math.abs(a-b),360-Math.abs(a-b));
 for(const {id,rank} of rows){
  if(medalForRank(rank)||Object.hasOwn(result,id))continue;
  let hash=0;
  for(const ch of id)hash=(Math.imul(hash,31)+ch.charCodeAt(0))>>>0;
  const seed=previous[id]??((Math.imul(hash,2654435761)>>>0)%3600)/10;
  let best=-1,hue=seed;
  // Try a bounded sequence of hues in tenths of a degree. Nearest rows count most.
  for(let i=0;i<32;i++){
   const h=(Math.round(seed*10)+i*1379)%3600/10;
   // Leave the warm metallic range to medal winners.
   if((h>7&&h<88)||used.has(h))continue;
   if(recent.length&&distance(h,recent[0])<70)continue;
   const gap=recent.reduce((n,other,j)=>Math.min(n,distance(h,other)*(j+1)),180);
   if(gap>best){best=gap;hue=h;}
   if(gap>=85||(i===0&&previous[id]!==undefined&&gap>=35))break;
  }
  result[id]=hue;used.add(hue);recent.unshift(hue);if(recent.length>7)recent.pop();
 }
 return result;
}
const participantRing=p=>medalRings[medalForRank(p.rank)]??(rings[p.id]===undefined?listenerRing(p.id):
 'hsl('+rings[p.id]+' 72% var(--rank-tone))');
const listening=p=>['initial','profile'].includes(p.mode)&&Number.isFinite(p.listeningUntil)&&p.listeningUntil>Date.now();
const headphones='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14v-3a8 8 0 0 1 16 0v3M4 12h3v8H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 1-2Zm16 0h-3v8h2a2 2 0 0 0 2-2v-4a2 2 0 0 0-1-2Z"/></svg>';
const radioSignal='<svg viewBox="-3 -3 34 34" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round"><circle cx="14" cy="14" r="3.15" fill="currentColor" stroke="none"/><path d="M8.5 8.5a7.8 7.8 0 0 0 0 11m11-11a7.8 7.8 0 0 1 0 11M5 5a12.7 12.7 0 0 0 0 18M23 5a12.7 12.7 0 0 1 0 18"/></svg>';
const togetherIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 6 0 0 1 14 0v1M16 5a3.5 3.5 0 0 1 0 7m2 2c3 1 4 3 4 6"/></svg>';
const badgeKey=(radio,together)=>together?'releaseUi.together627Title':radio?'teamUi.radioTitle':'rankingUi.listeningQuran';
const playbackBadge=p=>{
 const active=listening(p),together=active&&p.togetherUntil>Date.now(),radio=active&&!together&&p.activeRadio===true;
 return '<span class="competition-listening" role="img" '+uiAttribute(badgeKey(radio,together),{},'aria-label')+(together?' data-listening-together':radio?' data-on-radio':'')+(active?'':' hidden')+'>'+(together?togetherIcon:radio?radioSignal:headphones)+'</span>';
};
const avatar=p=>'<span class="competition-user-face" data-listening-person="'+esc(p.id)+'" style="--listener-ring:'+participantRing(p)+'"><span>'+esc(p.initial)+'</span>'+(p.mode==='profile'&&p.hasPhoto?'<img src="'+esc(competitionAvatar(p.id))+'" alt="" loading="lazy">':'')+playbackBadge(p)+'</span>';
const leaderAwards=p=>{const kinds=[...new Set(Array.isArray(p.awards)?p.awards:[])].filter(k=>k==='week'||k==='month');return kinds.length?'<span class="competition-award-badges" data-count="'+kinds.length+'">'+kinds.map(k=>'<span class="competition-leader-award"><span class="competition-leader-picture competition-leader-'+k+'"><img src="'+awardArtwork(k)+'" alt=""></span><small>'+uiLeaf(k==='week'?'rankingUi.weekLeader':'rankingUi.monthLeader')+'</small></span>').join('')+'</span>':'';};
const person=(p,access)=>{
 const content='<span class="competition-person-identity">'+avatar(p)+'<strong>'+esc(label(p))+'</strong></span>'+leaderAwards(p);
 if(p.guest||!access.owner&&p.id!==access.ownId)return '<span class="competition-person" style="cursor:default">'+content+'</span>';
 return '<button type="button" class="competition-person" data-competition-person="'+esc(p.id)+'" '+uiAttribute(p.mode==='profile'?'rankingUi.profileName':'rankingUi.listenerCard',p.mode==='profile'?{name:p.nickname}:{})+'>'+content+'</button>';
};
// Public non-reciter totals combine radio and group listening. This is a
// shortcut to the station, never a public claim about anyone's listening time.
function picture(p,access){
 if(p.reciter!=='@together')return '<a class="competition-reciter" href="#quran?view=reciters&reciter='+encodeURIComponent(p.reciter)+'" '+uiAttribute('rankingUi.listenName',{name:reciterInfo(p.reciter).name})+'><img class="reciter-portrait" data-image-pending src="./'+esc(reciterInfo(p.reciter).portrait||'assets/person.svg')+'" alt="'+esc(reciterInfo(p.reciter).name)+'" loading="lazy"><small>'+esc(reciterInfo(p.reciter).name)+'</small></a>';
 const mine=p.id===access.ownId;
 if(p.archived||mine&&!p.radioSeconds&&!(listening(p)&&p.activeRadio===true))return '<span class="competition-reciter"><svg class="reciter-portrait" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#19273c"/><g stroke="#f4d89b" stroke-width="3" fill="none" stroke-linecap="round"><path d="M15 37v-6a17 17 0 0 1 34 0v6"/><rect x="14" y="32" width="8" height="14" rx="3"/><rect x="42" y="32" width="8" height="14" rx="3"/><path d="M28 34v5m4-9v13m4-9v5"/></g></svg><small>'+uiLeaf('rankingUi.total')+'</small></span>';
 return '<a class="competition-reciter competition-radio-link" href="#radio?listen=1" '+uiAttribute('teamUi.rsListen',{},'aria-label')+'>'+
  '<svg class="reciter-portrait" viewBox="-6 -6 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">'+
  '<circle cx="14" cy="14" r="5" fill="currentColor" fill-opacity=".12" stroke="none"/>'+
  '<circle cx="14" cy="14" r="2.5" fill="currentColor" stroke="none"/>'+
  '<path d="M8.5 8.5a7.8 7.8 0 0 0 0 11m11-11a7.8 7.8 0 0 1 0 11M5 5a12.7 12.7 0 0 0 0 18M23 5a12.7 12.7 0 0 1 0 18"/></svg>'+
  '<small>'+uiLeaf('teamUi.radioTitle')+(mine?'':'<span class="competition-radio-cta">'+uiLeaf('teamUi.rsListen')+'</span>')+'</small></a>';
}
const podiumTime=seconds=>{const value=Math.max(0,Math.floor(seconds||0));return Math.floor(value/3600)+':'+String(Math.floor(value%3600/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0');};
const score=(person,mode)=>mode==='total'?person.totalSeconds??person.seconds:person.seconds;
const reciterTime=item=>'<span class="competition-reciter-time" data-competition-reciter-time="'+esc(item.reciter)+'" data-rank-ui-seconds="'+item.seconds+'" data-rank-ui-aria aria-label="'+esc(rankingTime(item.seconds))+'">'+esc(podiumTime(item.seconds))+'</span>';
function podiumReciters(person,mode,access){
 if(person.totalSeconds===undefined||person.reciter==='@together')return picture(person,access);
 const items=mode==='total'&&person.reciters?.length?person.reciters:[person];
 const slides=items.map((item,index)=>'<div class="competition-reciter-slide" data-reciter-slide="'+esc(item.reciter)+'" '+uiAttribute('rankingUi.reciterIndex',{index:index+1,count:items.length})+'>'+picture(item,access)+(mode==='total'?reciterTime(item):"<span class=\"competition-reciter-time\">"+uiLeaf("rankingUi.favoriteReciter")+"</span>")+'</div>').join('');
 const pager=items.length>5?"<button type=\"button\" data-slide-step=\"-1\" "+uiAttribute("rankingUi.previousReciter",{},"aria-label")+">‹</button><span data-slide-count></span><button type=\"button\" data-slide-step=\"1\" "+uiAttribute("rankingUi.nextReciter",{},"aria-label")+">›</button>":items.length>1?items.map((_,index)=>'<button type="button" class="competition-reciter-dot" data-slide-index="'+index+'" '+uiAttribute('rankingUi.reciterIndex',{index:index+1,count:items.length})+'></button>').join(''):'';
 return '<div class="competition-reciter-carousel" data-podium-reciter="'+esc(person.id)+"\"><div class=\"competition-reciter-track\" dir=\"ltr\" "+uiAttribute("rankingUi.participantReciters",{},"aria-label")+">"+slides+'</div><div class="competition-reciter-pager">'+pager+'</div></div>';
}
function bindPodiumReciters(host,selected){
 host.querySelectorAll('[data-podium-reciter]').forEach(carousel=>{
  const id=carousel.dataset.podiumReciter,track=carousel.querySelector('.competition-reciter-track'),slides=[...track.children],dots=[...carousel.querySelectorAll('[data-slide-index]')],count=carousel.querySelector('[data-slide-count]'),prev=carousel.querySelector('[data-slide-step="-1"]'),next=carousel.querySelector('[data-slide-step="1"]');
  let current=-1;
  const paint=index=>{
   if(index===current||!slides[index])return;
   current=index;selected.set(id,slides[index].dataset.reciterSlide);
   slides.forEach((slide,i)=>{slide.setAttribute('aria-hidden',String(i!==index));slide.querySelector('a').tabIndex=i===index?0:-1;});
   dots.forEach((dot,i)=>dot.setAttribute('aria-current',String(i===index)));
   if(count)count.textContent=(index+1)+' / '+slides.length;
   if(prev)prev.disabled=index===0;if(next)next.disabled=index===slides.length-1;
  };
  const go=index=>{if(!slides[index])return;track.scrollLeft=index*track.clientWidth;paint(index);};
  go(Math.max(0,slides.findIndex(slide=>slide.dataset.reciterSlide===selected.get(id))));
  track.onscroll=()=>{if(track.clientWidth)paint(Math.round(track.scrollLeft/track.clientWidth));};
  dots.forEach((dot,index)=>dot.onclick=()=>go(index));
  if(prev)prev.onclick=()=>go(current-1);if(next)next.onclick=()=>go(current+1);
 });
}
export const competitionScoreModeButton=mode=>'<button type="button" class="competition-score-mode" data-competition-score-mode aria-pressed="'+(mode==='favorite')+'" '+uiAttribute('rankingUi.favoriteMode')+' '+uiAttribute(mode==='total'?'rankingUi.totalTime':'rankingUi.favoriteReciter',{},'title')+'><svg class="'+(mode==='total'?'is-active':'')+'" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><svg class="'+(mode==='favorite'?'is-active':'')+'" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.8a5.4 5.4 0 0 0-7.6 0L12 6l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6l1.2 1.2L12 21l7.6-7.4 1.2-1.2a5.4 5.4 0 0 0 0-7.6Z"/></svg></button>';
const row=(p,access,mode)=>'<article class="competition-list-row" data-competition-entry="'+esc(p.id)+'" data-competition-rank="'+p.rank+'" data-competition-reciter="'+esc(p.reciter)+'"><b class="competition-place">'+p.rank+'</b>'+picture(p,access)+'<div>'+person(p,access)+'<span class="competition-time" data-rank-ui-seconds="'+score(p,mode)+'" data-rank-ui-text>'+esc(rankingTime(score(p,mode)))+'</span></div></article>';
function radioTime(p,access,mode){
 if(mode!=='total'||p.id!==access.ownId||!Number.isSafeInteger(p.radioSeconds)||p.radioSeconds<=0)return '';
 return '<span class="competition-radio-time">'+(p.reciter==='@together'?'':uiLeaf('ownerUi.radio')+' ')+'<bdi dir="ltr" data-radio-seconds>'+podiumTime(p.radioSeconds)+'</bdi></span>';
}
export function competitionMarkup(rows,access={},mode='total',showModeSwitch=true){
 entries=rows.slice();rings=boardRings(entries,rings);
 if(!entries.length)return "<p class=\"reciter-empty\">"+uiLeaf("rankingUi.listenersWillAppear")+"</p>";
 const top=entries.slice(0,3),hasTotals=top.every(person=>person.totalSeconds!==undefined),showModes=hasTotals||mode==='favorite';
 const podium=top.map((p,i)=>{
  const time=score(p,mode),label=showModes?(mode==='total'?'rankingUi.total':'rankingUi.atThisReciter'):'',full=esc(rankingTime(time));
  return '<article class="competition-card competition-slot-'+(i+1)+' rank-medal-'+medalForRank(p.rank)+'" data-competition-entry="'+esc(p.id)+'" data-competition-rank="'+p.rank+'" data-competition-reciter="'+esc(p.reciter)+'"><span class="competition-place" '+uiTextAttributes('rankingUi.place',{rank:p.rank})+'>'+esc(t('rankingUi.place',{rank:p.rank}))+'</span>'+podiumReciters(p,mode,access)+radioTime(p,access,mode)+person(p,access)+'<b class="competition-time'+(label?' competition-time-emphasis':'')+'" data-rank-ui-seconds="'+time+'" data-rank-ui-aria aria-label="'+full+'" title="'+full+'">'+(label?'<small>'+uiLeaf(label)+'</small>':'')+'<span data-competition-score>'+esc(podiumTime(time))+'</span></b></article>';
 }).join('');
 return "<section class=\"competition-showcase\" "+uiAttribute("rankingUi.firstFiveListeners",{},"aria-label")+"><div class=\"competition-podium competition-podium-"+top.length+'">'+podium+'</div><div class="competition-next">'+entries.slice(3,5).map(p=>row(p,access,mode)).join('')+'</div>'+(top.some((p,i)=>i&&p.rank===top[i-1].rank)?'<p class="rank-tie-note">'+uiLeaf(mode==='total'&&hasTotals?'rankingUi.tiesTotalTime':'rankingUi.tiesTime')+'</p>':'')+"<div class=\"competition-rating-actions\"><button type=\"button\" class=\"button secondary rank-open-all\" id=\"competition-all\">"+uiLeaf("rankingUi.allRanking")+"<span>"+entries.length+'</span></button>'+(showModeSwitch&&showModes?competitionScoreModeButton(mode):'')+'</div></section>';
}
// Match only the viewer's public ranking ID. Showing a guest marker never
// grants the profile access reserved for a signed-in account.
function markViewer(root,id){
 const previous=root.querySelector('[data-competition-entry][aria-current="true"]');
 if(previous&&previous.dataset.competitionEntry===id)return;
 if(previous){
  previous.removeAttribute('aria-current');
  previous.querySelector('.competition-self-label')?.remove();
 }
 if(!id)return;
 const card=Array.from(root.querySelectorAll('[data-competition-entry]')).find(el=>el.dataset.competitionEntry===id);
 if(!card)return;
 card.setAttribute('aria-current','true');
 card.querySelector('.competition-person-identity').insertAdjacentHTML('beforeend','<small class="competition-self-label">'+uiLeaf('supportUi.you')+'</small>');
 const list=card.closest('.competition-full-list');
 if(!list||list.hasAttribute('data-positioned')||list.scrollTop!==0)return;
 list.dataset.positioned='';
 // Use the row's real position (ties, wrapped text, awards), never its rank.
 const center=card.offsetTop+(card.offsetHeight-list.clientHeight)/2;
 list.scrollTop=Math.max(0,Math.min(center,list.scrollHeight-list.clientHeight));
}
export function bindCompetitionView(host,access={},mode='total',selected=new Map(),toggleMode=()=>{}){
 const viewer=access.viewerId&&entries.find(p=>p.id===access.viewerId&&!!p.guest===!!access.viewerGuest);
 markViewer(host,viewer?.id);
 // A list may already be open when the viewer identity arrives or changes.
 const list=host.ownerDocument?.querySelector('#modal[open] .competition-full-list');
 if(list&&!host.contains(list))markViewer(list,viewer?.id);
 watchDecodedImages(host);
 if(mode==='total')bindPodiumReciters(host,selected);
 const toggle=host.querySelector('[data-competition-score-mode]');if(toggle)toggle.onclick=toggleMode;
 host.querySelectorAll('.competition-user-face img').forEach(image=>image.onerror=()=>image.remove());
 let selection=0;
 host.querySelectorAll('[data-competition-person]').forEach(button=>button.onclick=async()=>{
  let p=entries.find(item=>item.id===button.dataset.competitionPerson);if(!p)return;
  const request=++selection;
  if(access.owner){
   const origin=location.hash,account=counterSyncStatus().userId;
   const owner=ownerVerified()||await verifyOwner().catch(()=>false);
   if(request!==selection||location.hash!==origin||counterSyncStatus().userId!==account||!button.isConnected||
    (host.id==='modal-content'&&!document.getElementById('modal')?.open))return;
   p=entries.find(item=>item.id===button.dataset.competitionPerson);if(!p)return;
   if((owner&&ownerVerified())||ownerNeedsMfa()){
    const selected=document.querySelector('[data-competition-period][aria-pressed="true"]')?.dataset.competitionPeriod;
    const params=new URLSearchParams(origin.split('?')[1]||'');
    if(selected&&params.has('period')&&params.get('period')!==selected){
     params.set('period',selected);history.replaceState(history.state,'','#quran?'+params);
    }
    const back=location.hash;
    const target='#admin?view=profile&listener='+encodeURIComponent(p.id);
    history.pushState({salahRankProfileBack:back},'',target);
    closeModal();window.dispatchEvent(new Event('hashchange'));
    return;
   }
  }
  if(!counterSyncStatus().signedIn||competitionOwn()?.id!==p.id)return;
  rankingModal('<div class="modal-head"><h2>'+(p.mode==='profile'?esc(p.nickname):uiLeaf('rankingUi.nicknameHidden'))+"</h2><button class=\"text-button\" data-close>"+uiLeaf("rankingUi.close")+"</button></div>"+avatar(p)+'<p data-rank-ui-listened="'+score(p,mode)+'">'+esc(t('rankingUi.timeListened',{time:rankingTime(score(p,mode))}))+'</p>'+(p.mode==='initial'?"<p class=\"muted\">"+uiLeaf("rankingUi.listenerAnonymous")+"</p>":''));});
 const all=host.querySelector('#competition-all');
 if(all)all.onclick=()=>{
  rankingModal('<div class="competition-full-panel"><div class="modal-head"><h2>'+uiLeaf('rankingUi.salahTop')+
   '</h2><button class="text-button" data-close>'+uiLeaf('rankingUi.close')+'</button></div>'+
   '<div class="competition-full-list" tabindex="0">'+entries.map(p=>row(p,access,mode)).join('')+'</div></div>');
  const root=document.getElementById('modal-content');
  const list=root.querySelector('.competition-full-list');
  // Identity can arrive later. Never move a list the listener has started browsing.
  list.addEventListener('scroll',()=>{list.dataset.positioned='';},{once:true});
  root.querySelectorAll('a').forEach(link=>link.onclick=closeModal);
  bindCompetitionView(root,access,mode);
 };
}

export function updateCompetitionTimes(host,rows,mode='total'){
 entries=rows.slice();const results=new Map(entries.map(p=>[p.id,p]));
 for(const root of [host,document.getElementById('modal-content')]){
  if(!root)continue;
  for(const face of root.querySelectorAll('[data-listening-person]')){
   const p=results.get(face.dataset.listeningPerson),badge=face.querySelector('.competition-listening');if(!badge)continue;
   badge.hidden=!p||!listening(p);
   const together=!badge.hidden&&p.togetherUntil>Date.now(),radio=!badge.hidden&&!together&&p.activeRadio===true;
   if(radio!==badge.hasAttribute('data-on-radio')||together!==badge.hasAttribute('data-listening-together')){
    badge.toggleAttribute('data-listening-together',together);
    badge.toggleAttribute('data-on-radio',radio);
    badge.setAttribute('data-i18n-aria-label',badgeKey(radio,together));
    badge.setAttribute('aria-label',t(badgeKey(radio,together)));
    badge.innerHTML=together?togetherIcon:radio?radioSignal:headphones;
   }
  }
  for(const card of root.querySelectorAll('[data-competition-entry]')){
   const person=results.get(card.dataset.competitionEntry),time=card.querySelector('.competition-time');
   if(!person||!time)continue;
   if(person.radioSeconds>0){
    const radio=card.querySelector('[data-radio-seconds]'),text=podiumTime(person.radioSeconds);
    if(radio&&radio.textContent!==text)radio.textContent=text;
   }
   const seconds=score(person,mode),full=rankingTime(seconds),value=card.classList.contains('competition-card')?podiumTime(seconds):full,number=time.querySelector('[data-competition-score]')||time;
   time.dataset.rankUiSeconds=String(seconds);if(number.textContent!==value)number.textContent=value;
   if(time.getAttribute('aria-label')!==full){time.setAttribute('aria-label',full);time.title=full;}
   if(mode==='total'&&person.reciters?.length){
    const times=new Map(person.reciters.map(item=>[item.reciter,item.seconds]));
    for(const label of card.querySelectorAll('[data-competition-reciter-time]')){
     const value=times.get(label.dataset.competitionReciterTime);if(value===undefined)continue;
     const text=podiumTime(value);label.dataset.rankUiSeconds=String(value);if(label.textContent!==text){label.textContent=text;label.setAttribute('aria-label',rankingTime(value));}
    }
   }
  }
 }
}
