import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import{Window}from '../tests/staff/node_modules/happy-dom/lib/index.js';
import{illustratedReleaseMarkup,bindIllustratedRelease}from '../dist/js/release-gallery.js';
import{ownerUserCard,bindOwnerAvatarPreview}from '../dist/js/owner-user-card.js';
import{APP_VERSION,APP_CHANGES,APP_ANNOUNCEMENT,APP_NEWS_UNTIL}from '../dist/js/app-release.js';
import{releaseFeatureForChange}from '../dist/js/release-illustrations.js';
import{releaseHighlightActive,releaseHighlightMarkup,bindReleaseHighlight}from '../dist/js/release-highlight.js';
import{showAppRelease,hasSeenAnnouncement}from '../dist/js/pwa-updates.js';
import{setInterfaceLanguage,t}from '../dist/js/i18n.js';

const w=new Window({url:'https://example.invalid/'}),doc=w.document;
Object.assign(globalThis,{window:w,document:doc,localStorage:w.localStorage,Event:w.Event});
globalThis.matchMedia=()=>({matches:true});
const root=doc.createElement('div');doc.body.append(root);root.innerHTML=illustratedReleaseMarkup(341);
const cards=[...root.querySelectorAll('.release-feature')];assert.equal(cards.length,6);
assert.equal(cards[0].querySelector('h3').textContent,'Новые награды');
assert.ok(!/ч[её]тк|мутн/i.test(root.textContent));
assert.doesNotMatch(root.textContent,/подписк|поддержк|оплат|списани/iu);
assert.ok(root.textContent.includes('приглашённых тестировщиков')&&root.textContent.includes('Общий выпуск'));
assert.ok(!root.textContent.includes('владельца'));
for(const img of root.querySelectorAll('img')){
 const src=img.getAttribute('src');assert.ok(!src.includes('undefined'));
 await fs.access(new URL('../dist/'+src.replace(/^\.\//,''),import.meta.url));
}
assert.equal(root.querySelectorAll('.release-city-pair img[src^="./assets/updates/"]').length,2,'News uses small public thumbnails, not full optional city pairs');
const strip=root.querySelector('.release-gallery-strip');Object.defineProperty(strip,'clientWidth',{value:320});strip.scrollTo=({left})=>{strip.scrollLeft=left;};
bindIllustratedRelease(root);
assert.equal(cards.filter(x=>!x.inert).length,1);
root.querySelector('[data-release-next]').click();assert.equal(root.querySelector('[data-release-page]').textContent,'2/6');assert.equal(cards[0].inert,true);assert.equal(cards[1].inert,false);
strip.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}));assert.equal(root.querySelector('[data-release-page]').textContent,'1/6');assert.equal(root.querySelector('[data-release-prev]').disabled,true);
const novemberNews=illustratedReleaseMarkup(342);root.innerHTML=novemberNews;assert.equal(root.querySelectorAll('.release-feature').length,2);assert.ok(root.textContent.includes('Ноябрь в календаре Тюмени'));assert.ok(root.textContent.includes('таблицы 2025 года'));assert.equal(root.querySelectorAll('svg').length,1);

// Owner's545 report: a one-card dialog has no paging actions or extra focus
// stop; retain the real description, artwork, accessibility and motion binding.
setInterfaceLanguage('ru');
root.innerHTML=illustratedReleaseMarkup(545,['Без интернета: автоматическое сохранение текстов Корана, выбранного перевода, мусхафа и доступного расписания города.']);
const onlyNews=root.querySelector('.release-feature'),onlyArt=onlyNews.querySelector('img'),onlyDescription=onlyNews.querySelector('p').textContent;
assert.equal(root.querySelectorAll('.release-feature').length,1);
assert.equal(root.querySelector('.release-gallery-controls,[data-release-prev],[data-release-next],[data-release-page]'),null,'One real news card has no paging rail,including1/1');
assert.equal(root.querySelector('.release-gallery-strip').getAttribute('tabindex'),null,'There is no empty carousel keyboard stop');
bindIllustratedRelease(root);assert.equal(onlyNews.inert,false);assert.equal(onlyNews.getAttribute('aria-hidden'),'false');
assert.equal(onlyArt.getAttribute('src'),'./assets/updates/quran-offline-502.svg');
assert.equal(onlyDescription,'В открытом приложении при наличии связи SALAH готовит Коран, выбранный перевод, офлайн-мусхаф и доступное расписание выбранного города. Азкары уже входят в приложение. Аудио не скачивается. Автосохранение можно выключить: Настройки → Данные.','The owner explicitly retained this explanation');
const singleStyle=doc.createElement('style');singleStyle.textContent=await fs.readFile(new URL('../dist/css/quran-awards.css',import.meta.url),'utf8');doc.head.append(singleStyle);
assert.equal(w.getComputedStyle(onlyNews).maxHeight,'none','The one-card body is not clipped into another scrolling viewport');
assert.equal(w.getComputedStyle(root.querySelector('.release-gallery-strip')).display,'block');singleStyle.remove();
for(const language of['ru','en','az','tg','uz','kk','de','ar']){setInterfaceLanguage(language);assert.equal(root.querySelector('.release-feature'),onlyNews);assert.equal(onlyNews.querySelector('img'),onlyArt);assert.equal(onlyNews.querySelector('p').textContent,t('releaseUi.autoOfflineText'));assert.equal(root.querySelector('[data-release-page]'),null);}
setInterfaceLanguage('ru');

const geoNews=illustratedReleaseMarkup(343);root.innerHTML=geoNews;assert.equal(root.querySelectorAll('.release-feature').length,2);assert.ok(root.textContent.includes('Первое место — выше'));assert.ok(root.textContent.includes('обновления приложения через Google Play'));
root.innerHTML=illustratedReleaseMarkup(346);assert.equal(root.querySelectorAll('.release-feature').length,1);assert.ok(root.textContent.includes('резервный источник'));assert.equal(root.querySelectorAll('svg').length,1);
root.innerHTML=illustratedReleaseMarkup(347);assert.equal(root.querySelectorAll('.release-feature').length,1);assert.equal(root.querySelector('h3').textContent,'Новые чтецы');assert.equal(root.querySelectorAll('.release-new-readers img').length,5);assert.ok(root.textContent.includes('109 сур'));for(const img of root.querySelectorAll('.release-new-readers img'))await fs.access(new URL('../dist/'+img.getAttribute('src').replace(/^\.\//,''),import.meta.url));
root.innerHTML=illustratedReleaseMarkup(348);assert.equal(root.querySelectorAll('.release-feature').length,3);assert.equal(root.querySelectorAll('.release-new-readers img').length,13);assert.equal(root.querySelectorAll('.release-reader-quartet').length,2);assert.ok(root.textContent.includes('46 чтецов'));for(const img of root.querySelectorAll('.release-new-readers img'))await fs.access(new URL('../dist/'+img.getAttribute('src').replace(/^\.\//,''),import.meta.url));
root.innerHTML=illustratedReleaseMarkup(349);assert.equal(root.querySelectorAll('.release-feature').length,4);assert.equal(root.querySelectorAll('.release-new-readers img').length,13);assert.ok(root.textContent.includes('Первые три дня'));assert.ok(root.textContent.includes('30 дней'));assert.equal(root.querySelectorAll('img[src="./assets/reciters/raadalkurdi-v349.png"]').length,1);

// Payment and provider-review work is not a public announcement yet.
for(const version of [335,339,340,341,372,999]){root.innerHTML=illustratedReleaseMarkup(version,['Поддержка SALAH: кнопка отмены подписки. Приём платежей пока выключен.']);assert.doesNotMatch(root.textContent,/подписк|поддержк|оплат|плат[её]ж|списани|yookassa/iu);}
const {publicReleaseChanges,validatedRelease}=await import('../dist/js/pwa-updates.js');
assert.deepEqual(publicReleaseChanges(['Улучшен мусхаф','Подписка SALAH','Кнопка отмены и отвязки способа оплаты','ЮKassa: проверка','owner private']),['Улучшен мусхаф']);
assert.deepEqual(publicReleaseChanges(['Расписание намаза доступно без интернета.','Намаз: сохранение расписания.','Автоматическое списание средств.']),['Расписание намаза доступно без интернета.','Намаз: сохранение расписания.']);
assert.equal(validatedRelease({version:372,date:'2026-10-18',changes:['Поддержка SALAH: кнопка отмены подписки']}),null);

const future=illustratedReleaseMarkup(350,['<img src=x onerror=alert(1)>','Изменение','owner private']);root.innerHTML=future;
assert.equal(root.querySelectorAll('.release-feature').length,2);assert.equal(root.querySelectorAll('img[src="x"]').length,0);assert.ok(!root.textContent.includes('owner private'));

// Preserve the previous Top carousel's motion contract as a fixture.
root.innerHTML=illustratedReleaseMarkup(APP_ANNOUNCEMENT.version,["Топ SALAH: часы показывают общее время, сердце — время любимого чтеца. В режиме часов листайте портреты внутри карточек пьедестала. Места пересчитываются по времени выбранного режима."]);
assert.equal(root.querySelectorAll('.release-feature').length,1);assert.ok(root.textContent.includes('Листайте чтецов в Топе SALAH'));
const topPreview=root.querySelector('.release-top-demo'),topTrack=topPreview.querySelector('.release-top-demo-track');
assert.equal(topTrack.querySelectorAll('img').length,2);
assert.equal(topTrack.querySelectorAll('figure').length,2);
assert.ok(!topTrack.querySelector('.release-top-demo-total'),'The combined time must stay outside the animated track');
assert.equal(topPreview.querySelector('.release-top-demo-total strong').textContent,'33:08:37');
assert.equal(topPreview.querySelectorAll('.release-top-demo-toggle svg').length,2);
const releaseStyles=await fs.readFile(new URL('../dist/css/quran-awards.css',import.meta.url),'utf8');
assert.ok(topPreview.classList.contains('release-motion-preview'));
assert.equal(topPreview.querySelectorAll('[data-release-motion-part]').length,2);
assert.match(releaseStyles,/animation:var\(--release-motion-keyframes\) 3s [^}]+ infinite alternate both var\(--release-motion-state\)/);
assert.match(releaseStyles,/\.release-feature\[aria-hidden="false"\] \.release-motion-preview\{--release-motion-state:running\}/);
assert.match(releaseStyles,/#modal:not\(\[open\]\) \.release-motion-preview\{--release-motion-state:paused\}/);
assert.match(releaseStyles,/prefers-reduced-motion:reduce\)\{\.release-motion-preview [^}]+animation:none/);
for(const old of ['Восемь новых чтецов','Азкары в вашем ритме','Алфавит для скачивания','Онлайн-занятия','Буквы со звуком'])assert.ok(!root.textContent.includes(old));
assert.equal(root.querySelectorAll('.release-coming-button:disabled').length,0);
for(const feature of root.querySelectorAll('.release-feature'))assert.ok(feature.querySelector('img'),'Every current major feature card needs a real screenshot, portrait or artwork');
for(const img of root.querySelectorAll('img'))await fs.access(new URL('../dist/'+img.getAttribute('src').replace(/^\.\//,''),import.meta.url));
for(const change of APP_CHANGES)assert.ok(releaseFeatureForChange(change),'Assign feature-specific artwork before publishing: '+change);
root.innerHTML=illustratedReleaseMarkup(APP_VERSION,APP_CHANGES);assert.equal(root.querySelectorAll('.release-feature').length,APP_CHANGES.length);for(const feature of root.querySelectorAll('.release-feature'))assert.ok(feature.querySelector('.release-new-art img'),'Current release notes need pictures, not generic book icons');for(const img of root.querySelectorAll('.release-new-art img'))await fs.access(new URL('../dist/'+img.getAttribute('src').replace(/^\.\//,''),import.meta.url));
const public499=[
 'Ночной учёт: после 90 минут без действий приостанавливается только учёт в Топе. Чтение и личная история продолжаются. Кнопка «Я слушаю» возобновляет учёт.',
 'Регистрация для гостей: понятные имена вроде «Гость · Янтарь» и мягкое предложение сохранить прослушанное в профиле. Слушать Коран можно и без регистрации.'
];
assert.deepEqual(public499.map(releaseFeatureForChange),['night-credit-499','guest-registration-499']);
root.innerHTML=illustratedReleaseMarkup(499,public499);const features499=[...root.querySelectorAll('.release-feature')];assert.equal(features499.length,2);
assert.deepEqual(features499.map(feature=>feature.querySelector('h3').textContent),['Ночью чтение продолжается','Сохраните прослушанное']);
assert.equal(root.querySelectorAll('.release-motion-preview').length,2,'Both499 public features use the shared looping animation');
assert.ok(root.querySelector('.release-night-credit [data-release-motion-part]'));assert.ok(root.querySelector('.release-guest-registration [data-release-motion-part]'));
assert.equal(root.querySelector('.release-night-credit strong').parentElement.style.opacity,'0','Reduced motion keeps the SVG paused-Top explanation visible instead of covering it with the resumed-state overlay');
assert.doesNotMatch(root.textContent,/владел|админ|город|географ|местност|Своя атмосфера|Короткое напоминание/iu,'Only the two new public499 features belong in this news');
for(const part of root.querySelectorAll('[data-release-motion-part]'))assert.ok(releaseStyles.includes('@keyframes '+part.style.getPropertyValue('--release-motion-keyframes')),'New parts reuse the shared stylesheet and its active/hidden/reduced-motion lifecycle');
let total499ArtBytes=0;
for(const [name,required]of [['night-credit-499',['90 мин','Топ SALAH','Учёт на паузе','Я слушаю','Чтение и личная история','Звук не ставится на паузу']],['guest-registration-499',['Этот браузер','Гость · Янтарь','Создать аккаунт или войти','Не сейчас','без регистрации']]]){
 const file=new URL('../dist/assets/updates/'+name+'.svg',import.meta.url),art=await fs.readFile(file,'utf8');total499ArtBytes+=Buffer.byteLength(art);
 assert.match(art,/<svg\b/);assert.match(art,/<title\b/);assert.match(art,/<desc\b/);for(const phrase of required)assert.ok(art.includes(phrase),name+': feature-specific illustration includes '+phrase);
 assert.doesNotMatch(art,/<(?:script|animate|animateTransform|animateMotion|set|foreignObject)\b|(?:href|xlink:href)=["']https?:/iu,'No independent SVG animation or external media can bypass shared motion controls');
}
assert.ok(total499ArtBytes<16384,'Two vector illustrations leave the tight Android update budget intact');
const deadline=Date.parse(APP_NEWS_UNTIL);assert.ok(releaseHighlightActive(deadline-1));assert.equal(releaseHighlightActive(deadline),false);assert.equal(releaseHighlightActive(deadline+86400000),false);assert.equal(releaseHighlightMarkup(deadline),'');
const realNow=Date.now;
for(const now of [deadline-1000,deadline,deadline+86400000])for(const home of [true,false])assert.equal(releaseHighlightMarkup(now,{home}),'','Obsolete promotion stays absent regardless of location, receipt or news deadline');
const releaseModal=doc.createElement('dialog');releaseModal.id='modal';releaseModal.innerHTML='<div id="modal-content"></div>';doc.body.append(releaseModal);
try{
 Date.now=()=>deadline-1000;bindReleaseHighlight(root);
 assert.equal(root.querySelector('[data-release-highlight]'),null,'No large update banner on Home');
 showAppRelease(APP_ANNOUNCEMENT);assert.equal(releaseModal.open,true,'The explicit historical announcement remains available');
 assert.equal(hasSeenAnnouncement(),false,'Showing news does not acknowledge it');
 releaseModal.close();assert.equal(hasSeenAnnouncement(),false,'Closing without the confirmation leaves the news unacknowledged');
 showAppRelease(APP_ANNOUNCEMENT);assert.equal(releaseModal.open,true);
 if([636,637,638].includes(APP_ANNOUNCEMENT.version)){
  assert.equal(releaseModal.querySelectorAll('[data-theme-tour]').length,1);
  assert.equal(releaseModal.querySelectorAll('[data-home-choice] input').length,2);
  assert.equal(hasSeenAnnouncement(),false);
 }else if(APP_ANNOUNCEMENT.version===627){
  assert.equal(releaseModal.querySelectorAll('[data-news-topic]').length,5);
  assert.equal(releaseModal.querySelectorAll('.news-reactions button').length,25);
  assert.equal(releaseModal.querySelector('[data-release-page]').textContent,'1/5');
  assert.ok(releaseModal.textContent.includes('Радио SALAH'));
  assert.ok(releaseModal.textContent.includes('Пятничная хутба'));
  const ajr=releaseModal.querySelector('[data-news-topic="ajr"]');
  assert.equal(ajr.querySelector('h3').textContent,'Аджр');
  assert.ok(ajr.querySelector('.release-motion-preview .ajr-light'));
  for(const part of ajr.querySelectorAll('[data-release-motion-part]'))assert.ok(releaseStyles.includes('@keyframes '+part.style.getPropertyValue('--release-motion-keyframes')));
 }else if(APP_ANNOUNCEMENT.version===600){
  const story=releaseModal.querySelector('[data-story-news]'),qr=releaseModal.querySelector('[data-qr-news]');
  assert.equal(releaseModal.querySelectorAll('.release-feature').length,2);
  assert.equal(story.getAttribute('aria-hidden'),'false');
  assert.equal(story.querySelector('.guide-story-icon img').getAttribute('src'),'./icon-192.png');
  assert.equal(story.querySelector('[data-story-open]').hidden,false);
  assert.equal(releaseModal.querySelectorAll('[data-release-motion-part]').length,2);
  releaseModal.querySelector('[data-release-next]').click();
  for(const lang of ['en','az','tg','uz','kk','de','ar','ru']){
   setInterfaceLanguage(lang);
   assert.equal(story.querySelector('h3').textContent,t('videoStories.guideTitle'));
   assert.equal(story.querySelector('[data-story-open]').textContent,t('videoStories.guideOpen'));
   assert.equal(qr.getAttribute('aria-hidden'),'false');
   assert.equal(qr.querySelector('h3').textContent,t('videoStories.inviteTitle'));
   assert.ok(qr.textContent.includes(t('referralUi.ajr')));
   assert.equal(hasSeenAnnouncement(),false);
  }
 }else if(APP_ANNOUNCEMENT.version===583){
  assert.equal(releaseModal.querySelectorAll('.release-feature').length,1);
  const selected=releaseModal.querySelector('[data-story-news]'),picture=selected.querySelector('img');
  assert.equal(selected.querySelectorAll('.release-motion-preview [data-release-motion-part]').length,5);
  for(const lang of ['en','az','tg','uz','kk','de','ar','ru']){
   setInterfaceLanguage(lang);assert.equal(selected.querySelector('img'),picture);
   assert.equal(selected.querySelector('h3').textContent,t('videoStories.newsTitle'));
   assert.ok(selected.querySelector('p').textContent.includes('🔥'));assert.equal(hasSeenAnnouncement(),false);
  }
 }else if(APP_ANNOUNCEMENT.version===523){
  assert.equal(releaseModal.querySelectorAll('.release-feature').length,1);assert.equal(releaseModal.querySelectorAll('[data-theme-news]').length,1);assert.equal(releaseModal.querySelectorAll('.release-theme-scene').length,8);assert.equal(releaseModal.querySelectorAll('.release-motion-preview').length,1);
  const selected=releaseModal.querySelector('[data-theme-news]'),picture=selected.querySelector('img'),track=selected.querySelector('[data-release-motion-part]'),confirmation=releaseModal.querySelector('[data-close]');confirmation.focus();
  assert.equal(track.style.getPropertyValue('--release-motion-keyframes'),'release-theme-tour');
  for(const language of['ru','en','az','tg','uz','kk','de','ar']){setInterfaceLanguage(language);assert.equal(releaseModal.querySelector('[data-theme-news]'),selected);assert.equal(selected.querySelector('img'),picture);assert.equal(selected.querySelector('h3').textContent,t('conversationThemeUi.newsTitle'));assert.equal(selected.querySelector('p').textContent,t('conversationThemeUi.newsText'));assert.equal(doc.activeElement,confirmation);assert.equal(hasSeenAnnouncement(),false);}
  setInterfaceLanguage('ru');assert.doesNotMatch(releaseModal.textContent,/Стеклянные панели|Ответы и удаление|Небо в вашем городе|Радио|Тафсир/iu,'Only the newly requested themes belong in523 news');
 }else if(APP_ANNOUNCEMENT.version===515){
  assert.equal(releaseModal.querySelectorAll('.release-feature').length,2);
  assert.deepEqual([...releaseModal.querySelectorAll('[data-experience-release]')].map(card=>card.dataset.experienceRelease),['glass-controls-515','message-actions-515']);
  assert.equal(releaseModal.querySelectorAll('.release-motion-preview').length,0,'Static UI artwork has no independent motion');
  releaseModal.querySelector('[data-release-next]').click();
  const selected=releaseModal.querySelector('.release-feature[aria-hidden="false"]'),picture=selected.querySelector('img'),confirmation=releaseModal.querySelector('[data-close]');confirmation.focus();
  for(const language of['ru','en','az','tg','uz','kk','de','ar']){setInterfaceLanguage(language);assert.equal(releaseModal.querySelector('.release-feature[aria-hidden="false"]'),selected);assert.equal(selected.querySelector('img'),picture);assert.equal(selected.querySelector('h3').textContent,t('experienceReleaseUi.messagesTitle'));assert.equal(selected.querySelector('p').textContent,t('experienceReleaseUi.messagesText'));assert.equal(doc.activeElement,confirmation);assert.equal(hasSeenAnnouncement(),false);}
  setInterfaceLanguage('ru');assert.doesNotMatch(releaseModal.textContent,/Чёткие обои на главной|Короткое напоминание каждый день|Коран всегда рядом|Расписание без сети|Ясир|Солнц|Лун|Тафсир/iu,'New515 news contains only its own feature families');
 }else if(APP_ANNOUNCEMENT.version===505){
  assert.equal(releaseModal.querySelectorAll('.release-feature').length,1);const selected=releaseModal.querySelector('.release-feature[aria-hidden="false"]'),picture=selected.querySelector('img'),confirmation=releaseModal.querySelector('[data-close]');confirmation.focus();assert.equal(picture.getAttribute('src'),'./wallpapers/makkah/day-v1.webp');assert.deepEqual([...selected.querySelectorAll('.release-basic-background-preview img')].map(p=>p.getAttribute('src')),['./wallpapers/makkah/day-v1.webp','./wallpapers/makkah/night-v1.webp']);assert.equal(selected.querySelectorAll('.release-basic-background-preview [data-release-motion-part]').length,1);assert.equal(selected.querySelector('[data-sky-part],.release-sky-preview,canvas,svg'),null,'Closed advanced sky is absent from the current public news');
  for(const language of['ru','en','az','tg','uz','kk','de','ar']){setInterfaceLanguage(language);assert.equal(releaseModal.querySelector('.release-feature'),selected);assert.equal(selected.querySelector('img'),picture);assert.equal(selected.querySelector('h3').textContent,t('skyReleaseUi.title'));assert.equal(selected.querySelector('p').textContent,t('skyReleaseUi.text'));assert.equal(doc.activeElement,confirmation);assert.equal(hasSeenAnnouncement(),false);}
  setInterfaceLanguage('ru');assert.ok(releaseModal.textContent.includes('Чёткие обои на главной'));assert.doesNotMatch(releaseModal.textContent,/Солнц|Лун|рассвет|закат|туман|облак|погод|Коран всегда рядом|Расписание без сети|Ваше скачанное чтение|SALAH на вашем языке|Переводы смыслов с источниками|Ночью чтение продолжается|Сохраните прослушанное/);
 }else if(APP_ANNOUNCEMENT.version===502){
  assert.equal(releaseModal.querySelectorAll('.release-feature').length,3);assert.equal(releaseModal.querySelectorAll('.release-motion-preview').length,3);assert.equal(releaseModal.querySelectorAll('.release-offline-preview [data-release-motion-part]').length,3);
  releaseModal.querySelector('[data-release-next]').click();const selected=releaseModal.querySelector('.release-feature[aria-hidden="false"]'),picture=selected.querySelector('img'),confirmation=releaseModal.querySelector('[data-close]');confirmation.focus();
  for(const language of['ru','en','az','tg','uz','kk','de','ar']){setInterfaceLanguage(language);assert.equal(releaseModal.querySelector('.release-feature[aria-hidden="false"]'),selected);assert.equal(selected.querySelector('img'),picture);assert.equal(selected.querySelector('h3').textContent,t('offlineReleaseUi.prayerTitle'));assert.equal(doc.activeElement,confirmation);assert.equal(hasSeenAnnouncement(),false);}
  setInterfaceLanguage('ru');assert.ok(releaseModal.textContent.includes('Коран всегда рядом'));assert.ok(releaseModal.textContent.includes('Расписание без сети'));assert.ok(releaseModal.textContent.includes('Ваше скачанное чтение'));assert.doesNotMatch(releaseModal.textContent,/SALAH на вашем языке|Переводы смыслов с источниками|Ночью чтение продолжается|Сохраните прослушанное/);
  for(const name of['quran-offline-502','prayer-offline-502','audio-offline-502']){const svg=await fs.readFile(new URL('../dist/assets/updates/'+name+'.svg',import.meta.url),'utf8');assert.match(svg,/<title\b/);assert.match(svg,/<desc\b/);assert.doesNotMatch(svg,/<(?:script|animate|animateTransform|animateMotion|set|foreignObject)\b|(?:href|xlink:href)=["']https?:/iu);assert.ok(Buffer.byteLength(svg)<10000);}
 }else if(APP_ANNOUNCEMENT.version===501){
  assert.equal(releaseModal.querySelectorAll('.release-feature').length,2);assert.equal(releaseModal.querySelectorAll('.release-motion-preview').length,2);assert.ok(releaseModal.querySelectorAll('.release-interface-preview [data-release-motion-part]').length===2);
  releaseModal.querySelector('[data-release-next]').click();const selected=releaseModal.querySelector('.release-feature[aria-hidden="false"]'),picture=selected.querySelector('img'),confirmation=releaseModal.querySelector('[data-close]');confirmation.focus();
  for(const language of['ru','en','az','tg','uz','kk','de','ar']){setInterfaceLanguage(language);assert.equal(releaseModal.querySelector('.release-feature[aria-hidden="false"]'),selected);assert.equal(selected.querySelector('img'),picture);assert.equal(releaseModal.querySelector('[data-release-page]').textContent,'2/2');assert.equal(selected.querySelector('h3').textContent,t('releaseUi.translationsTitle'));assert.equal(doc.activeElement,confirmation);assert.equal(hasSeenAnnouncement(),false);}
  setInterfaceLanguage('ru');assert.ok(releaseModal.textContent.includes('SALAH на вашем языке'));assert.ok(releaseModal.textContent.includes('Переводы смыслов с источниками'));assert.doesNotMatch(releaseModal.textContent,/Ночью чтение продолжается|Сохраните прослушанное|Короткое напоминание каждый день/);
  for(const name of['interface-languages-501','quran-translations-501']){const svg=await fs.readFile(new URL('../dist/assets/updates/'+name+'.svg',import.meta.url),'utf8');assert.match(svg,/<title\b/);assert.match(svg,/<desc\b/);assert.doesNotMatch(svg,/<(?:script|animate|animateTransform|animateMotion|set|foreignObject)\b|(?:href|xlink:href)=["']https?:/iu);assert.ok(Buffer.byteLength(svg)<10000);}
 }else if(APP_ANNOUNCEMENT.version===499){
  assert.ok(releaseModal.textContent.includes('Ночью чтение продолжается'));assert.ok(releaseModal.textContent.includes('Сохраните прослушанное'));assert.ok(!releaseModal.textContent.includes('Короткое напоминание каждый день'));
  assert.equal(releaseModal.querySelectorAll('.release-feature').length,2);assert.equal(releaseModal.querySelectorAll('.release-motion-preview').length,2);assert.ok(releaseModal.querySelector('.release-night-credit [data-release-motion-part]'));assert.ok(releaseModal.querySelector('.release-guest-registration [data-release-motion-part]'));
 }else{
  assert.ok(releaseModal.textContent.includes('Короткое напоминание каждый день'));assert.equal(releaseModal.querySelectorAll('.release-motion-preview').length,1);assert.ok(releaseModal.querySelector('.release-daily-reminder.release-motion-preview [data-release-motion-part]'));
 }
 assert.ok(!releaseModal.textContent.includes('Своя атмосфера для чтения'));assert.ok(!releaseModal.textContent.includes('Чтение — на отдельном экране'));assert.ok(!releaseModal.textContent.includes('Остановить чтение вовремя'));if(APP_ANNOUNCEMENT.version!==627)assert.ok(!releaseModal.textContent.includes('Радио SALAH'));assert.equal(releaseModal.querySelector('.release-top-demo-track'),null,'New announcement contains only its own feature');
 assert.ok(!releaseModal.textContent.includes('Большое обновление SALAH'));
 releaseModal.querySelector('[data-close]').click();assert.equal(releaseModal.open,false);assert.equal(hasSeenAnnouncement(),true,'Понятно acknowledges the news');
 assert.equal(releaseHighlightMarkup(undefined,{home:true}),'','Home stays clear after acknowledgement');
}finally{Date.now=realNow;root.replaceChildren();releaseModal.remove();}

const profile=doc.createElement('div');doc.body.append(profile);let dismissed=0;profile.onclick=()=>dismissed++;
profile.innerHTML=ownerUserCard({nickname:'Пользователь'},{avatarUrl:'blob:private-photo'});bindOwnerAvatarPreview(profile);
const open=profile.querySelector('.owner-avatar-open'),preview=profile.querySelector('.owner-avatar-preview');open.click();assert.equal(preview.open,true);assert.equal(dismissed,0);
preview.querySelector('img').click();assert.equal(preview.open,true);assert.equal(dismissed,0,'Looking at photo cannot dismiss its parent profile');
preview.querySelector('.owner-avatar-close').click();assert.equal(preview.open,false);
open.click();preview.click();assert.equal(preview.open,false,'Backdrop closes the preview');
profile.replaceChildren();assert.equal(doc.querySelector('.owner-avatar-preview'),null,'Switching or closing the profile removes its private photo preview');
assert.ok(!ownerUserCard({nickname:'No photo'}).includes('owner-avatar-open'));
console.log('PASS: illustrated release assets, honest availability, accessible carousel, safe future fallback and private avatar preview navigation.');
await w.happyDOM.abort();
