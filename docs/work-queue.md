# Текущий статус —19 ноября2026

- Публичная база:524, commit7746ec9d07fc5539464a469c07d7b462aaacbb12. Исправление оформления обращений опубликовано; установка и внешний вид на телефоне не подтверждены.
- Сейчас: следующий отдельный кандидат525 — оформление настроек/напоминаний и пожелание с «Аминь» в наградах. Новое живое небо по-прежнему закрыто. Темы523 и исправление524 уже опубликованы.
- Следующая ближайшая задача: измерить и устранить подтверждённые задержки открытий/переключений; предварительные точки ожидания записаны в outputs/salah-navigation-performance-triage-2026-11-19.json. Пока ускорение не заявлять.
- В очереди остаются: оформление значков и напоминаний, пожелание и «Аминь» в наградах, названия сур по языку интерфейса, геолокация, честный прогресс обновления; отдельное новое небо требует переноса на актуальную базу и проверки владельцем.
- Последующие идеи: возобновление после внешнего микрофона, отправитель «лично / SALAH · Поддержка», набор аватаров, «Тёплый песок» как светлая тема всего приложения, подарки Рамадана, формат живого радио и бизнес-экосистема.
- После текущих работ сверить всю историю пожеланий с кодом и релизами, отделить готовое от непроверенного и упущенного. Ниже сохранён хронологический журнал; более поздние решения уточняют старые статусы.

---

# Очередь SALAH — 18 ноября 2026

Записывать новые пожелания во время текущей работы, не заменяя ими незавершённую задачу. Идеи с явной оговоркой «на будущее» не внедрять автоматически. Проверка кода или тестов не означает проверку на телефоне или публикацию.

## Текущий пакет

- Обращения: отступ имени от верхней полосы; аватар открывает приватную карточку владельцу; свайп из карточки возвращает к той же переписке с местом и черновиком; следующий свайп ведёт в список. Статус: код и целевые регрессии подготовлены, общий выпуск ещё не опубликован.
- Возврат после другого приложения: не сбрасывать открытый чат при повторной проверке того же аккаунта; настоящий выход или смена аккаунта очищают приватное состояние; новый запуск открывает Главную. Статус: целевые проверки пройдены, проверка на iPhone впереди.
- Награды: пожелание «Пусть Всевышний примет твоё усердие» и кнопка «Аминь» на восьми языках; обычное подтверждение новости не менять. Статус: код подготовлен, проверки впереди.
- Названия сур в общем списке Корана: отображать соответственно языку интерфейса, не менять арабский текст и выбранный перевод смыслов. Статус: найдена причина — прямое использование русского поля name, исправление в работе.
- После этого проверить всю переписку последних дней на упущенные пожелания и сопоставить с кодом/публикациями. Статус: обязательный следующий этап; неизвестное отмечать «нужна проверка», не считать готовым по прежним обещаниям.

## Отложено по явному указанию

- Подарки к Рамадану: поздравления/открытки/анимации с выбранной стоимостью. На будущее, без внедрения платежей или объявления.
- Видео/радио знакомого автора: получить конкретные ссылки, права и доступный исходный файл или отдельное аудио. Возможность обсуждена; материал ещё не получен, использование не запущено.
- Экосистема SALAH: умра/хадж, переселение, карго и личный бренд. Идея на будущее.

## Независимая пробная работа

- Живое небо519: кандидат и видеопример подготовлены отдельно; не опубликованы и не установлены на iPhone. Сохранить чёткость исходных мечетей; перед общим выпуском нужна проверка владельцем на телефоне.

- После обращений: оформление настроек атмосферы — убрать пояснение под «Живым небом», добавить SVG-значки к переходам/погоде и заголовкам стеклянного режима/звуков. Переключатели, сохранение, owner-only живое небо и остальные настройки не менять. Статус: заказано, ожидает текущего пакета.

- В том же следующем оформлении настроек: единые заголовки, SVG-значки, размеры и отступы для напоминаний об азкарах/зикре, Джумы, раздела «Когда SALAH свёрнуто» и звука/уведомлений iPhone. Сохранить все действующие настройки и поведение уведомлений. Статус: заказано, после приоритетного исправления обращений.

- Ближайшая отдельная задача после текущих исправлений: проверить задержки кнопки «Моё местоположение» и существующую логику предложения обновить город при входе после поездки. Использовать только разрешённую геолокацию, не обещать мгновенный GPS; не менять религиозные настройки и остальные разделы. Статус: записано по просьбе владельца, не реализовано в520.
- Возможный анализ радио/подкастов: структура выпуска, работа ведущего, темп и переходы по предоставленным примерам. Обсуждена возможность; конкретные записи и задание ещё не получены.

- Уточнение владельца: новое небо включить в следующий пробный пакет для него, после выпуска520; сохранить общий базовый режим обычных пользователей.
- Новый запрос: сделать компактнее текст статуса после нажатия «Обновить»; не менять размеры всех текстов/кнопок приложения.
- Проверить объём повторной загрузки при обновлениях: различать серверную сборку/публикацию и загрузку на телефон; не обещать ускорение без измерений.

- Уточнение обновлений: компактное тёмное сообщение в стиле SALAH; короткие подписи этапов; реальный процент загрузки, когда известен общий размер. При неизвестном размере показывать стадию без выдуманного процента. Перед изменением измерить существующий поток Web/PWA и native; не нарушить сохранение форм, аудио и атомарность установки.

## Подтверждение выпуска520

PR388 объединён; commit13a82eddf379f283988798852bb6b51b2aed1bb1, treee95cdb0692d4d338b8b5aee973f0c7d5f02c7acd. Все334 проверки приложения и проверка публикации Pages44373051268 завершились успешно. Проверка на iPhone ожидается. Прямой HTTP-контроль из этой среды недоступен; доставку на конкретный телефон не объявлять подтверждённой. Новое небо, награды, названия сур, оформление настроек и прогресс обновления не включены.


## Support521 correction, 19 November

Real520 Habib Malik/Sarvinoz card failures and native Back were reproduced. Production auth/server integration and same-URL conversation Back corrected; 335/335 exact-head CI checks, database/DOM, native Android/Play/iOS, rights and tablet checks passed. Server owner-access v36 deployed and read back exactly. PR389 merged (5140b111c12481c9955eed3331e5e1071443d815; tree20ff9d2349d21008c3b77a927ff39be50e1d406d). Pages publication pending; phone confirmation outstanding. Future private sky must be rebased onto521 or later, never replace these Support fixes with518/519 source. Other queue items remain unfinished.


### 521 publication completed

Published through ordinary installed SALAH on19November: Pages44379775146/job135068514477 succeeded on exact merge51611e8ed0788b20e5a854049f5059d8f606f28f (tree4a2849e2a881a1ae655ee00af397fa94bc7b6466). Follow-upPR390 restored the exact existing generated official-imam schedule entry omitted in the initial scope manifest; no checker/workflow weakening. Final exact head again335/335 application checks plus database/DOM checks passed. Backend36 verified byte-for-byte and both reported contacts resolve in the updated production query. No physical iPhone retest yet and no direct public-byte/hash HTTP probe; Pages deployment source/manifest evidence retained. The owner needs521 installed to verify avatar cards and card→chat→inbox right Back. Other queue items are unfinished; next private sky must incorporate521 fixes.


## Support522 card presentation —19November

Two real phone screenshots confirmed a loaded but unstyled card. Reused the owner-profile-screen styling context in the Support modal; scoped rounded Back/Refresh toolbar, even spacing, responsive sections and initial dialog focus. New real CSS-cascade regression fails on521 and passes on522 atfive phone/landscape/desktop/RTL variants. All336 exact-head application checks plus database/DOM, Android/Play/iOS, account marks, rights and tablet checks passed. PR391 merged41419b922cd25d675dc1440c7b26b05137d1774a; tree2bef48d88e742cc9e9ebea15b3311c9f58dc4514. Pages publication pending; no physical iPhone rendering confirmation yet. No backend/sky/photo/player/news change. Next owner-only sky must incorporate522 or later common fixes.


### 522 publication completed

Actual Pages44384156597/job135084044008 succeeded on merge41419b922cd25d675dc1440c7b26b05137d1774a, source tree2bef48d88e742cc9e9ebea15b3311c9f58dc4514. Card presentation is public522 through the usual installed app. No physical iPhone styling retest or direct public HTTP byte probe yet.

### New wallpaper/theme idea —19November

Keep the current card structure and placement; allow a personally chosen wallpaper behind it. A stock image or own photo is a possible UI, with readable text/controls. Timing of card wallpapers is being clarified; do not silently broaden to all owner screens or expose photos to another account. Telegram/Instagram-like conversation themes (different backgrounds/palettes per conversation) are explicitly a future idea; do not launch now. Current common522 card layout remains the baseline.


### Theme preview approval boundary

Owner clarified: include both private-card wallpapers and conversation themes in the current design exploration, but FIRST send concrete visual alternatives for evaluation. Do not implement or publish these themes before the owner selects/approves a shown direction. Keep card structure and message layout. No523 source candidate exists; only522 card styling is published.

### Future audio interruption resume —19November

When Quran was playing before recording/sending a voice message in another app, resume from the exact prior position after microphone use ends, where the platform permits. Record for later updates, not part of themes now. Preserve authoritative manual/system Pause: resume only a source that was actually playing and interrupted by microphone/audio focus, never after deliberate Pause/Stop, dismissal, track/account changes, permanent interruption or revoked audio session. Investigate real iPhone/native/PWA behavior; do not promise background JavaScript can observe every external microphone release. Add appropriate interruption/resume regressions before a future release.


### Current theme design brief

Preview-only now: exactly three coherent wallpaper/theme directions, each shown on the private card and a conversation. Existing SALAH dark navy/gold typography, card order and message alignment are grounding references. Personal stock/custom wallpaper support is planned, not built. Current date19November2026. The user must evaluate and select a displayed direction before implementation/publication. Next request: future audio focus/microphone interruption resume recorded separately.


### Theme previews shown; awaiting selection

Exactly three independent ImageGen comparison images displayed once in order:1=exec-48ed7fbc-1b9c-485a-8016-f4b1288a2347.png;2=exec-73144134-e065-465d-b1c8-9986fa33be06.png;3=exec-77992ed2-75d3-49e7-a845-1e8f161500a2.png. Full paths and shared prompt in outputs/salah-theme-previews-2026-11-19.json. Each image shows the same theme on a profile and a conversation with fictional content. These are illustrative previews, not screenshots of implemented themes. No523 source candidate or theme app change exists. Wait for the owner to choose or refine a displayed preview, and preserve522 actual structure/behavior when implementing.


### Future full-app light theme: warm sand approved as direction

Owner explicitly praised the displayed third theme «Тёплый песок» and asked to remember it as the design direction for a future light theme across the entire SALAH application. Reference: displayed theme option3, generated image exec-77992ed2-75d3-49e7-a845-1e8f161500a2.png; see salah-theme-previews-2026-11-19.json. Preserve warm muted sand/ivory, dark readable type, restrained gold/sage accents and avoid bright white flashes when entering from dark screens. This is a FUTURE whole-app theme idea, not authorization to recolor or publish the whole application now. It is separate from the still-unselected current card/chat theme implementation.


### Expanded theme catalogue requested

Owner clarified that «Тёплый песок» stays a DRAFT for a future whole-app light theme and is excluded from the current card/chat selection. Owner requested roughly6–10 themes for variety. Prepare8 dark card/chat themes: retain the two shown dark directions and show6 additional independent visual previews first. No theme code or publication before user evaluation. Planned additional directions: emerald, graphite, bronze, mountain lake, amethyst, starry night. All retain existing layout and readable surfaces; no bright-white transition. Final numbering must follow actual displayed results of this new six-image set, separately from the original three-image set.


### Expanded-theme visual constraint

Owner asked to research current messenger/wallpaper practice and clarified variety must include genuinely different patterns, not simply recoloring the same wallpaper. Use quiet diamonds, fine geometry, curves/contour lines in some themes; keep some photographic or textured themes without pattern. Maintain dark SALAH-compatible palettes and legible text. One new emerald mock has already been displayed; remaining five should explicitly vary the wallpaper motif, not just color. No implementation until evaluation.


### Future Support sender persona selector

Owner requested a later-update «Ответить как» switch: their personal founder/account name OR official «SALAH · Поддержка». Recipient must clearly see the selected display persona. Future implementation must preserve the real authenticated sender/operator and existing session/MFA authorization; official-app sending is a server-checked capability, not a client-editable role. Keep a separate per-message real actor/audit identity; do not rewrite prior messages or bypass participant/staff boundaries. This is queued for later, not part of current theme mockups.


### Future optional avatar gallery

Owner explicitly deferred this to subsequent updates: replace initials by choice with either the user’s own photo or a polished modern built-in avatar. Suggested examples are a faceless woman in hijab and a faceless bearded man; create tasteful contemporary illustrations rather than a real identifiable person. Preserve own-photo option and initials fallback; user chooses, do not infer or assign gender/religion from profile data. Plan image previews and selection before implementation. No avatar assets or account/avatar changes are part of current wallpaper/theme work.


### Standing backlog workflow preference

When the owner says «работай», continue the next prioritized, agreed unfinished item from this durable queue rather than requiring them to remember every idea. Retain status/evidence and dependencies. Ideas explicitly deferred remain in the backlog and can be proposed when higher-priority work is done; user-selection/phone-test/approval boundaries still apply, especially preview-only themes, whole-app light theme, private sky and monetary gifts. Do not interpret general «работай» as choosing an unselected theme or authorizing an unapproved public rollout. Current active task: finish the six additional dark theme previews.


### Six additional dark previews complete; waiting for evaluation

All six new generated images displayed once in actual order:1 emerald (23e43e01),2 graphite (bcf167f0),3 bronze (3704673d),4 mountain lake (1d2ecf4a),5 amethyst (7e05517a),6 starry night (ef415aaf). Full paths/prompts/research references are in outputs/salah-expanded-theme-previews-2026-11-19.json. Alongside the initial two dark concepts this makes8 proposed card/chat themes. Initial third Warm Sand stays future whole-app light-theme draft. User has not yet approved/selectively refined the expanded set; do not implement or publish themes. Original522 remains the common version. Current source has no523 candidate. Future queue additions: optional stock/custom avatars, actual microphone interruption resume, personal/official Support sender switch; standing «работай» chooses a prioritized agreed item while respecting existing approval/phone-test boundaries.


### Theme implementation approved

Owner evaluated the six additional dark previews and said «Очень интересные темы, можно добавлять». Implement all8 dark directions, excluding Warm Sand future whole-app draft. Owner further requested a reusable/extensible theme scheme and persistent selected themes on reopening. Preserve actual522 card/message structure, focus, history, drafts/scroll, user data and other sections. Use a shared validated theme catalogue and scoped presentation; do not make future additions require screen rewrites. Work523 candidate started from published522. Publication remains subject to standing phone-first rule for unapproved new feature rollouts; ordinary prior fixes stay public.


### Themes: internal admin–teacher chats and implementation status

Owner explicitly extended the approved eight dark themes to internal administrator/teacher conversations. Candidate523 now uses one reusable catalogue/controller for Support conversations, the owner-only Support profile and internal staff/team/direct chats. Theme preference is personal, per authenticated actor and room, stored on this device; no recipient theme, role or message changes. Own JPEG/PNG/WebP wallpaper is local-only. Current source remains unpublished while tests and owner-phone preview are pending. Warm Sand stays a future whole-app light-theme draft. Do not equate local implementation with a released update.

### Near-term navigation performance audit —19November

Owner reports intermittent hesitation when opening sections, switching controls and navigating between views; requested investigation and fixes soon, after the current theme work. Measure existing transitions first, distinguish initial loading from repeat opens, network/auth waits from UI work, image decoding and unnecessary remounts. Cover Home ↔ Quran/Adhkar/Menu, Settings, Support inbox/chat/profile and administrator/teacher messenger. Preserve live sky/weather continuity, drafts/scroll, player and actor/MFA access; no bypass of authorization to hide delay. Record representative cold/warm timings and physical iPhone observations, implement only evidenced bottlenecks with targeted regressions. No timing measurements or performance improvement claimed yet.


### Candidate523 implementation verification completed locally

Shared eight-theme catalogue, local/custom-photo persistence and picker integrated into private Support cards, Support conversations and internal staff direct/team messenger, including the requested admin/teacher surface under existing access. General application run336/337 found one missing theme stylesheet in owner.html; corrected it and the Pages check plus final affected theme/group/profile/listening/scope checks passed. Full original report and follow-up are retained outside the app in outputs/salah-523-app-qa.json and outputs/salah-523-final-followup.json; do not mislabel the original report as337/337. Every detected application-test failure is resolved in the follow-up.55 changed/added files versus public522; backend/native source and all unrelated protected files stay unchanged. No public/owner-phone deployment or native build is claimed. Design QA remains blocked pending a rendered implementation/physical-phone comparison; public522 remains untouched. One optional historical rights-snapshot check already fails on unchanged522 for an unrelated Dua asset, while the current-build rights inventory passes; that unrelated historical mismatch was not rewritten.

Next action: measured route/control responsiveness audit from the user's latest request, preserving the agreed theme/phone-check workflow and every other queued request.


### Latest release authorization and iPhone system-pause video —19November

Owner explicitly instructed «Обновление отправь в приложение» after being told themes523 are implemented but not published and phone visual review is pending. Publish this exact checked theme candidate through the ordinary installed app; this current explicit instruction supersedes the earlier phone-first hold for this package. Do not claim a physical-phone visual test. Preserve the owner-private living-sky policy and existing515 Support-news acknowledgement/expiry; send no external push.

Owner separately attached ScreenRecording_11-18-2026 01-54-36_1.mp4 and asked to record it in near-term tasks, not to invent a new pause fix in523. Source: attachment74D9B7B0-6AB3-43B8-806F-378503698990; 5.67s,1206x2622. Reviewed frames0,1,2.5,4,5.3s show lock-screen media controls and Control Center; pause/play presentation changes during the clip. Re-check reliable system Pause and actual Quran/nature source state on a physical iPhone, including an active external microphone/media session visible in the recording. Do not infer that this old recording proves a regression in523 or that audible energy alone identifies its media source. Keep this task open until device verification; prior unit fixes do not close a real-device report. Evidence: outputs/salah-523-video-review. Prioritize alongside navigation responsiveness after this release.


### Explicit animated theme-news request

Owner requested an attractive theme animation in news while523 publication was being prepared. New523 edition contains only the new conversation themes: eight real thumbnail/palette scenes travel smoothly forward and backward on the existing gallery motion lifecycle. Old515 acknowledgement records remain; the current edition is now523 by explicit request. Eight-language captions, hidden/closed/reduced-motion pause and no personal messages. Theme-news and existing release/update checks pass locally. No new system Pause fix or navigation-speed claim.


### 523 native archive compatibility correction

First exact-head application QA passed338/338, but Android correctly rejected an archive over its existing100MiB limit. Preserve the limit and original image quality: exclude catalogue full-size theme files from native archives, retain all preview thumbnails and existing Medina/Home photos, fetch only the selected stock original from immutable parent commit c041fd9e9440a07ba240075c7998731a8dfddc5a and cache it unchanged locally. Existing PWA image paths/cache stay intact. Dedicated asset/cancellation/offline/packing and real-controller URL-disposal checks pass; rerun full CI on the corrected exact head before publication.


### 523 publication completed

Published after the owner explicitly requested the update and animated theme news. PR392, exact head d1a9c390b7d46c9486ea9b477c5146ec7afec111;339/339 app checks plus database/DOM and all Android/Play/iOS/foundation/rights/tablet checks passed. Verified2107-file tree f39c642d98b2b37e72172511c671d98069315a88 merged as0d2f49d1451729d2d184e65c767dfad32dc668cf. Actual Pages run44401972508/job135147133966 succeeded on that source. Version523 is published through the ordinary installed application, including the new eight-theme animated news. No physical phone installation/rendering verification is claimed. Native100MiB limit retained through selected-original lazy delivery with local cache; image pixels are unchanged.

Next near-term tasks remain the reattached iPhone system Pause/Control Center report and measured navigation/control delays. Do not mark either fixed by523. The remaining settings/icons, award «Аминь», surah localisation and other ideas remain queued; new living sky remains private.


### 524 prepared: reported Support theme seams (not published)

The owner’s fresh523 iPhone screenshot shows the Stars wallpaper inset below an opaque rectangular header/footer, heavy lavender outgoing bubbles and an oversized continuation button. Scope the correction to Support conversations: mount the existing theme controller on the fixed conversation root so its wallpaper also covers side gutters and safe insets; transparent Support toolbar/footer over a gentle top/bottom scrim; restrained navy/petrol Stars bubbles; compact44px continuation action. Preserve the reviewed status-fade clearance, message scroll position, draft, card→chat→inbox history and all permissions. A partly clipped older message at the latest-message scroll boundary is normal and is not a reason to force history to the top.

The user explicitly declined browser checking («Пока без браузера»). No browser automation, rendered preview, phone installation, visual pass or public deployment is claimed.16 targeted DOM/CSS/controller regressions passed, including actual mounted Support theme-root/cleanup behavior, four viewport/inset cases with default and themed styles, profiles/internal chats, message actions/tail and mandatory live listening total. All source wallpapers remain byte-identical. Minor candidate524 preserves announcement523, its acknowledgement and expiry; no external push. Prepare for owner phone review before a new global rollout; the special523 publication instruction applied to523 only.

Candidate524 package checks also pass: updates, Pages, sharing, reviewed file scope, current rights register, release illustrations and theme news. Exact scope:11 files; all228 raster source images unchanged. Evidence: outputs/salah-524-prepared-evidence.json and outputs/salah-524-theme-polish.patch. No publication.


### Explicit524 publication instruction

After being told the corrected Support candidate was prepared, its targeted checks passed, no browser was opened and physical iPhone appearance was unverified, the owner instructed «Отправь». Publish this scoped524 maintenance package through the ordinary installed application without another approval request. This current instruction supersedes the earlier phone-first hold for this specific package; it does not establish a phone visual pass or authorize new sky/public feature changes. Preserve announcement523/receipt/expiry and send no external push.


### 524 publication completed; sequential work continues

The owner explicitly said «Отправь» and then requested continued sequential work on agreed items. PR393 merged as7746ec9d07fc5539464a469c07d7b462aaacbb12, exact head3a5ba00afbfbd7cb3221abba52a104b396a5ed75, tree7a3429f0f89ff867ff8f19c70b3bf595ec8b4415. All339 app checks plus real database/DOM, Android/Play, exact-source iOS/native foundation and rights/tablet checks passed. The duplicate PR iOS job was still queued at merge; the successful push iOS job tested the same exact source and the simulated merge tree was verified identical. No protection was changed or bypassed. Actual Pages run44409069245/job135172033455 succeeded on the merge source. Native manifest524 is102337132 bytes, SHA25690587b4608f6dcff3cad3c6e6b84872d345bc5bdabe442c91cede074ff0414aa. Announcement523/receipts/expiry retained; no external push or phone visual/install claim. All228 raster images unchanged. Evidence: outputs/salah-524-public-release-complete.json.

System Pause source review: six current regression suites pass; existing command path stops native Quran/nature audio before observers, invalidates stale Play and silences retained chapter sources. No new audio source change or real-device fix was made. The physical iPhone/Control Center report remains open. Navigation review confirms Support/staff render an initial shell before authorization/RPC; no measured device timings or acceleration claim. Continue measured investigation later without bypassing auth or rewriting private caches.

Next candidate525 is separate and unpublished: shared decorative icons/consistent subsection headers in Atmosphere, glass, sounds, Adhkar, dhikr, Jumuah, background and iPhone reminder controls; remove only the requested live-sky explanatory line, retain the owner-only gate and existing controls/storage. Settings language/functional tests pass; actual template evaluated in eight languages with public/owner states. Previously prepared blessing/«Аминь» presentation and eight translations have been reviewed/rebased; seven award/language suites pass. News confirmation stays unchanged. No physical visual approval or525 publication.


### 525 prepared: settings hierarchy and award greeting

Settings: one decorative line-icon system, consistent subsection headers and spacing for atmosphere switches, glass, sounds, Adhkar/dhikr/Jumuah, background and iPhone help. Actual template/public-owner modes checked in all eight languages, unchanged controls/values and no dangling live-sky hint. Existing shell tests retain owner grant refresh/revocation and saved methods/offsets; no live-sky exposure. Award/founder greeting rebased from the earlier partial draft: blessing and «Аминь» with eight translations, no eligibility/history/news-confirmation changes. Language catalogues rebuilt from current source, preserving themes. Targeted award/reminder/settings tests pass after VM fixtures were given the real imported decorative helper. This is not a browser/phone visual pass or publication. Current public version remains524. Next items stay open: list-surah localisation, measured navigation delays, device Pause verification, geolocation/update progress and private sky. Future-only ideas remain deferred.


### Explicit525 publication instruction

After being told525 settings/reward changes were prepared,36 targeted checks passed, the package was not published and iPhone rendering remained unverified, the owner instructed to publish immediately and not wait for them («Опубликую сразу, не надо меня ждать» in context). Publish this scoped525 package through the ordinary installed SALAH channel after complete required checks/builds, without another phone-approval request. This supersedes the phone-first hold for this package, while preserving the declined browser automation preference, private living sky and no external update push. Do not claim a phone visual/install pass.


### Owner publication workflow and morning checklist

The owner reaffirmed: publish agreed checked corrections without waiting for another message and provide a full phone-check list in the morning. Continue to preserve explicit private-living-sky and future-only boundaries. For525 this is an explicit immediate publication instruction, not a claim that physical visual QA occurred. Prepare next agreed changes sequentially, test/review scope before publishing and maintain evidence rather than marking promises complete. A one-time current-thread morning checklist was created through Codex automation salah-2 for09:00Asia/Yekaterinburg on19November2026 (daily rule with count1). Its report must reconcile real published versions and the queue, separate incomplete work and provide concrete expected phone behavior. No external user push was sent.


### Latest owner request: raise the Support header

The owner supplied fresh phone screenshots comparing native messenger headers with the low SALAH conversation header and explicitly requested raising it. The screenshots establish header placement; the6.49-second native messenger recording was subsequently sampled at0.75-second intervals to inspect the scroll edge. They do not show an installed version number. Remove the extra40px second status-bar allowance only from the grouped Support chat viewport. New top padding is max(8px,4px+actual safe-area top): at59px inset it is63px rather than107px. Preserve Dynamic Island/sensor insets,44px controls, fixed keyboard viewport, full wallpaper, bottom actions and card→chat→inbox behavior. The private profile and other section clearances remain unchanged. This current owner request supersedes the earlier instruction to retain the extra chat allowance. Seven Support/theme/scroll regressions pass, including actual stylesheet order, default/themed modes, keyboard-sized viewport and newer62px insets. Physical iPhone fade/appearance remains unverified. Include this correction in the still-unpublished525 release and rerun exact-head checks/builds after the new commit. Add a morning check that the raised name/avatar remain sharp and do not enter the status fade.


### Reference video: soft top scroll edge

The owner explicitly requested the message exit/entry effect near the header and reiterated independent publication plus the morning change list. The6.49s reference recording is a native messenger, distinct from the separate WhatsApp height screenshot. Nine sampled reference frames show messages moving under the upper region while participant controls stay fixed. Keep source frames outside the application and do not copy third-party chat contents into product/news. Add a static16px alpha fade only to scrolled grouped Support history; at scrollTop0 the first message stays opaque. Use an event-driven passive scroll listener with cleanup, standard/WebKit CSS masks, no new animation loop, timer, blur on the header or original wallpaper. Reading position, message nodes and drafts remain unchanged. Actual DOM/cascade/navigation/disposal tests pass after validating the standard mask property (HappyDOM does not expose prefixed computed masks). No rendered implementation/Safari pass is claimed. Morning: confirm the raised header is clear, top fade works in both directions, first-message content is fully visible at the start and no jump occurs while reading old messages.


### Scheduling outcome

The one-time morning report automation salah-2 was created successfully for09:00. An additional attempted recurring overnight coding/publication automation was rejected by automatic approval review as ongoing external side effects beyond current-release approval. It was not created and must not be treated as running, retried through a workaround or used as evidence of future work. Current explicitly authorized525 publication continues in the active turn. The morning report is read/report only.

Morning checklist source prepared outside application source: outputs/salah-morning-phone-checklist-2026-11-19.json. Reconcile its pending525 field with actual release evidence before reporting; do not call open items implemented.

525 exact-head full CI found339/340 passing: check-account-experience still expected the old founder Спасибо label. Updated that actual presentation contract to localized celebrationAmeen and verified blessing, preserving all eligibility/Auth/acknowledgement/replay/device/news assertions. Local account-experience checks pass. Rerun full exact-head QA after the contract-only follow-up; do not merge a failed340 suite.


### Latest owner activity and catalogue requests

After525 began its final CI the owner requested the next priority: on-entry update delivery for old clients; truthful complete current activity fields (section/player/credit/action) and location; remove the top explanations/duplicate heading, make Refresh a real styled button, remove accidental header whitespace in activity cards. Preserve real data and do not backfill invented historical state. Both selected prayer city and consented actual entry city are requested, but when they match show a single city rather than duplicate rows; show the entry city separately only on a real difference, owner-only with active session/MFA. Actual location must depend on the visitor’s granted permission; do not infer it from prayer-city choice. New screenshot/profile request for a following task: research reciter Abdullah Shaaban using the supplied textual handle abdullahshaabn_reciter and other viable new catalogue candidates, with reliable complete audio, source availability and rights. No face identification, unauthorized audio extraction or catalogue addition is claimed.


### 525 publication completed

PR394, final headd33a64f51c07711d46c4b60519df9727ac1e2f6e, treeedf1fddd40e7e7bafd595be3c821cf008c3b3233, merge6433e15985018f99f3796f1eba4a3bfe01753102.340/340 exact-head app checks plus actual database/DOM/founder tests and Android/Play/iOS/checkmarks/rights/tablet checks passed. Actual Pages run44416691318/job135198756010 succeeded on the merge source; native manifest525 is102339820 bytes, SHA256ee4894183a0b6595c621b102cd640c23e524de723531db4b7f36f40d9668f025. Ordinary installed application channel published, no external push or phone install/appearance claim. Settings icons, eight-language reward blessing/Ameen and compact Support header with static scrolled top fade included. Current public version525. Next active priority: activity signal-cap fix, owner activity presentation, on-entry update delivery and consented entry city alongside prayer city (deduplicate equal cities). Reciter research remains a following task. Evidence: outputs/salah-525-public-release-complete.json.


### Activity server hotfix verified

Production read-only diagnosis: four actors had exactly32 retained tab leases; all135 recent listening-now POSTs in the inspected20:00–22:54UTC window were429 (plus3unauthenticated401); global daily guest budget was only322 and per-actor current rate attempts below90. SQL source rejected every new tab at capacity for24h. Local actual Postgres/handler regression reproduced capacity and now recycles exactly one expired45s lease under the existing actor advisory transaction lock.32fresh leases still reject a new one, existing live updates work, invalid sessions cannot evict, other actors/cities/Top totals/RLS remain untouched. listening-now version5 deployed from the exact version4 baseline, changing only app-state.mjs; all five files read back exactly and custom Auth checks/verify_jwt=false preserved. No schema or auth grants changed. Keep this hotfix in candidate526; do not redeploy version4 from an older source snapshot. Source/tests: outputs/salah-526-activity-updates/app. Server readback: outputs/salah-526-listening-now-server-readback.json. Live row verification is tracked separately; no fabricated historical fields.


### Уточнение владельца — одинаковые города не дублировать (526, подготовлено)
- Показывать город для намаза один раз, если фактический город входа совпадает. Раздельное поле «Город входа» только при различии (включая одноимённые города разных известных стран). Регистр, пробелы и ё/е не создают повтор. При отсутствии города для намаза разрешённый фактический город может отображаться отдельно.
- Подготовлено в owner-current-activity.js: строгая проверка DTO без координат; город входа старше24ч не показывать; подпись на8языках. Целевые проверки совпадений/различий/отсутствующих и просроченных данных прошли.
- Полная доставка фактического города с явным согласием пользователя и backend526 ещё не реализована; этот пункт не считать опубликованным или проверенным на iPhone. Серверный lease-hotfix v5 сохранён.


### Последнее решение владельца — фактический город не нужен (526)
- «Хотя фактически город нам не нужен»: отменены сбор/показ фактического города и дополнительное согласие. Только выбранный город для намаза; геолокация и её существующее назначение не меняются. Это решение заменяет предыдущие просьбы о двух полях/устранении повторов.
- Подготовленный entryCity DTO/строка/8 подписей удалены. Схема базы, геолокационные разрешения и фактическое отслеживание не добавлялись. Регрессия проверяет, что переданное постороннее entryCity не попадает в модель или интерфейс.
- Продолжать526: корректная приёмка app-state (32 устаревших tab-lease), компактная «Активность сейчас», заметная кнопка обновления и безопасное обновление клиентов при входе.


### Кандидат526 — готовится к общей проверке
- Отчёт: устранён отказ при32 старых вкладках; server listening-now v5 проверен, новые реальные сигналы524 принимаются. Заголовки карточек/кнопка/пояснения исправлены; маршруты расписания относятся к Главной.
- Вход/возврат: проверка обновления после30с, периодический интервал5мин; pageshow,повторные события и все защиты воспроизведения/форм/сохранения проверены.
- Скриншот05:50 B1A8F684: владелец уточнил «Только шапку». Дополнительный верхний запас до16px при ненулевом safe inset; поле ответа не менять. Проверка на реальном iPhone остаётся.
- Фактический город отменён. Следом: исследование чтеца Abdullah Shaaban по явному текстовому профилю и прочие незавершённые задачи; не считать их готовыми.


### Дополнение526 — поля ввода по видео05:53
- Из обеих7.5с записей извлечены кадры0/3/6с: компактная одна строка,клавиатура под полем,кнопки по краям. В групповом чате обращений подготовлены поле44px,скругление,реальный submit со стрелкой,расширение до144px/четверти видимого окна.
- Эмодзи,черновик,ответ на выбранное,ошибки сети,Enter/перенос строк,3000знаков и сохранение позиции истории проверяются; другие формы/командный мессенджер не менять. Это более позднее уточнение дополняет просьбу «Только шапку». Внешний вид на iPhone ещё не подтверждён.


### Уточнение05:59 — самолётик вместо «Ответить»
- Для526 заменить иконку стрелки на узнаваемый линейный самолётик; компактное поле и круглое44px submit без видимой надписи. Доступное название действия и механизм отправки сохранены.


### Следующая задача: чтецы — предварительное исследование19 ноября
- Сверен действующий каталог: 59 основных чтецов / 62 записей с вариантами. AbdullahShaaban отсутствует; личность берётся только из явно подписанного профиля,не по лицу.
- Первичные страницы MP3Quran подтверждают каталоги Абдуллаха Басфара (https://www.mp3quran.net/eng/bsfr) и Халида аль-Кахтани (https://www.mp3quran.net/eng/qht),которых ещё нет в SALAH. Официальная APIдокументация содержит Ибрахима аль-Ахдара,id1/114сур. Это кандидаты на проверку,а не уже добавленные записи.
- Источник одобренных аудиомастеров/разрешение для AbdullahShaaban ещё не подтверждены: первичные YouTube/Instagram-данные не удалось получить. Никаких сообщений автору,извлечения аудио из соцсетей или правок каталога526 не выполнялось. Детали в salah-reciter-research-2026-11-19.json.


### Опубликовано526 — подтверждено доставкой
- PR395 merged52c35ba1b6c77ee4a7b4723c1aa4cee6f8c7ba56,tree121170c3be65522eb9ca96902fd2e9ec5e19c715,headb8c0b5376d05694a103d102e4512aad690323339.
- Exact-head CI340/340,actual staffDB123/DOM66,awards/founders и все7workflow прошли. Pages44434644906/job135260324900 сообщил Reported success; native manifest526/SHA256 9fe6a3016a1a5c95e55bb965250eeb65714a262140d17cd8c2966e1039fd221a/102340980bytes.
- Вышли приёмка состояний при32старых вкладках,компактная Активность сейчас,реальная кнопка Обновить,расписание как Главная,проверка при возврате,верхний запас шапки и компактное поле с самолётиком. Только выбранный город для намаза. Все232 растровых файла совпадают с525.
- Фото/телефон владельца пока не проверены; в утреннем списке17пунктов. Новость523/квитанции/срок неизменны,живое небо закрыто,внешний push не отправлялся. Источник доказательств salah-526-public-release-complete.json.


### Кандидат527 — новые сообщения после526
- Скрин06:12: Мой аккаунт в размытой зоне. Стрелочный25px стиль попадал на переводимый span текста; ограничить подпись14px и добавить bounded16px safe-inset запас только вSupport.
- Скрин06:14: убрать прямоугольный внутренний focus outline,сохранить мягкий фокус по внешней скруглённой форме и доступность.
- Обе записи06:16/06:18 относятся кCodex. Владелец явно подтвердил: «Хочу чтоб работало в как в кодекс». Фокус раскрывает поле64px,пустой blur сворачивает44px; клавиатура поднимает чат,без двойного нижнего inset и вторичной кнопки под полем. Кешировать измерения неизменного текста/размера,не сбрасывать читающего историю.
- Скрин06:18 карточкиSarvinoz: убрать непрозрачные прямоугольники шапки/identity на выбранном космическом фоне,сохранить скруглённые читаемые статистические панели.
- Отключение верхнего системного размытия только внутрираздела не подтверждено; глобальный status-bar meta не менять и не объявлять эффект отключённым.
- Целевые15проверок прошли; публикация527 и физическийiPhone пока не подтверждены.


### Проверка527: повтор без изменения тестов
- Первый exact-head run44437211355:339/340. Единственный сбойcheck-staff-composer-viewport.mjs — 25с таймаут запускаChromeдо импорта дочернихмодулей/утверждений; sourcefixture и staffCSS/JS не менялись. Все15целевых проверок527 прошли,остальные6workflow успешны.
- Повторяется только упавший workflowjob135268982484 на том же headc9ff611100a9cfe4d5f4d6bade99624a1824df58,без ослабления теста или обхода gate.527не опубликована до полного успешного прогона. Серверный headless fixture — часть штатногоCI; браузер пользователя и его аккаунт не открывались,физическогоSafari-прогона нет.


### Опубликовано527 — подтверждено 2026-11-19T01:42:44.0937665Z
- PR396,headc9ff611100a9cfe4d5f4d6bade99624a1824df58,merge29ba026350bc1687ba06e701f21bdc6d1bc07f37,treeb6096930371df5f5334b58c32cc896990b0dfd88. Все7exact-head workflows прошли; PR-QAattempt2/job135272082661:340/340,actualDB123/DOM66. Независимый push-QA того жеhead тоже340/340. Первый сбой был таймаутом запуска неизменённого serverChrome fixture,тесты не ослаблялись.
- Pages44438803316/job135274243884:Reported success. Manifest527/SHA256 69610d886bf7e1ffe9003e4842fc8a052a27c760c41eb8a1affdb9a6015ba613/102341596bytes. Source2109файлов/13изменений/232неизменённых растровых файла; backend,globalstatusmeta,новости523,private sky и прочие разделы не менялись.
- Вышли Support-only нормальный размер/отступ возвратной ссылки,скруглённыйфокусввода,Codex-подобное раскрытие и клавиатурнаягеометрия,прозрачные шапка/identity тематической карточки с читаемыми скруглёнными статистическимипанелями.
- Верхний системныйblur НЕобъявлятьотключённым. Browserпользователянеоткрывался; renderfixtureтольковсерверномCI. ФизическийSafari/iPhone527пока не подтверждён. Утреннийсписок19пунктов,доказательства salah-527-public-release-complete.json.


### Кандидат528 — чуть выше и космическая статистика
- Владелец подтвердил527 «Все лучше»,затем попросил поднять шапку карточки чуть выше. Для Support privateprofile capдопотступа40→24px:59/62safeinsetдаёт16pxвыше,20/0insetнеизменны.
- Следующая просьба: космическая тема вместо плотных фигур. ТолькоStars: лёгкая22%нейтральнаяподложка/12%тонкаяграница/мягкая тень текста; общая фотография видна сквозь секции безповтора,кадрированияилиblur. Структура/метрики/другиетемы прежние.
- Проверена актуальная карточка со всемCSS:default/Stars/Bronze,320/393/402,landscape/desktop/RTL иsafe20/59/62/0. Ещё6связанныхпроверокprofile/chat/theme/live-listening прошли.528пока не опубликована,реальногоSafari-прогона нет.


### Ближайшая задача: оформление «Город и время намаза»
- Новый скриншот 07:19: привести кнопки и раскрывающиеся строки к уже принятому стилю раздела «Оформление». Заметные согласованные значки и равные отступы для выбора города, режима путника, источника времени, расчёта Асра, дополнительных параметров, Тахаджуда, сохранения и отчётов о сбоях.
- Сохранить выбранный город, источник, мазхаб, значения и расчёт расписания. Это запись следующей задачи; изменение пока не выполнено.


### Candidate529 — названия сур
- Подготовлены полные114 названий для всех8языков,поиск на выбранном языке и сохранение названий при переключении без пересоздания списка. Дополнены связанные заголовки и подписи в том же модуле Корана; данные аятов/переводов,позиция и плеер сохранены.
- Все целевые проверки прошли,общая exact-head проверка и публикация ещё впереди. Новая задача07:19 по кнопкам города записана отдельно и не выполнена.
- Текущая общая версия528 опубликована: PR397,merge ff637426ae6a1f1158553817c53a90c6fd2253b5,Pages44441183330:Reported success. Телефон владельца не проверен.


### Published529 and candidate530
-529 published: PR398,merge ceec8b9a354fd0521309fd13938caf46078f501f,Pages44445497915:Reported success;340/340. Names require the phone language check.
- New07:21:31 video inspected locally. Duplicate same-token SIGNED_IN reproduces the owner sky reset in the real auth/weather fixture.530 preserves only the already valid server grant for that exact session;token rotation,expiry,new login,actor changes and revocation remain tested. Nine related checks pass;publication still pending.
- City/prayer-settings button styling remains queued;no calculation changes.


###531 — приоритетное исправление таймера
- Новая запись07:55:30 и уточнение владельца:время ходит вверх-вниз,когда маленький раздел зикра появляется;после его закрытия таймер стоит ровно. Небо и перескакивание секунд не являются текущей жалобой.
- Подготовлено:индикатор activity вынесен из потока молитвенного блока,убраны только изменения высоты/отступов предков по его hidden-состоянию. Подсчёты,приватность,ошибки/zero-hide,время,фото и530сессия неизменны. Полная проверка и публикация впереди;физическийiPhone ещё не проверен.
-530 опубликована после явного «Давай отправляй»:PR399,merge71a3fd6834c965c0a535c1109b08915ed580fe59,Pages44447134698:Reported success. Это не доказательство установленной версии в07:55видео.
- Оформление города/намаза и общего диагностического блока остаётся в очереди,код этих элементов не менялся.


### Candidate532 — оформление города/намаза
- Подготовлены общие значки/карточки для выбранного города,режима путника,источника времени,Асра,дополнительных параметров иТахаджуда. Общий диагностический блок оформлен так же на всех страницах настроек,о чём владелец уведомлён до изменения.
- Девять целевых и четыре связанные проверки прошли:значения/методы/школа/часовые пояса/offsets/согласие диагностики/черновики/переводы сохранены. Восьмиязыковая разметка проверена существующими fixtures;визуальныйphone-pass отсутствует.
-531 merge2a9ba759ab098b3f43ed6c18d72dda427646812e прошёл340/340 и6requiredPRworkflows;Pages публикация проверяется отдельно. Самтаймер/счётчики/фотографии не меняются в532.
- Дальше:измеренные задержки переходов,личная геолокация/предложение обновить город,честные проценты/оценка загрузки;фактический город посетителей владельцу по-прежнему не собирается.


### Published531/532 and candidate533
-531 published:PR400,merge2a9ba759ab098b3f43ed6c18d72dda427646812e,Pages44449731886:Reported success;340/340.
-532 published:PR401,merge18276782f0b4d525ff58c1f9b40addaea728aca1,Pages44450747459:Reported success;340/340. Physical phone checks remain open.
-533 prepares actual decoded-byte progress for browser shell updates,conditional HTTP cache validation,compact dark manual status and a sample-based approximate ETA. Exact-source/full CI/publication still pending. New progress UI first becomes available for a subsequent download after533 installation;old/native bridges do not expose byte progress. No raster or native binary changed.
- Personal location delay is analysis only:two GPS attempts plus two parallel reverse-city/timezone requests can reach~37.5s before scheduling/permission time. Actual visitor location collection remains cancelled. Next queued work includes measured navigation latency,consented personal city update offer,external voice interruption resume and separate owner-only sky rebase.


### Candidate534 — personal city lookup lifecycle
-533 exact head f84ce6609a0c79d225e9093ba958e6142e20bbc6 passed341/341,DB123/DOM66 and6PRworkflows;merge15382acaadae362b44683ac145baa8101503024c. Pages publication is checked separately.
-534 prepares exact-coordinate2-minute/eight-entry memory reuse after an explicit consented location request and a real12s bound over provider fetch/body decoding. Cancellation/late results/consent/timezone/settlement remain guarded;no GPS timeout reduction,automatic tracking or owner actual-city collection. Shared text search uses the same bounded network helper.
- Automatic travel-city offer,measured screen-navigation latency,external microphone interruption resume and separate owner-only new-sky rebase remain open. No phone benchmark or visual pass is claimed.


### Published534 and candidate535
-534 published:PR403,merge8d0ec6488b7a0d69443d587bdb921697ea8c4c38,Pages44454440853:Reported success;342/342,DB123/DOM66.
- Owner reports actual sign-out. Server metadata confirms revocation and a later successful new sign-in;private details stay outside the publication tree.535 prepares a minimal reversible pinned-SDK patch preventing an obsolete implicit refresh from reaching Auth after storage changed. Public-API baseline fails;patched read/startup/tick/manual-renewal,explicit credentials,new actor/logout and real revocation checks pass. Full CI/publication pending;physical causal callback unknown.
- New screenshot:Home controls,especially listening icon,lose contrast on bright sky. Owner explicitly deferred this task. Record only;no appearance change in535. Automatic city-change offer,navigation timing,external-recording resume and owner519rebase remain open.


###536 — bright-sky foreground contrast
Prepared the previously deferred screenshot request after535:contrast backing for the activity aggregate and compact Home glass expand/dismiss icons. No source photo,selected glass level,flow geometry,click/authorization/count or playback change. Exact source and release checks pending;not published. Zero-credit account investigation remains open;no inferred score or consent write.


###537 — Home title below status fade
The owner supplied iPhone13Pro photograph: SALAH touches the upper blur. Prepared portrait-only cancellation of the decorative six-row title lift against the real safe inset;equal/opposite margins retain table flow. Final before/after CSS fixture fails536at-20px and passes537;no physical-phone/browser pass. Exact source/release verification pending,not yet published. General navigation latency remains next;no reminder/score/auth/settings changes.


###538 — startup/transition waiting catalogue
Prepared a bounded optional-cache lifecycle in the existing shared catalogue only. The real public-API fixture fails537onstalledput and passes538;network/body retain2.5s,optional offline read is bounded1000ms,late outcomes cannot overwrite newer data and writes serialize/coalesce. Last complete approved data/origin validation and active-reader policy retained. No physical-phone/browser speed claim. Broader navigation latency,external voice interruption,city-change offer and private519pilot remain open. Exact-source/fullCI/publication pending.


###539 — independent Quran text-list opening
Prepared one more measured fault case:actualQuran text list unnecessarily awaits reader-catalogue refresh. The real-DOM before fixture fails538with available index/held metadata;539renders114surahs/juz/bookmarks without the request. Reader/reciter/share prerequisites,active-player metadata policy,index readiness,8languages/search drafts and late-route fences retained. Other Knowledge/Support auth gates and UI unchanged. Exact-source/fullCI/publication pending;no phone latency benchmark.


### Release540 — scene-adaptive activity glyphs
The owner explicitly prefers no common backing and requests darker glyphs/counts on bright sky,lighter on night sky,with listening/reading/dhikr kept clear of the SALAH brand. Replace only the536 activity capsule;retain536 player action contrast. Read the existing scene day/cloud variables on phase events,with hysteresis;no pixel sampling,extra polling or sky/photo mutation. Keep one bounded nonwrapping floating row in the measured city-to-prayer gap;large exact counts may scroll horizontally within prayer width. Resize/scene replacement/disposal are event-driven;all observer/listener work stops on disposal. Preserve531 out-of-flow/countdown geometry,537 safe heading,535auth,real count/privacy/owner access and every original raster. Controlled DOM rectangles and CSS contracts are not physical phone/browser rendering.
The later standing instructions «Продолжай работать, друг за другом то что мы решили добавить или исправить сделай» and «Сразу сам опубликуй то, о чем мы говорили, а утром дашь полный список чего мне нужно проверить» authorize checked common-correction publication without waiting. Keep523 announcement/receipts/expiry,private living sky,no backend or external push. Architecture/sky-edge audit across all day/night wallpapers and true4K photograph candidates are separate pending work,not a fix claimed in540. Offline core is texts only;no automatic reciter audio.

New owner screenshots of Makkah:source provenance explicitly records generated illustration,so altered clock-tower architecture exists before compositing. Audit all background pairs for mask halos and source fidelity separately;use genuine verified photographic sources for future4K,do not upscale/repaint originals or call the current illustrations faithful photography.


### Release541 — current release notes and Home spacing
The owner reports roughly ten builds relabeling the same interface/theme description. Keep current APP_CHANGES truthful to this exact package,distinct from the historical523 theme announcement. Manual What’s new opens the installed release by default and labels its version;explicit startup feature news keeps523 and its receipts/expiry. Current maintenance dialogs do not advance the historical announcement receipt;available updates never acknowledge an installed announcement. Keep all existing safe update/audio/editing/activation guards and public/private filtering. Historical theme-animation tests must exercise523rather than forcing future APP_CHANGES to remain theme notes. A new regression compares the current description with the exact previous release source authenticated by its baseline Git blob,so subsequent releases cannot silently recycle it. Localize the two current cards in all eight interface languages.
The latest Home clarification supersedes raising the glyphs or lowering SALAH:use the spare gap between evening Adhkar and the player. Lower only the timetable stage and following Adhkar/optional content16px on portrait phones at least800px high;retain short/focus/landscape/tablet layout,brand/city position,fixed player/navigation,and badge-independent flow. No transformed text or photo changes. The540 floating activity row uses the newly enlarged gap. Controlled CSS/DOM fixtures are not Safari/phone rendering.
The standing later owner directions to continue agreed fixes and publish them without waiting apply to this common correction. No new public announcement edition,external push,backend,privacy/auth/score change or public living sky.232rasters unchanged. All-source mask repair,genuine4K backgrounds and automatic offline texts remain pending. The new Quran reader side-padding screenshot is explicitly a subsequent task;do not change scripture/fonts/reader geometry in541.


### Release542 — fixed activity rail,reader width,and natural celestial positions
Latest owner clarification supersedes the earlier measured city-to-table positioning:keep Radio at its existing sensor-safe height and align headphones/reading/dhikr on that same level. The44px activity rail uses the same CSS top across table/focus modes;measure only a bounded brand-side horizontal width,never prayer/city vertical geometry. No shared backing,rounded/capped counts,new polling or permission changes. Three metrics get compact spacing and retain exact horizontally scrollable numbers. Radio remains verified-owner-only;do not advertise the private Radio pilot in public notes.
The owner additionally requests a very small table movement:20px total lower timetable/Adhkar on tall portrait phones(instead of541’s16),keeping brand/city/player and short/focus/landscape/tablet unchanged. The previously queued phone Quran reader width task removes only outer workspace side margins on ordinary-reader routes,max600px,retaining safe-left/right insets and12px inner text gutter. Preserve scripture/meaning translations,font sizes,reader controls,position,bookmarks,library/Mushaf/tablet and playback.
The latest explicit instruction applies equally to Sun and Moon:neither may move to avoid timetable,text or player. Remove the UI-obstacle lookup/adjustment from production paintSky;keep the existing astronomical sample,source-crop projection,phase,horizon,weather visibility,sizes and motion. The legacy layout helper is identity. Private living-sky server/MFA/default-off gates remain unchanged;this is a requested correction inside the existing owner feature,not public availability. No new public celestial announcement.
Keep truthful distinct542public descriptions for its public rail/reader fixes,all8languages,and541’sreceipt/installed-notes protections. Standing checked common-correction publication applies without another permission request;retain523announcement/receipts/expiry and no external push. No browser/phone rendering claim.232raster originals unchanged;matte repair,genuine4K andautomaticoffline text remain pending.


### Release543 — raised portrait celestial trajectory
The owner clarified that «поверх» means vertically between the city and Next prayer in the focus view,not a new foreground stacking layer. The owner accepted the recommendation to retain the same height across table/focus views. Raise only the visible Sun/Moon trajectory by one bounded viewport-relative portrait-phone offset,7svh capped24–72px. Never read/reflow Home geometry,move the city/table/timer/player,or choose separate offsets by view or activity visibility. Keep source ephemeris/projection values,phase,weather/cloud visibility,source masks and private owner/MFA/default-off gates unchanged. This is an illustrative composition change,not a camera-bearing calibration. The natural horizontal path and time-varying vertical arc remain;do not fix bodies in one artificial point.
Standing checked correction publication applies. Supply truthful distinct maintenance notes for closed-mode composition only;do not promote new public sky. Preserve523receipt/expiry,232raster bytes and no external push. No browser or physical-phone verification claimed;compare the current owner screenshot with focus view,then toggle table/glass. Previous542 no-obstacle placement remains;this explicit owner lift supersedes only its unshifted visual trajectory.


### Release544 — source-specific foreground contour repair
Continue the owner’s explicit requests to audit all wallpaper edges,retain photographic quality and work/publish agreed corrections sequentially without waiting. Review all63native alpha sources;apply only the static reviewed mask corrections,not a runtime colour classifier or blanket erosion. Conservative one/two-pixel old-sky candidates preserve thin structures;source-inspected exceptions restore day Badakhshan snow/saddle and the Kuala Lumpur glass face,clear a real finial opening and old cloud fragments inside the New York night tablet window,and fit all four Uhud ridges locally to their own source. Reject the wider Badakhshan night seam that removed real rock;retain that entire old night alpha and both Derbent sea horizons.
Keep all232raster originals byte-identical,source dimensions/crop and runtime matte loading limits unchanged. No invented architecture,4K claim,photo warping,sharpness filters,new rendering loop or Home geometry/solar-path change. The Makkah clock tower’s original generative architecture and future true4K source selection remain separate pending tasks. Source low-contrast haze/cloud ambiguities are retained rather than guessed away.
Maintain exact previous-alpha fingerprint and source-specific regression points;verify all63source hashes,thin cables/leaves/finials,mountain continuity and actual before/after feature art. The code-authored SVG embeds the exact existing photo bytes;its underlying needs-review rights status is not upgraded. Retain historic rights records,523announcement/receipt/expiry and existing owner/MFA/default-off private-sky gate. Current8-language maintenance notes accurately name closed-mode contours,with no new public living-sky announcement or external push. No browser/physical-phone rendering pass claimed. Existing optional historical rights snapshot already fails on an unrelated missing cleanliness.webp record in543;normal complete-inventory rights audit must pass and this pre-existing diagnostic issue must be recorded,not silently waived or repaired outside scope.
Standing checked-correction publication applies. After verified publication update the phone checklist and continue automatic offline core texts;do not auto-download reciter audio.


### Release545 — automatic offline core texts
Continue the explicitly agreed automatic offline task after544. Reuse existing SHA-verified original Quran/reading/search bytes and the local OFL Unicode-Mushaf font;automatically save only the selected verified meaning edition and the selected prayer city/configuration. Adhkar stays in the installed shell. Preserve source scripture,Arabic layout/meaning choice,bookmarks/position,all232rasters,calculation keys and published-only Tyumen dates. No auto reciter audio,QF printed-font download,geolocation/notification/persistence prompt,backend/auth/score change or public sky rollout.
Use cooperative single-worker cancellable preparation after stable visible/onboarded connectivity;never await it in route/startup readiness. Fail closed on inaccessible device preference storage;respect Save Data,slow links,hidden/offline state,input/navigation and foreground audio. A manual pause/delete disables the device-local automatic switch;settle active automatic and registered manual downloads before public cache removal. Share the prayer writer with manual UI,keep all update activation guards and reflect automatic/translation work as busy. Distinguish prepared bytes from actual device availability;no persisted success shortcut,unpublished dates or fake offline readiness. Keep the exact-source regressions and eight-language control/current notes.
Standing checked-publication authorization applies;preserve523announcement/receipts/expiry,private sky and no external push. No browser/physical-phone verification claimed. Genuine4K/source architecture,remaining low-contrast masks and other queued tasks remain separate.


### Release546 — remove redundant single-news paging
The owner supplied the545 screenshot and clarified that arrows and1/1 are unnecessary for one news item,and then explicitly retained its factual explanation. Narrow the fix to a one-card news gallery:omit paging controls/counter and the empty carousel focus stop,and let the description use the dialog’s existing vertical scroll rather than a nested card viewport. Preserve the original545title/body in every language,the image,confirmation/receipts/expiry,one-card animation/visibility and all existing multi-card/team carousel behavior. No global news rewrite or vertical-stack redesign is authorized by this final clarification.
Keep exact-source public current546notes with a first-party UI illustration;do not recycle545offline change notes or claim the Makkah clock has changed. The clock-tower source replacement is next ahead of the earlier personal-city offer;genuine photography/source verification and an additive owner preview remain separate. Standing checked-publication instructions apply to this agreed common correction,without another permission request. Preserve348existingchecks,all232rasters,545offline preparation,private sky/backend/auth/Home geometry and no external push. No browser or physical-phone rendering pass claimed.


547candidate:approved quiet ordinary shell update,new Makkah portrait pair only for verified owner. Original files/public catalogue/landscape unchanged;no new news edition. Phone acceptance pending;poll later insideSALAH. Remaining previous queue continues after this delivery.

### 21 ноября — SALAH 548

The owner explicitly asked for delivery to all phones following the private test preparation. Scope includes the player surah-list action and removal of the redundant full-surah label from the playing display, the cloud contrast fix, and retention of a noninteractive Radio label during brief access revalidation for a previously verified account. A denial, account change or sign-out clears the label. The public update keeps the existing feature announcement and sends no push. The diagnostic client and owner-only Makkah trial remain separate.

### SALAH 549

After the owner saw a Back swipe from the reciter's surah list reveal Home, the inline player return was corrected and the owner explicitly asked to release it with functional diagnostics. A failed restoration of an eligible player adds one consented report. The owner summary identifies the failed transition, version and device category. The existing summary remains compatible and the owner authorization requirement stays in effect. Existing reports retain their prior meaning. The migration only extends the private aggregate validation. No automatic account linkage or new feature announcement. Use the new nested history rule in AGENTS.md for future screens. The personal travel-city proposal remains a separate candidate.

## 25 ноября 2026 — восстановление чтения

- После повторного сообщения об остановке Аль-Фатихи пользователь потребовал сохранять уже принятую работу приложения. Ближайший кандидат 563 сужен до окончания записи и продолжения следующей суры.
- Правки главной, индикатора и внешнего вида сохранены отдельным локальным вариантом. В пакет восстановления чтения они не включены.
- Тест воспроизводит остановку на опубликованной 562 после ранней финальной паузы. Кандидат запускает Аль-Бакару в этом сценарии. Проверка на реальном iPhone остаётся открытой.

- Владелец прямо поручил опубликовать узкое исправление 563. Публикация выполняется после проверки точного состава. Физическое подтверждение остаётся открытым.

## 25 ноября2026 — общее продолжение сур, кандидат564

- Владелец подтвердил563на телефоне и остановку2→3у Хайтама ад-Духина, затем сообщил такой же сбой у Даусари и других чтецов.
- На563воспроизведён сценарий: native pause приходит с отстающей позицией, затем окончание подтверждено текущим состоянием записи. Проверка старой позиции подавляла продолжение. В564решение принимается по фактическому финальному состоянию.
- Контролируемая матрица проверяет15116переходов у72целых записей чтецов. Отдельно проверены Хайтам и обе точки входа Даусари. Пауза, перемотка и таймер сна сохраняют приоритет. Это проверка событий на стенде, не результат на физическом iPhone.
- Анимации новостей остаются отдельным локальным пакетом.

## 25 ноября2026 — заблокированное окончание суры, кандидат565

- После564владелец подтвердил тот же сбой и уточнил сценарий: перемотка Аль-Бакары на последнюю минуту, блокировка, ожидание Аль-Имран. Требуется последовательное чтение до ручной паузы.
- В прежних тестах завершение передавалось сразу. Новый стенд задерживает событие окончания, если приложение прежде сообщает системную паузу. На564он остаётся на второй суре. В565системная очередь сохраняется до обработки финального события, а отсутствие окончания или ручная пауза завершают ожидание без автозапуска. Это модель системного поведения, не подтверждение физической причины.
- Матрица расширена до22674переходов, включая последний минутный участок и заблокированный системный статус для72вариантов записей. Анимации новостей исключены.


## 25 ноября 2026 — запуск следующего источника, кандидат 566

- На новом видео Даусари название меняется с Аль-Аляк (96) на Аль-Кадр (97), затем новая запись остаётся на 0:00 с кнопкой Play. Причина на устройстве не установлена. Предыдущие модели финального события не доказывают исправление этой фазы.
- На точном опубликованном 565 новый тест воспроизводит отмену ожидающего play событием Pause старого ресурса во время выбора нового src. В кандидате такое событие не отменяет только незавершённый запуск с несовпадающим currentSrc. Ручная Pause, Stop, системное прерывание и нативная пауза выбранного источника сохраняют приоритет. Fulfilled-but-paused play не выдаётся за воспроизведение.
- Матрица 30232 переходов у 72 вариантов полных сур включает выбор следующего источника. Реальный DOM плеера проверяет короткую последовательность 96→100, паузу и сохранение позиции. События аудио моделируются, проверка настоящего iPhone остаётся открытой.
- Общий прогон охватывает все отдельные check-скрипты. check-app является повторным общим оркестратором и исключён из счёта отдельных сценариев. Прежнее расхождение исходных и скомпилированных словарей Stories зафиксировано отдельно; аудиопакет не меняет языки. Размеры ресурсов пересобираются после изменения плеера. Новые новости, Home, сервер и прочие возможности не включены.


## 25 ноября 2026 — чтение с фоновым дождём, 567

- Владелец уточнил, что на iPhone переход между сурами останавливается с включённым звуком дождя, а с выключенным суры продолжаются.
- На коде 566 интеграционная проверка воспроизводит вызов AudioContext.suspend при окончании суры и возобновление при запуске следующей. 567 сохраняет фон во время автоматического перехода. Пауза, таймер сна, ошибка загрузки и конец очереди останавливают фон.
- Проверка scripts/check-quran-rain-handoff.mjs открывает настоящий интерфейс плеера с моделируемым нативным звуком. Результат на физическом iPhone остаётся открытым.


## SALAH 568 — проба с карточкой SAHABA

- На iPhone при запуске SALAH с домашней иконки системная карточка Корана открывает SAHABA и с экрана блокировки, и из Пункта управления. В обычной вкладке Safari тот же возврат ведёт в SALAH. Предварительное закрытие SAHABA ошибку не устраняет.
- По запросу владельца карточка SAHABA временно скрывается только при активной проверке владельца в установленном iOS-приложении. Сравнить тот же значок и тот же системный жест после визуальной проверки, что карточка скрыта. Результат на устройстве ещё неизвестен.


## SALAH 569 — возврат карточки SAHABA

Владелец проверил 568 и сообщил, что пробное скрытие карточки не исправляет переход из системного плеера. По прямому запросу возвращена исходная карточка из 567. Восстановление не меняет поведение плеера или установки. Дальнейшее сравнение — поведение с удалённой с телефона веб-иконкой SAHABA при сохранении SALAH.


13 December 2026 · 583 candidate. Stories announcement, single inline Play, bounded loading and same-position retry, stable menu and dock. Physical iPhone recheck outstanding.

13 December 2026 · 584. Extend the existing Stories burst to all reaction choices and the heart button. Keep the 583 Stories announcement, expiry and receipt. Preserve removal, reduced motion and player controls.

13 December 2026 · 585. Only verified owners can inspect unique opted-in viewers per story. No backfill. Retain the 583 announcement, receipt and expiry.

13 December 2026 · 586. Show signed-in story views automatically without interrupting playback. Show the visibility notice and preserve previous hidden-name choices, device privacy signals and audience restrictions. No backend change or backfill.

13 December 2026 · 587. Retry a failed story view once while the same clip and account are active. Allow the verified owner to reload a failed list without resuming video. No server, privacy, playback or announcement changes.

13 December 2026 · 588. One compact story reply sheet replaces the toolbar. Six quick reactions including applause and an expandable inline text emoji picker with short, motion-aware gestures. Keep the keyboard, caret and private draft through a reaction. Retain the 583 announcement.

14 December 2026 · 589. Retry one automatic whole-surah start that resolves paused at zero before any play event. Preserve explicit pause, interruptions, timer and rejected playback. Keep mail work separate.

14 December 2026 · 590. Show the code retry countdown, pending server response after 8 s, preserve verification on a refused resend. Existing consent and DNT gates apply to the aggregate account/slow/app signal. No inbox timing, address or code in diagnostics.

14 December 2026 · 591. Handle a confirmed native end of a whole-surah recording when only the last pause or timeupdate arrives. Recheck the same active track and honor pause, seek, interruption and sleep. Ignore delayed end events from a previous recording.

14 December 2026 · 592. Keep a GPS settlement when its time zone is verified despite a partial outage. Offer nearby local choices for explicit confirmation. No background tracking.

14 December 2026 · 593. Remove the viewer-name banner from the Stories header. Keep the existing name visibility setting, privacy choices and owner access. The travel pilot remains separate.

14 December 2026 · 594. Quran playback can use the verified MP3Quran redirect destination when the first server fails. Allow a single retry for transient network failures on direct streams. No VPN requirement or claim of operator coverage.

15 December 2026 · 595. Retry a failed stream from the reciter profile at the last playback position. Preserve manual pause and recheck saved audio before switching offline.

15 December 2026 · 596. Refresh prepared audio when a matching download commits during playback. Cover stale misses, synchronous offline handoff and per-minute test isolation.

15 December 2026 · 597. Check for an exact local recording on mid-stream connection loss. Require visible activity to resume Top credit after 07:00 in the selected city. Preserve personal history and audio.
The original Obaida-muafaq redirect was unreachable on the test connection. Retry the identical archive item on its storage mirror, keeping canonical recording keys.

15 December 2026 · 598. Lift the winter Sun above the phone timer, keep its light aligned and soften the first opt-in sky frame with a bounded fallback. Preserve private access, photo alignment and the public default.

15 December 2026 · 599. Add the remaining reader portraits from named profiles, soften daylight Moon texture, and show unavailable Adjr separately from zero. Preserve playback, rollout and access.

15 December 2026 · 600. Personal invitation QR and registration prefill, localized Stories and Ajr guide, viewer progress row, Home header alignment and day/night activity artwork. No owner-access, playback, release audience or storage policy changes. Web release authorized by owner.

15 December 2026 · 601. Keep the prayer table and adhkar together above the mini-player. Compact the owner notice and leave the 600 announcement intact.
Preserve saved sign-in on transient renewal errors and retry unavailable cold starts for all accounts. Keep confirmed revocation, sign-out and MFA intact.

15 December 2026 · 602 local draft. Group the Ajr invitation actions, show the duration separately, and keep the original private, community and account scopes. Hide the in-app share panel while native sharing is pending, close after success and restore download on failure. Animate only deliberate prayer view changes. Keep the same account’s inactive Radio entry during a failed check, retry Home once and retain the current grant expiry and explicit denial checks. No rollout.

15 December 2026 · 603. Steady vertical scroll boundaries on all tabs. Refine rain and snow motion and night cloud transmission around the Moon. Preserve live sky access, solar path, lunar phase, motion preferences and the current announcement.


### 2026-12-15 · Обои Тюмени и Омска
В отдельную сборку 604 входят только дневные и ночные иллюстрации мечетей для существующих вариантов Тюмени и Омска. У тюменской мечети асфальт. Сохранены идентификаторы обоев, правила выбора и границы доступа к живому небу.

### Будущая разработка · Сцены на площади
Владелец отложил движение людей в Мекке и Медине, таваф, раскрытие и закрытие зонтов, сценарий сбора на намаз и ухода после него. В 604 не включать. В Медине сохранить отдельный проход и ограждённое место для женщин. Перед возвращением к проекту уточнить механику складок, походку, пересечения людей и скорость на устройстве. Все остальные эксперименты с обоями оставить отдельно.


### 605 — Радио SALAH · 16 декабря 2026
Вход в студию для владельца и администраторов. В общей викторине слушатели отвечают на вопросы. Управление проверяется сервером. Звуковые файлы ведущих синтезированы локально с помощью Supertonic 3 (M5 и M2, https://huggingface.co/Supertone/supertonic-3). Ведущий по умолчанию M5, пятничное напоминание M2. Для азана используются уже имеющиеся записи Мансура аз-Захрани. Плейлист создаётся на устройстве из выбранных файлов. Аудио из личной подборки не публикуется.

### 607 · Радио · 16 декабря 2026
Пять муадзинов в командном радио. Фаджр сохраняет встроенную запись. Остальные четыре используют исходные аудиозаписи из https://github.com/Kiwifu/adhan-mp3 (описание указывает на бесплатное использование в исламских приложениях). Только воспроизведение с источника, файлы не включены в архив. До начала воспроизведения при сбое сети один раз пробуется встроенный дневной азан. Общие настройки и системные напоминания не изменены.

### 608 · Радио и Аджр · 16 декабря 2026
Радио открывает эфир для слушателя. Программа чередует суры и вокальные записи с учётом времени намаза в выбранном городе. При сбое сети плеер сохраняет позицию. Перед азаном или напоминанием показывается отсчёт. Выбор муадзина сохраняется для каждого намаза. В поставке одна вокальная запись [«يا منان»](radio-nasheed-credits.md). Личные записи остаются на устройстве. После входа приглашение, ссылка и QR-код используют один личный код. Для гостя сохранена общая ссылка.

### 609 · Радио и обои · 16 декабря 2026
Общий эфир на 3, 6, 12 или 24 часа, чат, модерация, ники и голосовая заставка между сурами. Микрофон и звонки зависят от подключения LiveKit. Веб-оповещения по отдельной подписке. Обработка границ неба перед масштабированием и уточнение силуэта мечети Тюмени. Проверка на физических телефонах остаётся открытой.

### 610 · Радио и обои · 16 декабря 2026
Исправлены передача длительности при запуске эфира и обработка ников. При повторной проверке доступа панель радио открывается целиком. Ошибка запуска остаётся видимой. На телефонах изменена высота мечетей Тюмени и Омска, дневное освещение учитывает слои облачности. Проверка реального эфира и физического устройства остаётся открытой.

### 611 · Обои · 16 декабря 2026
В Дербенте оставили крепость и смягчили границу моря и облаков при дневной облачности. В Худжанде немного подняли панораму на телефонах в портретной ориентации. В настройках для активного города используется уже загруженная фотография. На физическом iPhone не проверено.

### 612 · Радио SALAH · 16 декабря 2026
Для слушателей упростили прямой эфир, перенесли подписку на уведомления вниз и открыли чат с инициалами и быстрыми фразами. Доработали фоновое воспроизведение. На физическом iPhone не проверено.

### 613 · Радио SALAH · 16 декабря 2026
Под заголовком прямого эфира показываем число активных подключений с воспроизведением. Имена и фотографии слушателей в этот счётчик не входят. Сессии без обновления перестают учитываться через 30 секунд. На физическом iPhone не проверено.

### 614 · Живое небо · 16 декабря 2026
Сохранили голубой оттенок сухого неба в сумерках. Тонкие высокие облака пропускают лунный свет. На телефонах в портретной ориентации Луна проходит выше. Фаза Луны, времена восхода и захода, расписание намазов не изменены. Проверено на модели Тюмени в 16:05. На физическом iPhone не проверено.

### 615 · Радио и переходы · 16 декабря 2026
Обновили плеер и настройки азана. Радио различает системное прерывание и ручную паузу. Исправили возврат из переписки в карточку участника и повторное чтение после отправки. Уточнили оттенок вечернего неба. На физическом iPhone не проверено.

### 616 · Общий эфир, плеер и переписка · 16 декабря 2026
Радио подключается к текущей позиции программы и возвращается к ней после паузы и местного азана. На главной доступен мини-плеер эфира. Обновили обработку системных команд плеера Корана и кадрирование Тюмени. Добавили свайп для ответа и реакции в переписке с поддержкой и командой. Убрали случайное выделение текста и изображений вне полей ввода. Проверки выполнены локально, на физическом iPhone не проверено.

### 617 · Синхронизация Радио SALAH · 16 декабря 2026
Во вкладке «Программа» команда видит список сур с чтецами, длительностью и отметкой текущей записи. Уточнены длительности 35 записей. Устранена повторная перемотка в начало при сверке времени. Возобновление после паузы возвращает слушателя к текущему моменту. Эфир учитывает обновление программы и сохранённый выбор азана. Добавлено напоминание о тахаджуде между сурами. Нашиды временно исключены. Исправлено расположение таймера и кнопки возврата. Обновлено выделение обращений. Проверка на физическом iPhone не проводилась.

### 618 · Оповещения о намазах · 16 декабря 2026
По умолчанию включены оповещения в начале пяти ежедневных намазов по расписанию выбранного города. Сохранены ручные отключения всех и отдельных намазов. Настройки звука азана, радио и разрешения телефона не изменены.

### 619 · Радио SALAH · 16 декабря 2026
Ежедневные программы из общего каталога 78 чтецов. В суточном эфире записи не повторяются, «Аль-Бакара» звучит около 23:00 по времени ведущего, если помещается до конца эфира. Объявления и азан учитывают город слушателя. Время эфира остаётся общим. Изменения не запускают эфир автоматически.

### 620 · Радио SALAH · 17 декабря 2026
Подготовлен отдельный режим 24/7 для запуска владельцем или администратором. Общая программа меняется после завершения суры. Чат и идентификатор эфира сохраняются. Уведомление о запуске отправляется один раз. Время вечерней «Аль-Бакары» определяется по городу ведущего, время азана и напоминаний — по городу слушателя. Ограниченные эфиры 3, 6, 12 и 24 часа работают по-прежнему.

Перед выпуском применить миграцию 20261216200000_radio_continuous.sql, затем обновить radio-program вместе с day.mjs и проверить состояние без запуска эфира. Проверки в scripts/check-radio-continuous.mjs, check-radio-timeline.mjs и check-radio-windows.mjs используют локальную базу и тестовый плеер. Для каталога чтецов обновлять серверную копию через node scripts/build-radio-continuous.mjs.

### 621 · Радио и азкары · 17 декабря 2026
В студии пять вариантов длительности в одной строке. До начала эфира показывается выбранная длительность. В списках азкаров компактные карточки с прогрессом, общим количеством повторений и избранным. Локальные проверки в check-radio-continuous и check-practice-content-i18n.

### 622 · Фоновое воспроизведение Радио SALAH · 17 декабря 2026
В режиме общего эфира завершение записи обрабатывается также при последнем событии паузы или обновлении позиции в фоне. Переход на том же плеере без очистки источника. Проверка check-radio-reconnect моделирует разные порядки событий для студии и слушателя, ручную паузу и прерывание. Физический iPhone требует отдельной проверки. Все 114 сур входят в ротацию, Аль-Бакара остаётся на вечер. Перемешивание меняет очередь только после защищённого участка, сохраняя ID и часы эфира. Проверки check-radio-day, check-radio-timeline и check-radio-continuous. До выпуска клиента требуется применить миграцию radio_shuffle и обновить radio-program.

### 623 · Утреннее напоминание и Радио SALAH · 17 декабря 2026
Напоминание о прослушивании Корана в 09:00 по времени города для подключённых уведомлений. Отдельный выключатель, пропуск после минуты слушания, переход к чтецам. Проверки check-push, check-morning-worker и check-native-reminder-plan. В эфире добавлены девять коротких реплик в двух голосах в существующих часовых интервалах между сурами. Проверки check-radio-timeline и check-radio-broadcast. Нужна проверка доставки на физических телефонах.

Supertonic 3 M2 и M5 для 623. Девять собственных реплик по 2,403 секунды в двух голосах синтезированы локально штатными голосами модели. В файлах только речь. Отпечатки всех 18 записей внесены в реестр медиа.

### 624 · Слушаем вместе · 17 декабря 2026
Коран и Радио SALAH можно слушать группой с одного устройства. Участники подтверждают приглашение по QR-коду или ссылке. Время в личной статистике хранится отдельно от рейтинга чтецов. Добавлены недельная сводка, вечернее напоминание по желанию, предложения сур в чате и зимние эффекты на обоях. Проверки check-listen-together, check-listening-persistence и check-live-listening-total. На физических телефонах совместный режим пока не проверен.

### 625 · 17 декабря 2026

**Слушаем вместе.** На iPhone у владельца при открытии из плеера видна только кнопка «Повторить». В журнале 6 из 6 вызовов старого маршрута вернули HTTP 503 с PGRST002. В проекте нет открытых схем Data API. В 625 запрос идёт в отдельную функцию listen-together. Она проверяет токен и действующую сессию, затем вызывает существующую функцию БД в транзакции от роли authenticated. Без изменения таблиц, разрешений или данных пользователей. Перед выпуском клиента требуется развернуть listen-together. Проверки check-listen-together-api, check-listen-together и два окна Edge с локальным PostgreSQL, тестовыми аккаунтами и имитацией первого отказа 503 прошли. Проверка на телефоне остаётся открытой.

**Пятничная хутба.** Отдельная работа по Мекке и Медине. Подготовлены выбор перевода и отделение записи от актуального выпуска. Для обновления каталога требуется функция haramain-khutbah. Прямой эфир на iPhone и задержка перевода пока не подтверждены. Владелец запросил общий выпуск 625 для всех пользователей.

### 626 · Слушаем вместе · 17 декабря 2026

Время подключённых слушателей входит в «Всего» в «Топ SALAH» за день, неделю, месяц и всё время при включённом участии. Читаем уже накопленное время из серверных итогов. У ведущего учитывается обычное воспроизведение. Рейтинг чтецов и портреты не меняются. Для выпуска требуется обновить функцию reciter-competition и клиент.

На главной золотистый значок показывает число участников. В окне группы показываем текущее число участников без шкалы свободных мест. В группе до 10 человек с ведущим. Один QR-код или ссылка действуют первые 10 минут. Проверены заполнение группы, отказ одиннадцатому, возврат места и переходы по разделам в Edge на тестовых аккаунтах с локальной БД. Прошли 29 из 29 автоматических проверок и сверка размеров ресурсов. На реальных телефонах пока не проверено. Владелец запросил публикацию 626 для всех пользователей.

### После 626 · Близкие · 17 декабря 2026

В «Слушаем вместе» для Корана и Радио SALAH ведущему доступны «QR-код» и «Близкие», участнику — «Встреча» и «Близкие». Инициалы и ник, отметка присутствия, запрос с явным ответом, повторное приглашение в одно нажатие. Список близких личный. Новые участники видят предупреждение о видимости ника перед входом. Участники старых версий без этого предупреждения не попадают в новый список для добавления. Запрос привязан к двум действующим подключениям. При выходе любой из сторон он удаляется.

До публикации необходимы миграция 20261217101500_together_contacts.sql и обновление функции listen-together, затем клиент. Учёт времени остаётся в исходной функции. Проверено локально на PostgreSQL и в двух окнах Edge с тестовыми аккаунтами. Проверка на физическом телефоне остаётся открытой.

### Кандидат 627 · Новости · 17 декабря 2026

Внутри приложения пять карточек о Радио SALAH, совместном прослушивании, близких, пятничной хутбе и разделе «Аджр». Анимация «Аджра» показывает два уровня приглашений. Обзор доступен на восьми языках. Кнопка «Понятно» закрывает новость с сохранением отметки о прочтении. Каждая карточка принимает одну реакцию от подтверждённого аккаунта. Можно изменить или снять её. Ответ сервера содержит общие числа и отметку о собственном выборе. Не публикуются списки пользователей. Применяются ограничения аудитории. Отдельная рассылка не предусмотрена.

Перед выпуском дополнительно применить 20261217102500_release_reactions.sql и развернуть release-reactions. Проверки включают check-release-reactions и обе проверки listen-together. Кандидат проверяется локально, без изменений в действующей базе.

Для 627 добавлена 20261217123000_together_wakeup.sql. Приглашение и вход участника вызывают обновление по закрытому каналу. Содержимое приглашения читается через проверенную сессию. При отсутствии соединения остаётся опрос. Результат отправки виден у имени, выход выделен. Проверены два локальных клиента и имитация сигнала с отключением канала. Проверка на устройствах не проводилась.

### SALAH 628

Радио открывает полную программу даже при поэтапном выпуске чтецов. Число активных подключений доступно на главной и в эфире 24/7. Время радио учитывается отдельно без дополнительных портретов. Для сервера нужны 20261217173000_radio_progress.sql и обновления reciter-competition и radio-program. Переключатель «Живое небо» открыт всем без автоматического включения. Обновлены снег в Тюмени и Омске и системные эмодзи сообщений. Проверка на устройствах ещё не проводилась.

### SALAH 629

Радио сохраняет плеер при переходах. Число слушателей на главной обновляется после подтверждения сервером. В рейтинге красные волны обозначают эфир, наушники обозначают обычное прослушивание. Для этого нужны миграция radio_listener_badge и обновление reciter-competition. В обращениях обновлена запись голосовых сообщений, в студии добавлена локальная проверка микрофона. Физическая проверка на телефоне остаётся открытой.

## 18 декабря 2026 · Локальные изменения после 629

- Радио SALAH. В новых программах, ручном подборе, заявках и серверной проверке исключены Абдуллах Хайят и Зайн Мухаммад Ахмад. Личный каталог сохранён. Проверено 18 программ 24/7 в трёх часовых поясах. В ротации 77 чтецов. Перед выпуском согласовать смену программы на границе суры, учитывая пересчёт суток из сохранённого состояния. Работающий эфир не менялся.
- Топ SALAH. Красный значок радио и наушники имеют одинаковую рамку 14 × 14 и рисунок 10 × 10. Уточнена передача признака прослушивания при входе на середине суры и быстрых переходах.
- Абдуллах аль-Карафи. Поиск также по «Курафи». В каталоге 79 чтецов. Проверены HTTP 206 и заголовки 114 MP3, длительности рассчитаны по данным файлов. Полного прослушивания не было. Только онлайн. Портрет Way2Quran требует проверки права на распространение. Распознавание по голосу не добавлено.
- Обращения. Проверены конфликт с режимом воспроизведения, резервные параметры записи, отмена выдачи ссылки и загрузки, поздние ответы, повтор с тем же идентификатором. Причина ошибки конкретного iPhone не подтверждена. Проверить на установленном приложении с разрешением на микрофон, коротким касанием и удержанием, после радио, с MOV и медленной сетью.
- Локально прошли 53 сценария, после исключений повторно 17, дополнительно проверены заявка в эфир и отмена ожидания ссылки. Сборка Android с исходным номером 629 только для проверки объёма занимает 104 845 821 байт. Нужна повторная проверка объёма при выпуске. Изменения сервера, миграция и клиент не опубликованы.


## 18 декабря 2026 · Изменение состава после предыдущей проверки

Камиль Самигуллин исключён из каталога, программ радио, базы распознавания, списка новых чтецов и иллюстрации прежнего обновления. Портрет и старый снимок исключены из комплекта. Удалено 3699 пар из базы распознавания с перенумерацией следующих записей. Сохранена совместимость со старой статистикой и резервными копиями. После добавления аль-Карафи в личном каталоге 78 чтецов, для радио доступны 76. Другие кандидатуры только предложены. Сборка для проверки объёма занимает 104 698 485 байт. Выпуска и изменения активного эфира не было.

## 18 декабря 2026 · Локальные изменения после 629

- Радио. Воспроизведено смещение на 1,447 с у заставки длиной 2,403 с. При естественной смене файла сохраняем начало, включая ручную и часовую заставки и отдельные аяты. Допустимое отставание до 6 с, свыше него восстанавливается позиция эфира. При отставании свыше 1,5 с на устройствах с сохранением высоты голоса скорость временно 1,015. Вход, ручное продолжение, восстановление сети и возврат после местного азана ориентируются на эфир.
- Возврат с главной. При истёкшей проверке роли повторно проверяем кабинет и личность с сохранением фонового плеера. При временной недоступности доступно повторное подтверждение. До разрешения сервера закрытые функции недоступны. При позднем подтверждении на странице слушателя сохраняем активный звук и предлагаем переход в управление.
- В каталоге 84 чтеца. Для шести новых доступна онлайн-библиотека. Проверены HTTP 206 и два последовательных MPEG-заголовка для 504 файлов. Полнота содержания не подтверждена прослушиванием. Фото Шарифа Мустафы ожидается от владельца, временно используется стандартный значок. Источники и статус прав в docs/reciters-630-provenance.json. До подтверждения прав для эфира и длительностей все шесть исключены из ротации. В радио 76 чтецов. Новых голосовых отпечатков нет.
- Итоговые результаты 54 локальных проверок с повторными прогонами сохранены в ../radio630/candidate630-review.json. Сверена контрольная сумма пробной Android-сборки на базовой версии 629, 104762166 байт. При выпуске потребуется пересборка с новым номером. На реальном iPhone и Android не проверено. Изменения каталога, серверных списков и миграция не опубликованы. Действующий эфир не менялся.

## 18 декабря 2026 · Ещё пять чтецов в кандидате 630

- Теперь в личном каталоге 89 чтецов. Абдуллах аль-Карафи уже был в каталоге и в списке из 76 чтецов радио. Добавлены Абдулазиз аз-Захрани, Адиль аль-Кальбани, Мустафа Раад аль-Аззави, Айман Рушди Сувайд (учебное чтение) и Омар аль-Казабри (Варш от Нафи). Каждый доступен онлайн со 114 сурами. Пять новых имён остаются вне эфира и распознавания. Источники записей и фотографий сохранены в docs/reciters-630-provenance.json, разрешение на распространение портретов не подтверждено.
- Проверены 570 адресов короткими HTTP Range запросами и последовательными MPEG-заголовками, в том числе 13 файлов аль-Кальбани с блоком WRAP05. Полностью записи не прослушивали. Все 30 повторных локальных проверок прошли, дополнительно проверены карточки в фильтре «Новые» и поиск по арабским именам. Сверены SHA-256 и состав пробного пакета Android на исходной версии 629. Размер 104834373 байта, запас 23227 байт, при выпуске обязательно пересобрать и перепроверить. Публикации и применения миграции на рабочем сервере не было.

## Выпуск 630 · 18 декабря 2026

Добавлен цветной портрет Шарифа Мустафы анфас из публикации студии на SoundCloud. Для текстовых ресурсов пакета Android усилено сжатие ZIP с сохранением формата, содержимого и прежнего ограничения размера. В каталоге 89 чтецов. Состав и проверки кандидата перечислены выше. Публикация не подтверждает проверку на телефоне.

## Выпуск 631 · 18 декабря 2026

Добавлены пять чтецов для онлайн-прослушивания Корана. Семь сомнительных фрагментов Джабира исключены. Повторное подключение при зависании после возврата в эфир ограничено одной попыткой. Для пакета Android устранено дублирование одинаковых значков. Нужна проверка на реальном iPhone.

Поле ввода в чате радио выделяется единой рамкой формы. При возврате в эфир движение аудио проверяется отдельно от коррекции времени. Повторный запуск отменяется при ручной паузе.

Пять новых чтецов включены в выбор и автоматическую ротацию радио с новой программы. Для уже начатого дня сохранён прежний состав. В рейтинге источник для подключившихся по приглашению определяется по активному совместному прослушиванию. Расчёт времени не менялся.

## Выпуск 632 · 18 декабря 2026

Добавлены краткие сведения о чтецах и отметки имамов. Обновлены совместное прослушивание и отображение активности при выходе из азкаров, восстановление радио и Корана, запись голосовых сообщений, сторис и хутба. Доработаны снег и свет сухой облачности. Требуется проверка на реальных телефонах.

## Выпуск 633 · 18 декабря 2026

Защита настроек и отметок намазов при сбоях локального хранилища. Уточнены предупреждения. Улучшено управление радио при смене суры и после системной паузы. Ограничено ожидание сеанса в «Слушаем вместе» и «Аджр», сокращены обновления текста главной. Проверка на устройствах остаётся отдельной задачей.

## Выпуск 634 · 18 декабря 2026

Радио SALAH показывает результат локальной проверки микрофона рядом с кнопкой. Исправлены запрос микрофона после воспроизведения и возврат к текущей суре после блокировки звука студии. Ручная пауза сохраняется. В Тюмени и Омске смягчены тени на снегу при плотной облачности. Для проверки на физических телефонах и в рабочем эфире нужны отдельные испытания.

### Радио · Минута с Кораном

Вступление «В эфире Радио Салах. Минута с Кораном» подготовлено локально штатными голосами Supertonic 3 M2 и M5. Только объявление программы. Для арабского текста используется запись чтения Мишари аль-Афаси, затем звучит перевод смыслов Эльмира Кулиева.

## Выпуск 635 · 18 декабря 2026

«Минута с Кораном» теперь только в Радио SALAH. В конце суточной программы 24/7 после полной суры звучат объявление, чтение аята и перевод смыслов. В радио можно повторить выпуск отдельно. На страницах «О приложении» и «Источники» исправлено положение нижнего меню.

## Выпуск 636 · 19 декабря 2026

Однократное знакомство на главной для действующих пользователей. Подсказки о радио, совместном прослушивании и «Аджре» учитывают ограничения аудитории. Упрощены поиск чтеца, профиль и мини-плеер. «Моя неделя» теперь в «Моём топе». Меню и кнопки рейтинга сохранены. Обновлены восстановление радио и синхронизация совместного прослушивания. В обзоре обновления и в разделе «Оформление и атмосфера» можно выбрать светлую тему главной страницы. В обзоре показаны дневной и ночной вид, ползунок меняет оформление сразу. Полноэкранный фон и погода сохранены. По умолчанию остаётся стандартная тема. Без рассылки.

## SALAH 637 · 19.12.2026

Светлая тема доступна по выбору для разделов «Знания», «Коран», «Азкары» и «Меню». У радио в этой теме тёмно-зелёное оформление. Стандартная тема остаётся основной. В «Возможностях SALAH» можно открыть нужный раздел. Повторный запуск доступен из настроек. Физические телефоны не проверялись.

## 2026-12-19 · Светлые разделы

- Выпуск 638 для всех пользователей. Выбранная светлая тема распространяется на вложенные страницы, окна и плеер. Стандартная тема сохранена. У чтения и Мусхафа отдельный выбор фона в каждой теме. Изменения цветов требуют запуска `node scripts/build-light-sections.mjs` до пересчёта размеров ресурсов.
- «Основы веры» разделены на группы из пяти и шести карточек. Сохранены исходные тексты и ссылка. В мини-плеере видны воспроизведение и закрытие. Нажатие на название или портрет открывает плеер. Карточка «Что нового» прокручивается над нижней панелью.
- Выполнены локальные автоматические проверки и проверка разметки в Edge на четырёх размерах. Остаётся проверка на физическом iPhone, включая переходы из «Знаний» и прокрутку при активном плеере. Владелец запросил публикацию 638 для всех пользователей.

## 2026-12-19 · Небо у верхней границы экрана

- После выпуска 638 владелец показал светлую полосу за часами на iPhone. В локальной версии белая подложка ограничена внутренними страницами, на главной фон за строкой состояния учитывает освещение. Убран белый градиент у верхнего края. Проверка системной строки на iPhone остаётся открытой.

## 2026-12-19 · После выпуска 638

- Карточки знакомства с кнопкой и подсказкой. Свайп и стрелки переключают шаги. При переходе в раздел можно вернуться к той же карточке. Выбор города, ограничения профиля и ручной повтор сохранены.
- Светлая тема. Проверить на iPhone верхний край чата с клавиатурой и без неё, фон главной, значок радио, расписание, окно обновления, Азкары, Аджр, значки кабинета и топы.
- При отказе записи из-за нехватки места повторить её один раз после удаления устаревшей погоды и при необходимости восстанавливаемых данных о длительности аятов. Оставить предупреждение при повторном отказе. Не удалять расписания, записи, настройки и личные данные.

## 640 · Проверка светлой темы на iPhone

- Коран. Заголовок, микрофон и QR ниже зоны размытия в обеих вкладках.
- О приложении. Светлый фон под заголовком и до нижнего края, контрастные стрелки. Скругление кнопки Instagram SALAH 16 px, до нижнего края 20 px.
- Кабинет владельца и Пользователи. Сохранить размеры карточек, убрать только внешнюю рамку и тень.
- Мой топ и Топ SALAH. Одинаковое оформление в каталоге, краткие подписи Чтецы и Слушатели.
- Аджр. Тёмно-зелёное время как на кнопке приглашения, в том числе при обновлении секунд. Проверить появление при открытии и режим без движения.
- Знания. В строках видна только стрелка справа, в верхней карточке оставлена полная кнопка.

## 641 · Светлая тема

- Заголовки основных разделов на уровне Меню и Азкаров. Видео-новости в общем стиле меню. Янтарный акцент личного топа. На физическом iPhone проверить начало страницы, расстояние до карточки и возврат из урока.

## 642 · Итог прослушивания, кольца и скорость каталога

- Сравнить общий итог за всё время после обновления обоих экранов. Для выпуска требуется обновить account-referrals вместе с модулем listening-totals. Записи прослушивания не изменять. Проверить на iPhone поиск, загрузку и обводку портретов.

- При обрыве связи или нехватке места удалять только новый незавершённый кеш этой установки. Проверить возврат к 641 без сети и повторную установку 642.
- При явном отсутствии сети сразу читать проверенный каталог из кеша. При первом обращении после возврата сети запрашивать актуальный каталог.
- На крупных iPhone в портретной ориентации проверить нижний край таблицы (+2,5 CSS px). Сверить верхний край, азкары и плеер с 641.
- Умра. В карточке миката проверить слова вступления в ихрам, на шагах 8 и 9 — зикр на холмах и пример дуа из 2:201.

- 642. На первом запуске без сохранённых настроек предлагать светлую тему. Переключатель доступен до выбора города. Сохранить оформление действующих пользователей. Владелец запросил публикацию.

## 643 · Своё место в «Топ SALAH»

- Мятное выделение собственной строки, номера места и подпись «Вы» в обеих темах. Проверить первую тройку, места 4 и 5, полный список, режим инициалов и смену аккаунта.

## 644 · Переход к своему месту

- При открытии «Весь рейтинг» показать выделенную строку слушателя. Сохранить положение списка при обновлении времени. Если места нет, показать начало рейтинга. В строках списка выровнять время по началу ника.

## 645 · Радио после восстановления сети

- Проверить ожидание сети при возврате в приложение, пропущенное событие online, запоздалое обновление состояния сети и ручную остановку.
- Проверить на телефоне снежный рассвет с включённым живым небом, контраст таймера и переход к дождю. Контрольный пример — Тюмень, 09:04.

## 646 · Азан при входе в радио и оформление настроек

- Проверить вход по расписанию города с текущей секунды азана, границы 17 записей, возврат к эфиру и защиту от повтора.
- Проверить нажатия в меню и отсутствие тени на карточках светлых настроек.
- Проверить доступ к потоковым записям Way2Quran во всех трёх оболочках, включая Аль-Анфаль Джабира аль-Кайтана.

## 647 · Оформление радио на главной

- Проверить цвет значка, названия и числа слушателей днём и ночью, светлые края панелей и возврат к стандартной теме.

## 648 · Возврат к азану после фоновой паузы и контраст светлой темы

- Проверить возврат к текущей секунде азана после остановки фонового таймера и системной паузы, окончание 17 записей, резервный звук, ручную паузу и приоритет системного напоминания.
- Проверить 11 карточек повседневных дуа, карточку урока, значки радио, переключатели и кнопки отправки в сторис в светлой теме, затем возврат к стандартной.
- Проверить цвета медалей при равных местах и различимость соседних участников в рейтинге, не меняя размеры колец.
- Нурейн Мухаммад Сиддик (ar.noreensiddiq) исключён из новых программ Радио SALAH, подбора и заявок. Сохранить личный каталог. При выпуске синхронизировать функцию radio-program и приложение. Если в уже запущенном эфире есть его записи, обновить будущую часть программы штатным перемешиванием с сохранением текущей суры и ближайших 70 секунд. Иначе старый план доиграет до смены суток эфира.
- При переходе между 647 и 648 проверить совпадение следующего дня эфира до опроса сервера. Для старого плеера передаётся готовый план следующего дня без изменения сохранённой программы.
- «Аджр» · Проверить ссылку от другого человека во время ввода кода из письма. Повторная отправка сохраняет первое приглашение. После смены почты и отказа поле должно остаться пустым.
- «Онлайн-занятия» · Проверить восстановление начальной загрузки после потери связи и возврата из фона. Не перезапускать проверку доступа и начатый урок, не менять права.
- Радио · При переходе с 647 в первые сутки до первой смены программы сохранить текущую запись и время эфира. При штатном перемешивании заменить только будущие записи за пределами защитного интервала.

## 649 · Радио при блокировке экрана и потере связи

- Проверить текущую секунду азана при восстановлении звука до таймера, возврате сети и повторной буферизации. Проверить паузу с экрана блокировки во время загрузки и возврат к эфиру после окончания записи. Нужна отдельная проверка на iPhone.
- Топ SALAH и Аджр. При повторном запросе рейтинга и запросе одного периода сохранять учёт радио и совместного прослушивания. Проверено локально для четырёх периодов. Для выпуска требуется обновить функцию reciter-competition.
- Светлая тема. Проверить контраст в эфире Корана, настройках плеера, комментариях к сторис, вложениях чата, Кибле, Знаниях, настройках и статистике. Сверить возврат к стандартной теме.

- Хранилище. При отказе чтения сохранить закладки и отметки прежних сур. Проверить перенос старой отметки при нехватке места, запись после восстановления доступа и обновление с 647 без потери настроек.

## 650 · Мой аккаунт

- Проверить на телефоне шкалу восстановления 3/7, стрелки и расположение кнопок фотографии. В светлой теме проверить также шкалы загрузки приложения и имён Аллаха. Правила начислений сохранены.

## 651 · Слушаем вместе

- Реализованы новый QR-код без завершения встречи, значок группы и повторное подтверждение времени. Проверить на двух телефонах подключение после 10 минут, выход, смену значка и зачёт через полночь. При повторном отказе зафиксировать экран ошибки и период рейтинга. Проверить запуск с ограниченным хранилищем.

## 652 · Совместное время и положение солнца

- Подтверждать измеренное время при разной задержке соседних запросов. Проверить на двух телефонах через полночь. История не пересчитывается. Если повторится сообщение о недоступности, записать раздел и время появления.
- В существующем режиме живого неба проверить Тюмень в 13:22 на iPhone при смене таблицы и таймера. Доступ и расписание сохранены.

## 653 · Нижняя панель и список слушателей

- Проверить на iPhone «Топ SALAH» за день при медленной сети, после возврата и при закрытии списка. Проверки стилей не заменяют проверку WebKit на телефоне.

## 654 · Топ SALAH и вход

- Проверить обновление счёта при прослушивании, паузе, сворачивании и возврате на телефон. Проверить вход после снятия ограничения Supabase. Действующие квоты и данные пользователей не менялись.
