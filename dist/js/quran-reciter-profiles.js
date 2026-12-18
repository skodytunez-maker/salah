// Editorial notes live in docs/reciter-profiles.md. Never infer a post from
// nationality, a catalogue group, a Ramadan recording or a former appointment.
const biographies = {
  nabilalrifai: {
    ru: "Родился в Джидде. В 1415 году по хиджре выучил Коран наизусть и начал вести молитвы в мечети «Рамадан».",
    en: "Born in Jeddah, he memorized the Quran and began leading prayers at Ramadan Mosque in 1415 AH.",
    ar: "ولد في جدة. أتم حفظ القرآن وبدأ الإمامة في مسجد رمضان عام 1415هـ.",
    de: "Er stammt aus Dschidda. 1415 n. H. lernte er den Koran vollständig auswendig und begann, in der Ramadan-Moschee die Gebete zu leiten.",
    uz: "Jiddada tug‘ilgan. Hijriy 1415-yilda Qur’onni yod olib, Ramazon masjidida imomlik qila boshlagan.",
    az: "Ciddədə doğulub. Hicri 1415-ci ildə Quranı əzbərləyib və Ramazan məscidində imamlığa başlayıb.",
    kk: "Жиддада туған. Хижраның 1415 жылы Құранды жаттап, Рамазан мешітінде имамдық ете бастады.",
    tg: "Дар Ҷидда таваллуд шудааст. Соли 1415 ҳиҷрӣ Қуръонро аз ёд кард ва дар масҷиди Рамазон ба имомат оғоз намуд."
  },
  mahermuaiqly: {
    ru: "Учился в педагогическом колледже Медины, затем преподавал математику в Мекке.",
    en: "He studied at the Teachers’ College in Madinah and went on to teach mathematics in Makkah.",
    ar: "درس في كلية المعلمين بالمدينة المنورة ثم درّس الرياضيات في مكة المكرمة.",
    de: "Er besuchte die pädagogische Hochschule in Medina und unterrichtete später Mathematik in Mekka.",
    uz: "Madinadagi pedagogika kollejida o‘qigan, so‘ng Makkada matematikadan dars bergan.",
    az: "Mədinədə müəllimlər kollecində oxuyub, sonra Məkkədə riyaziyyatdan dərs deyib.",
    kk: "Мәдинадағы педагогикалық колледжде оқып, кейін Меккеде математикадан сабақ берген.",
    tg: "Дар коллеҷи омӯзгории Мадина таҳсил карда, сипас дар Макка аз математика дарс дод."
  },
  abdullahaljuhany: {
    ru: "Родился в 1976 году. Получил разрешение на передачу чтения Корана от нескольких учёных.",
    en: "Born in 1976, he received authorization to transmit Quran recitations from several scholars.",
    ar: "ولد عام 1976 وأجازه في تلاوة القرآن عدد من العلماء.",
    de: "Er wurde 1976 geboren. Mehrere Gelehrte erteilten ihm die Lehrbefugnis für die Koranrezitation.",
    uz: "1976-yilda tug‘ilgan. Bir necha olimdan Qur’on qiroati bo‘yicha ijoza olgan.",
    az: "1976-cı ildə doğulub. Bir neçə alimdən Quran qiraəti üzrə icazə alıb.",
    kk: "1976 жылы туған. Бірнеше ғалымнан Құран қырағаты бойынша ижаза алған.",
    tg: "Соли 1976 таваллуд шудааст. Аз чанд олим барои қироати Қуръон иҷоза гирифтааст."
  },
  bandarbalilah: {
    ru: "Родился в 1975 году. Преподавал в мечети аль-Харам и вошёл в Совет старших учёных Саудовской Аравии.",
    en: "Born in 1975, he taught at the Grand Mosque and joined the Saudi Council of Senior Scholars.",
    ar: "ولد عام 1975 ودرّس في المسجد الحرام وأصبح عضوًا في هيئة كبار العلماء بالسعودية.",
    de: "Geboren 1975, lehrte er an der Großen Moschee und wurde Mitglied des saudischen Rats der Großgelehrten.",
    uz: "1975-yilda tug‘ilgan. Masjidul Haromda dars bergan va Saudiya Arabistoni Katta ulamolar kengashiga a’zo bo‘lgan.",
    az: "1975-ci ildə doğulub. Məscidül-Həramda dərs deyib və Səudiyyə Ərəbistanının Böyük Alimlər Şurasına üzv seçilib.",
    kk: "1975 жылы туған. Харам мешітінде дәріс беріп, Сауд Арабиясының Жоғары ғұламалар кеңесіне мүше болды.",
    tg: "Соли 1975 таваллуд шудааст. Дар Масҷидулҳаром дарс дод ва узви Шурои уламои бузурги Арабистони Саудӣ шуд."
  },
  yasseraldossaricontinuous: {
    ru: "Преподавал в Университете короля Сауда. Один из его учителей — шейх Абдуллах ибн Джибрин.",
    en: "He taught at King Saud University and studied under Sheikh Abdullah ibn Jibrin.",
    ar: "درّس في جامعة الملك سعود ومن شيوخه عبد الله بن جبرين.",
    de: "Er lehrte an der König-Saud-Universität. Zu seinen Lehrern zählte Scheich Abdullah ibn Dschibrin.",
    uz: "Podshoh Saud universitetida dars bergan. Ustozlaridan biri shayx Abdulloh ibn Jibrin.",
    az: "Kral Səud Universitetində dərs deyib. Müəllimlərindən biri şeyx Abdullah ibn Cibrin olub.",
    kk: "Сауд король университетінде дәріс берген. Ұстаздарының бірі — шейх Абдулла ибн Жибрин.",
    tg: "Дар Донишгоҳи шоҳ Сауд дарс додааст. Яке аз устодонаш шайх Абдуллоҳ ибни Ҷибрин буд."
  },
  abdurrahmanalsudais: {
    ru: "Родился в 1962 году. Возглавил Управление по религиозным делам двух святынь в Мекке и Медине.",
    en: "Born in 1962, he was appointed head of religious affairs at the two holy mosques.",
    ar: "ولد عام 1962 وتولى رئاسة الشؤون الدينية بالمسجد الحرام والمسجد النبوي.",
    de: "Er wurde 1962 geboren und übernahm die Leitung der religiösen Angelegenheiten der beiden heiligen Moscheen.",
    uz: "1962-yilda tug‘ilgan. Makka va Madinadagi ikki muqaddas masjidning diniy ishlar boshqarmasiga rahbarlik qilgan.",
    az: "1962-ci ildə doğulub. Məkkə və Mədinədəki iki müqəddəs məscidin dini işlər idarəsinə rəhbərlik edib.",
    kk: "1962 жылы туған. Мекке мен Мәдинадағы екі қасиетті мешіттің діни істер басқармасын басқарған.",
    tg: "Соли 1962 таваллуд шудааст. Роҳбарии идораи корҳои динии ду масҷиди муқаддаси Маккаву Мадинаро ба уҳда гирифт."
  },
  badralturki: {
    ru: "В октябре 2024 года его назначили имамом Заповедной мечети в Мекке.",
    en: "He was appointed imam of the Grand Mosque in Makkah in October 2024.",
    ar: "عُيّن إمامًا للمسجد الحرام بمكة المكرمة في أكتوبر 2024.",
    de: "Im Oktober 2024 wurde er zum Imam der Großen Moschee in Mekka ernannt.",
    uz: "2024-yil oktabrda Makkadagi Masjidul Haromga imom etib tayinlangan.",
    az: "2024-cü ilin oktyabrında Məkkədə Məscidül-Hərama imam təyin olunub.",
    kk: "2024 жылдың қазанында Меккедегі Харам мешітіне имам болып тағайындалды.",
    tg: "Моҳи октябри соли 2024 имоми Масҷидулҳароми Макка таъйин шуд."
  },
  alwaleedalshamsan: {
    ru: "В октябре 2024 года вместе с Бадром ат-Турки стал имамом мечети аль-Харам.",
    en: "He was appointed imam of the Grand Mosque alongside Badr al-Turki in October 2024.",
    ar: "عُيّن مع بدر التركي إمامًا للمسجد الحرام في أكتوبر 2024.",
    de: "Im Oktober 2024 wurde er gemeinsam mit Badr at-Turki zum Imam der Großen Moschee ernannt.",
    uz: "2024-yil oktabrda Badr at-Turkiy bilan birga Masjidul Haromga imom etib tayinlangan.",
    az: "2024-cü ilin oktyabrında Bədr ət-Türki ilə birlikdə Məscidül-Hərama imam təyin olunub.",
    kk: "2024 жылдың қазанында Бәдір әт-Түркимен бірге Харам мешітіне имам болып тағайындалды.",
    tg: "Моҳи октябри соли 2024 ҳамроҳи Бадр ат-Туркӣ имоми Масҷидулҳаром таъйин шуд."
  },
  abdullahalqarafi: {
    ru: "В октябре 2024 года его назначили имамом мечети Пророка в Медине.",
    en: "He was appointed imam of the Prophet’s Mosque in Madinah in October 2024.",
    ar: "عُيّن إمامًا للمسجد النبوي في أكتوبر 2024.",
    de: "Im Oktober 2024 wurde er zum Imam der Prophetenmoschee in Medina ernannt.",
    uz: "2024-yil oktabrda Madinadagi Masjidun Nabaviyga imom etib tayinlangan.",
    az: "2024-cü ilin oktyabrında Mədinədə Peyğəmbər məscidinə imam təyin olunub.",
    kk: "2024 жылдың қазанында Мәдинадағы Пайғамбар мешітіне имам болып тағайындалды.",
    tg: "Моҳи октябри соли 2024 имоми Масҷиди Набавӣ дар Мадина таъйин шуд."
  },
  abdulbarialthubaity: {
    ru: "В 1993 году стал имамом и проповедником мечети Пророка.",
    en: "He was appointed imam and preacher of the Prophet’s Mosque in 1993.",
    ar: "أصبح إمامًا وخطيبًا للمسجد النبوي عام 1993.",
    de: "1993 wurde er Imam und Prediger der Prophetenmoschee.",
    uz: "1993-yilda Masjidun Nabaviy imom-xatibi bo‘lgan.",
    az: "1993-cü ildə Peyğəmbər məscidinin imamı və xətibi olub.",
    kk: "1993 жылы Пайғамбар мешітінің имамы әрі хатибі болды.",
    tg: "Соли 1993 имомхатиби Масҷиди Набавӣ шуд."
  },
  alialhuthaifi: {
    ru: "Родился в 1947 году. Вырос в семье имама и с детства изучал Коран.",
    en: "Born in 1947, he grew up in the family of an imam and studied the Quran as a child.",
    ar: "ولد عام 1947 ونشأ في بيت إمام ودرس القرآن منذ صغره.",
    de: "Er wurde 1947 als Sohn eines Imams geboren und lernte schon als Kind den Koran.",
    uz: "1947-yilda imom oilasida tug‘ilgan. Bolaligidan Qur’on o‘rgangan.",
    az: "1947-ci ildə imam ailəsində doğulub. Uşaqlıqdan Quran öyrənib.",
    kk: "1947 жылы имам отбасында туған. Құранды бала кезінен үйренген.",
    tg: "Соли 1947 дар оилаи имом таваллуд шудааст. Аз кӯдакӣ Қуръон омӯхтааст."
  },
  abdulmuhsinalqasim: {
    ru: "Родился в Мекке. С 1997 года служит в мечети Пророка, совмещая служение с работой судьи.",
    en: "Born in Makkah, he became an imam in Madinah in 1997 and also served as a judge.",
    ar: "ولد في مكة وعُيّن إمامًا للمسجد النبوي عام 1997 وجمع بين الإمامة والقضاء.",
    de: "Er stammt aus Mekka. 1997 wurde er Imam der Prophetenmoschee und war auch als Richter tätig.",
    uz: "Makkada tug‘ilgan. 1997-yilda Masjidun Nabaviyga imom etib tayinlangan. Qozilik ham qilgan.",
    az: "Məkkədə doğulub. 1997-ci ildə Peyğəmbər məscidinin imamı olub. Qazı kimi də çalışıb.",
    kk: "Меккеде туған. 1997 жылы Пайғамбар мешітіне имам болып тағайындалған. Қази қызметін де атқарған.",
    tg: "Дар Макка таваллуд шудааст. Соли 1997 имоми Масҷиди Набавӣ шуд. Ҳамзамон қозӣ низ буд."
  },
  salahalbudair: {
    ru: "В 1998 году стал имамом и проповедником мечети Пророка в Медине.",
    en: "He became an imam and preacher of the Prophet’s Mosque in 1998.",
    ar: "أصبح إمامًا وخطيبًا للمسجد النبوي عام 1998.",
    de: "1998 wurde er Imam und Prediger der Prophetenmoschee in Medina.",
    uz: "1998-yilda Madinadagi Masjidun Nabaviy imom-xatibi bo‘lgan.",
    az: "1998-ci ildə Mədinədə Peyğəmbər məscidinin imamı və xətibi olub.",
    kk: "1998 жылы Мәдинадағы Пайғамбар мешітінің имамы әрі хатибі болды.",
    tg: "Соли 1998 имомхатиби Масҷиди Набавии Мадина шуд."
  },
  abdullahalbuayjan: {
    ru: "В 2013 году ему доверили вести молитвы в мечети Пророка в Медине.",
    en: "He was appointed imam of the Prophet’s Mosque in Madinah in 2013.",
    ar: "أُسندت إليه إمامة المصلين في المسجد النبوي عام 2013.",
    de: "2013 wurde ihm die Leitung der Gebete in der Prophetenmoschee anvertraut.",
    uz: "2013-yilda Masjidun Nabaviyda namozlarga imomlik qilish unga topshirilgan.",
    az: "2013-cü ildə Peyğəmbər məscidində namazlara imamlıq etmək ona həvalə olunub.",
    kk: "2013 жылы оған Пайғамбар мешітінде намазға имамдық ету тапсырылды.",
    tg: "Соли 2013 ба ӯ имомати намозҳоро дар Масҷиди Набавӣ супурданд."
  },
  khalidalmuhanna: {
    ru: "В 2019 году его назначили имамом мечети Пророка в Медине.",
    en: "He was appointed imam of the Prophet’s Mosque in Madinah in 2019.",
    ar: "عُيّن إمامًا للمسجد النبوي عام 2019.",
    de: "2019 wurde er zum Imam der Prophetenmoschee in Medina ernannt.",
    uz: "2019-yilda Masjidun Nabaviyga imom etib tayinlangan.",
    az: "2019-cu ildə Peyğəmbər məscidinə imam təyin olunub.",
    kk: "2019 жылы Пайғамбар мешітіне имам болып тағайындалды.",
    tg: "Соли 2019 имоми Масҷиди Набавӣ таъйин шуд."
  },
  ahmadalhuthaifi: {
    ru: "Сын имама Али аль-Хузайфи. В Медине также вёл молитвы в мечети Куба.",
    en: "The son of Imam Ali al-Hudhaifi, he also led prayers at Quba Mosque in Madinah.",
    ar: "هو ابن الإمام علي الحذيفي، وأمّ المصلين أيضًا في مسجد قباء بالمدينة.",
    de: "Der Sohn von Imam Ali al-Hudhaifi leitete auch Gebete in der Quba-Moschee in Medina.",
    uz: "Imom Ali al-Huzayfiyning o‘g‘li. Madinadagi Qubo masjidida ham imomlik qilgan.",
    az: "İmam Əli əl-Hüzeyfinin oğludur. Mədinədə Quba məscidində də imamlıq edib.",
    kk: "Имам Әли әл-Хузайфидің ұлы. Мәдинадағы Құба мешітінде де имамдық еткен.",
    tg: "Писари имом Алӣ ал-Ҳузайфӣ аст. Дар масҷиди Қубои Мадина низ имомат кардааст."
  },
  ahmadtalib: {
    ru: "В 2013 году получил назначение в мечеть Пророка в Медине.",
    en: "He was appointed to the Prophet’s Mosque in Madinah in 2013.",
    ar: "عُيّن في المسجد النبوي عام 2013.",
    de: "2013 wurde er an die Prophetenmoschee in Medina berufen.",
    uz: "2013-yilda Madinadagi Masjidun Nabaviyga tayinlangan.",
    az: "2013-cü ildə Mədinədə Peyğəmbər məscidinə təyinat alıb.",
    kk: "2013 жылы Мәдинадағы Пайғамбар мешітіне қызметке тағайындалды.",
    tg: "Соли 2013 ба Масҷиди Набавии Мадина таъйин шуд."
  },
  saudalshuraim: {
    ru: "В 1992 году его назначили имамом и проповедником Заповедной мечети в Мекке.",
    en: "He was appointed imam and preacher of the Grand Mosque in Makkah in 1992.",
    ar: "عُيّن إمامًا وخطيبًا للمسجد الحرام عام 1992.",
    de: "1992 wurde er Imam und Prediger der Großen Moschee in Mekka.",
    uz: "1992-yilda Masjidul Haromga imom-xatib etib tayinlangan.",
    az: "1992-ci ildə Məscidül-Hərama imam və xətib təyin olunub.",
    kk: "1992 жылы Харам мешітінің имамы әрі хатибі болып тағайындалды.",
    tg: "Соли 1992 имомхатиби Масҷидулҳароми Макка таъйин шуд."
  },
  alafasy: {
    ru: "Родился в Кувейте. В Исламском университете Медины изучал десять чтений Корана.",
    en: "Born in Kuwait, he studied the ten Quranic readings at the Islamic University of Madinah.",
    ar: "ولد في الكويت ودرس القراءات العشر بالجامعة الإسلامية في المدينة المنورة.",
    de: "Er stammt aus Kuwait und studierte die zehn Lesarten des Korans an der Islamischen Universität Medina.",
    uz: "Kuvaytda tug‘ilgan. Madina Islom universitetida o‘n qiroatni o‘rgangan.",
    az: "Küveytdə doğulub. Mədinə İslam Universitetində on qiraət üsulunu öyrənib.",
    kk: "Кувейтте туған. Мәдина Ислам университетінде Құранның он қырағатын үйренген.",
    tg: "Дар Кувайт таваллуд шудааст. Дар Донишгоҳи исломии Мадина даҳ қироатро омӯхтааст."
  },
  husary: {
    ru: "Вырос в египетской деревне Шубра-ан-Намла. В четыре года начал изучать Коран и к восьми выучил его наизусть.",
    en: "He began Quran lessons at four in Shubra al-Namlah, Egypt, and memorized the Quran by eight.",
    ar: "نشأ في شبرا النملة بمصر. بدأ تعلم القرآن في الرابعة وأتم حفظه في الثامنة.",
    de: "Er wuchs in Schubra an-Namla in Ägypten auf. Mit vier begann er den Koran zu lernen, mit acht konnte er ihn auswendig.",
    uz: "Misrning Shubra an-Namla qishlog‘ida ulg‘aygan. To‘rt yoshida Qur’on o‘rganishni boshlab, sakkiz yoshida yod olgan.",
    az: "Misirin Şubra ən-Nəmlə kəndində böyüyüb. Dörd yaşında Quranı öyrənməyə başlayıb, səkkiz yaşında əzbərləyib.",
    kk: "Мысырдың Шубра ән-Нәмлә ауылында өскен. Төрт жасында Құран үйреніп, сегіз жасында толық жаттаған.",
    tg: "Дар деҳаи Шубра ан-Намлаи Миср ба воя расид. Аз чорсолагӣ Қуръон омӯхт ва дар ҳаштсолагӣ онро аз ёд кард."
  },
  minshawi: {
    ru: "Хафиз из Верхнего Египта. Его отец также был известным чтецом Корана.",
    en: "A hafiz from Upper Egypt, he followed his father in becoming a Quran reciter.",
    ar: "حافظ من صعيد مصر، وكان والده أيضًا من مشاهير القراء.",
    de: "Er war Hafiz aus Oberägypten. Auch sein Vater war ein bekannter Koranrezitator.",
    uz: "Yuqori Misrlik hofiz. Otasi ham mashhur qori bo‘lgan.",
    az: "Yuxarı Misirdən olan hafizdir. Atası da tanınmış qari olub.",
    kk: "Жоғарғы Мысырдан шыққан хафиз. Әкесі де танымал қарилардың бірі болған.",
    tg: "Ҳофиз аз Мисри Боло. Падараш низ қории машҳур буд."
  },
  abdulbasitabdussamad: {
    ru: "Родился в 1927 году в египетской деревне Аль-Мараиза. Начал изучать Коран в детстве.",
    en: "Born in the Egyptian village of al-Maraiza in 1927, he began learning the Quran as a child.",
    ar: "ولد عام 1927 بقرية المراعزة في مصر وبدأ تعلم القرآن صغيرًا.",
    de: "Er wurde 1927 im ägyptischen Dorf al-Maraiza geboren und lernte schon als Kind den Koran.",
    uz: "1927-yilda Misrning Al-Maroiza qishlog‘ida tug‘ilgan. Bolaligidan Qur’on o‘rgangan.",
    az: "1927-ci ildə Misirin əl-Məraizə kəndində doğulub. Uşaqlıqdan Quran öyrənib.",
    kk: "1927 жылы Мысырдың әл-Мараиза ауылында туған. Құранды бала кезінен үйренген.",
    tg: "Соли 1927 дар деҳаи Ал-Мароизаи Миср таваллуд шуд. Аз кӯдакӣ Қуръон омӯхт."
  },
  muhammadalluhaidan: {
    ru: "Саудовский чтец. Совмещал служение имама с работой судьи.",
    en: "A Saudi reciter who served as both an imam and a judge.",
    ar: "قارئ سعودي جمع بين الإمامة والقضاء.",
    de: "Der saudische Rezitator war als Imam und Richter tätig.",
    uz: "Saudiyalik qori. Ham imom, ham qozi bo‘lib ishlagan.",
    az: "Səudiyyəli qaridir. Həm imam, həm də qazı işləyib.",
    kk: "Саудиялық қари. Имам әрі қази болып қызмет еткен.",
    tg: "Қории саудӣ. Ҳам имом ва ҳам қозӣ буд."
  },
  nasseralqatami: {
    ru: "Родился в 1983 году в Эр-Рияде. Его чтение получило известность в странах Персидского залива.",
    en: "Born in Riyadh in 1983, he became known for his recitation across the Gulf.",
    ar: "ولد بالرياض عام 1983 واشتهرت تلاوته في دول الخليج.",
    de: "Er wurde 1983 in Riad geboren. Seine Rezitation ist in den Golfstaaten bekannt.",
    uz: "1983-yilda Ar-Riyodda tug‘ilgan. Qiroati Fors ko‘rfazi mamlakatlarida mashhur.",
    az: "1983-cü ildə Ər-Riyadda doğulub. Qiraəti Körfəz ölkələrində tanınıb.",
    kk: "1983 жылы Эр-Риядта туған. Қырағаты Парсы шығанағы елдеріне танымал.",
    tg: "Соли 1983 дар Риёз таваллуд шудааст. Қироаташ дар кишварҳои Халиҷ маъруф аст."
  },
  abubakrshatri: {
    ru: "Саудовский чтец из Джидды, известный сильным голосом и собственной манерой чтения.",
    en: "A Saudi reciter from Jeddah known for his powerful voice and distinctive recitation.",
    ar: "قارئ سعودي من جدة عُرف بقوة صوته وأسلوبه الخاص في التلاوة.",
    de: "Der Rezitator aus Dschidda ist für seine kräftige Stimme und seinen eigenen Stil bekannt.",
    uz: "Jiddalik qori. Kuchli ovozi va o‘ziga xos qiroati bilan tanilgan.",
    az: "Ciddədən olan qari güclü səsi və özünəməxsus qiraəti ilə tanınır.",
    kk: "Жиддалық қариды жұрт қуатты дауысы мен ерекше оқу мәнері арқылы таниды.",
    tg: "Қорӣ аз Ҷидда. Бо овози қавӣ ва шеваи хоси қироаташ маъруф аст."
  },
  saadalghamdi: {
    ru: "Учился в Даммаме на востоке Саудовской Аравии. В 1990 году завершил заучивание Корана.",
    en: "He studied in Dammam in eastern Saudi Arabia and memorized the Quran in 1990.",
    ar: "درس في الدمام شرقي السعودية وأتم حفظ القرآن عام 1990.",
    de: "Er besuchte in Dammam die Schule. 1990 konnte er den gesamten Koran auswendig.",
    uz: "Dammomda ta’lim olgan. 1990-yilda Qur’onni to‘liq yod olgan.",
    az: "Dəmmamda təhsil alıb. 1990-cı ildə Quranı tam əzbərləyib.",
    kk: "Даммамда білім алған. 1990 жылы Құранды толық жаттап шықты.",
    tg: "Дар Даммом таҳсил кард. Соли 1990 ҳифзи Қуръонро ба поён расонд."
  },
  ahmadalajmi: {
    ru: "Родился 24 февраля 1968 года в Эль-Хубаре, где прошли его школьные годы.",
    en: "Born on 24 February 1968 in Al Khobar, he attended school in his hometown.",
    ar: "ولد في الخبر في 24 فبراير 1968 وتلقى تعليمه المدرسي فيها.",
    de: "Er wurde am 24. Februar 1968 in Al-Chubar geboren und ging dort zur Schule.",
    uz: "1968-yil 24-fevralda Al-Xubarda tug‘ilgan va shu yerda maktabga borgan.",
    az: "1968-ci il fevralın 24-də Əl-Xubarda doğulub və orada məktəbə gedib.",
    kk: "1968 жылғы 24 ақпанда әл-Хубарда туған. Сол қалада мектепте оқыған.",
    tg: "24 феврали соли 1968 дар Ал-Хубар таваллуд шуд ва дар ҳамон ҷо ба мактаб рафт."
  },
  faresabbad: {
    ru: "Выучил Коран в кружках при мечети Биляля ибн Рабаха в Сане, столице Йемена.",
    en: "He memorized the Quran at Bilal ibn Rabah Mosque in Sana’a, Yemen.",
    ar: "حفظ القرآن في حلقات مسجد بلال بن رباح بصنعاء عاصمة اليمن.",
    de: "In der Bilal-ibn-Rabah-Moschee in Sanaa im Jemen lernte er den Koran auswendig.",
    uz: "Yaman poytaxti San’odagi Bilol ibn Raboh masjidida Qur’onni yod olgan.",
    az: "Yəmənin paytaxtı Sənada Bilal ibn Rəbah məscidində Quranı əzbərləyib.",
    kk: "Йемен астанасы Санадағы Біләл ибн Рабах мешітінде Құранды жаттаған.",
    tg: "Дар масҷиди Билол ибни Рабоҳ дар Санъо, пойтахти Яман, Қуръонро аз ёд кард."
  },
  haniarrifai: {
    ru: "Родился в Джидде. Служил имамом и выступал с пятничными проповедями.",
    en: "Born in Jeddah, he served as an imam and delivered Friday sermons.",
    ar: "ولد في جدة وعمل إمامًا وخطيبًا للجمعة.",
    de: "Er stammt aus Dschidda, war Imam und hielt Freitagspredigten.",
    uz: "Jiddada tug‘ilgan. Imomlik qilgan va juma xutbalarini o‘qigan.",
    az: "Ciddədə doğulub. İmamlıq edib və cümə xütbələri oxuyub.",
    kk: "Жиддада туған. Имамдық етіп, жұма уағыздарын айтқан.",
    tg: "Дар Ҷидда таваллуд шуд. Имомат мекард ва хутбаи ҷумъа мехонд."
  },
  alijaber: {
    ru: "Вёл молитвы в нескольких мечетях Саудовской Аравии, в том числе в личной мечети короля Халида.",
    en: "He led prayers at several Saudi mosques, including King Khalid’s private mosque.",
    ar: "أمّ المصلين في عدة مساجد بالسعودية منها مسجد الملك خالد الخاص.",
    de: "Er leitete Gebete in mehreren saudischen Moscheen, auch in der Privatmoschee von König Khalid.",
    uz: "Saudiya Arabistonidagi bir nechta masjidda, jumladan podshoh Xolidning xususiy masjidida imomlik qilgan.",
    az: "Səudiyyə Ərəbistanının bir neçə məscidində, o cümlədən kral Xalidin şəxsi məscidində imamlıq edib.",
    kk: "Сауд Арабиясының бірнеше мешітінде, соның ішінде Халид корольдің жеке мешітінде имамдық еткен.",
    tg: "Дар чанд масҷиди Арабистони Саудӣ, аз ҷумла дар масҷиди шахсии шоҳ Холид имомат кардааст."
  },
  muhammadayyub: {
    ru: "Вырос в Мекке и начал изучать Коран в мечети Бин Ладена.",
    en: "He grew up in Makkah, where he studied the Quran at Bin Laden Mosque.",
    ar: "نشأ في مكة وبدأ تعلم القرآن في مسجد بن لادن.",
    de: "Er wuchs in Mekka auf und begann in der Bin-Laden-Moschee, den Koran zu lernen.",
    uz: "Makkada ulg‘aygan. Qur’onni Bin Lodin masjidida o‘rgana boshlagan.",
    az: "Məkkədə böyüyüb. Quranı Bin Laden məscidində öyrənməyə başlayıb.",
    kk: "Меккеде өскен. Құранды Бин Ладен мешітінде үйрене бастаған.",
    tg: "Дар Макка ба воя расид ва дар масҷиди Бин Лодин ба омӯзиши Қуръон оғоз кард."
  },
  abdullahbasfar: {
    ru: "Выучил Коран наизусть в Джидде. В 1407 году по хиджре получил иджазу по чтению Хафса от Асыма.",
    en: "He memorized the Quran in Jeddah and received an ijazah in Hafs from Asim in 1407 AH.",
    ar: "حفظ القرآن في جدة وأُجيز برواية حفص عن عاصم عام 1407هـ.",
    de: "Er lernte den Koran in Dschidda auswendig und erhielt 1407 n. H. die Idschāza für Hafs nach Asim.",
    uz: "Qur’onni Jiddada yod olgan. Hijriy 1407-yilda Osimdan Hafs rivoyati bo‘yicha ijoza olgan.",
    az: "Quranı Ciddədə əzbərləyib. Hicri 1407-ci ildə Asimdən Həfs rəvayəti üzrə icazə alıb.",
    kk: "Жиддада Құран жаттаған. Хижраның 1407 жылы Асымнан жеткен Хафс риуаяты бойынша ижаза алған.",
    tg: "Дар Ҷидда Қуръонро аз ёд кард. Соли 1407 ҳиҷрӣ аз рӯйи ривояти Ҳафс аз Осим иҷоза гирифт."
  },
  ibrahimalakhdar: {
    ru: "Родился в Медине. Полное имя — Ибрахим ибн аль-Ахдар аль-Кайим.",
    en: "Born in Madinah, his full name is Ibrahim ibn al-Akhdar al-Qayyim.",
    ar: "ولد بالمدينة المنورة واسمه إبراهيم بن الأخضر القيّم.",
    de: "Er wurde in Medina geboren. Sein voller Name ist Ibrahim ibn al-Achdar al-Qayyim.",
    uz: "Madinada tug‘ilgan. To‘liq ismi Ibrohim ibn al-Axdar al-Qayyim.",
    az: "Mədinədə doğulub. Tam adı İbrahim ibn əl-Əxdər əl-Qəyyimdir.",
    kk: "Мәдинада туған. Толық аты — Ибраһим ибн әл-Ахдар әл-Қайим.",
    tg: "Дар Мадина таваллуд шудааст. Номи пуррааш Иброҳим ибни Ал-Ахдар ал-Қайим аст."
  },
  khalidalqahtani: {
    ru: "Саудовский чтец. Вёл молитвы в мечети Абд ар-Раззака Канбара в Даммаме.",
    en: "He led prayers at Abd al-Razzaq Qanbar Mosque in Dammam, Saudi Arabia.",
    ar: "قارئ سعودي أمّ المصلين بجامع عبد الرزاق قنبر في الدمام.",
    de: "Der saudische Rezitator leitete Gebete in der Abd-ar-Razzaq-Qanbar-Moschee in Dammam.",
    uz: "Saudiyalik qori. Dammomdagi Abdurazzoq Qanbar masjidida imomlik qilgan.",
    az: "Səudiyyəli qaridir. Dəmmamda Əbdürrəzzaq Qənbər məscidində imamlıq edib.",
    kk: "Саудиялық қари. Даммамдағы Абдурраззақ Қанбар мешітінде имамдық еткен.",
    tg: "Қории саудӣ. Дар масҷиди Абдурраззоқ Қанбари Даммом имомат кардааст."
  },
  tawfeeqalsayegh: {
    ru: "Родился в Асмэре, столице Эритреи. Учился в исламском институте в Джидде.",
    en: "Born in Asmara, Eritrea, he studied at an Islamic institute in Jeddah.",
    ar: "ولد في أسمرة عاصمة إريتريا ودرس في المعهد العلمي بجدة.",
    de: "Er stammt aus Asmara, der Hauptstadt Eritreas, und besuchte ein islamisches Institut in Dschidda.",
    uz: "Eritreya poytaxti Asmarada tug‘ilgan. Jiddadagi islom institutida o‘qigan.",
    az: "Eritreyanın paytaxtı Əsmərədə doğulub. Ciddədə İslam institutunda oxuyub.",
    kk: "Эритрея астанасы Асмэрада туған. Жиддадағы ислам институтында оқыған.",
    tg: "Дар Асмара, пойтахти Эритрея, таваллуд шуд. Дар донишкадаи исломии Ҷидда таҳсил кард."
  },
  muhammadalmuhaisni: {
    ru: "Родился в 1965 году. Наряду с чтением Корана выступал с пятничными проповедями.",
    en: "Born in 1965, he delivered Friday sermons alongside his Quran recitation.",
    ar: "ولد عام 1965 وجمع بين تلاوة القرآن وخطابة الجمعة.",
    de: "Er wurde 1965 geboren und war als Koranrezitator und Freitagsprediger tätig.",
    uz: "1965-yilda tug‘ilgan. Qur’on tilovati bilan birga juma xutbalarini ham o‘qigan.",
    az: "1965-ci ildə doğulub. Quran tilavəti ilə yanaşı cümə xütbələri də oxuyub.",
    kk: "1965 жылы туған. Құран оқумен қатар жұма уағыздарын айтқан.",
    tg: "Соли 1965 таваллуд шудааст. Дар баробари қироати Қуръон хутбаи ҷумъа низ мехонд."
  },
  yahyahawwa: {
    ru: "Родился в сирийском городе Хама в 1976 году. Вырос и учился в Мекке.",
    en: "Born in Hama, Syria, in 1976, he grew up and studied in Makkah.",
    ar: "ولد في حماة بسوريا عام 1976 ونشأ ودرس في مكة.",
    de: "Er wurde 1976 in Hama in Syrien geboren, wuchs in Mekka auf und studierte dort.",
    uz: "1976-yilda Suriyaning Hamo shahrida tug‘ilgan. Makkada ulg‘aygan va o‘qigan.",
    az: "1976-cı ildə Suriyanın Həma şəhərində doğulub. Məkkədə böyüyüb və təhsil alıb.",
    kk: "1976 жылы Сирияның Хама қаласында туған. Меккеде өсіп, білім алған.",
    tg: "Соли 1976 дар шаҳри Ҳамои Сурия таваллуд шуд. Дар Макка ба воя расид ва таҳсил кард."
  },
  adelalkalbani: {
    ru: "Среди его учителей были Ахмад Мустафа и Абдуллах ибн Джибрин.",
    en: "His teachers included Ahmad Mustafa and Abdullah ibn Jibrin.",
    ar: "من شيوخه أحمد مصطفى وعبد الله بن جبرين.",
    de: "Zu seinen Lehrern gehörten Ahmad Mustafa und Abdullah ibn Dschibrin.",
    uz: "Ustozlari orasida Ahmad Mustafo va Abdulloh ibn Jibrin bor.",
    az: "Müəllimləri arasında Əhməd Mustafa və Abdullah ibn Cibrin olub.",
    kk: "Ұстаздарының қатарында Ахмад Мұстафа мен Абдулла ибн Жибрин бар.",
    tg: "Аҳмад Мустафо ва Абдуллоҳ ибни Ҷибрин аз устодонаш буданд."
  },
  muhammadjibreel: {
    ru: "Родился в египетской деревне Тахурия. К девяти годам выучил Коран наизусть.",
    en: "Born in Tahoria, Egypt, he memorized the Quran by the age of nine.",
    ar: "ولد في قرية طحوريا بمصر وأتم حفظ القرآن في التاسعة.",
    de: "Er stammt aus dem ägyptischen Dorf Tahoria. Mit neun konnte er den Koran auswendig.",
    uz: "Misrning Tahuriya qishlog‘ida tug‘ilgan. To‘qqiz yoshida Qur’onni yod olgan.",
    az: "Misirin Təhuriya kəndində doğulub. Doqquz yaşında Quranı əzbərləyib.",
    kk: "Мысырдың Тахурия ауылында туған. Тоғыз жасында Құранды жаттап шыққан.",
    tg: "Дар деҳаи Таҳурияи Миср таваллуд шуд. Дар нуҳсолагӣ Қуръонро аз ёд кард."
  },
  mustafaismail: {
    ru: "Родился 17 июня 1905 года в деревне Мит-Газаль близ Танты в Египте.",
    en: "He was born on 17 June 1905 in Mit Ghazal near Tanta, Egypt.",
    ar: "ولد في 17 يونيو 1905 بقرية ميت غزال قرب طنطا في مصر.",
    de: "Er wurde am 17. Juni 1905 in Mit Ghazal bei Tanta in Ägypten geboren.",
    uz: "1905-yil 17-iyunda Misrning Tanta shahri yaqinidagi Mit G‘azol qishlog‘ida tug‘ilgan.",
    az: "1905-ci il iyunun 17-də Misirdə Tanta yaxınlığındakı Mit Qəzal kəndində doğulub.",
    kk: "1905 жылғы 17 маусымда Мысырдың Танта қаласы маңындағы Мит-Ғазал ауылында туған.",
    tg: "17 июни соли 1905 дар деҳаи Мит-Ғазол дар наздикии шаҳри Тантои Миср таваллуд шуд."
  },
  mahmoudalbanna: {
    ru: "Родился на севере Египта в 1926 году. К одиннадцати годам выучил Коран наизусть.",
    en: "Born in northern Egypt in 1926, he memorized the Quran by eleven.",
    ar: "ولد شمال مصر عام 1926 وأتم حفظ القرآن في الحادية عشرة.",
    de: "Er wurde 1926 in Nordägypten geboren. Mit elf konnte er den Koran auswendig.",
    uz: "1926-yilda Misr shimolida tug‘ilgan. O‘n bir yoshida Qur’onni yod olgan.",
    az: "1926-cı ildə Misirin şimalında doğulub. On bir yaşında Quranı əzbərləyib.",
    kk: "1926 жылы Мысырдың солтүстігінде туған. Он бір жасында Құранды жаттап шыққан.",
    tg: "Соли 1926 дар шимоли Миср таваллуд шуд. Дар ёздаҳсолагӣ Қуръонро аз ёд кард."
  },
  muhammadaltablawi: {
    ru: "В 1956 году окончил обучение по специальности «Чтения Корана» в Аль-Азхаре.",
    en: "In 1956 he earned a qualification in Quran recitation from Al-Azhar.",
    ar: "حصل على شهادة القراءات من الأزهر عام 1956.",
    de: "1956 schloss er an der Al-Azhar sein Studium der Koranlesarten ab.",
    uz: "1956-yilda Al-Azharda Qur’on qiroatlari bo‘yicha tahsilni tamomlagan.",
    az: "1956-cı ildə Əl-Əzhərdə Quran qiraətləri üzrə təhsilini başa vurub.",
    kk: "1956 жылы әл-Азһарда Құран қырағаттары бойынша оқуын аяқтаған.",
    tg: "Соли 1956 дар Ал-Азҳар таҳсилро аз рӯйи ихтисоси қироатҳои Қуръон ба анҷом расонд."
  },
  ahmadamer: {
    ru: "Египетский чтец Ахмад Мухаммад Амир родился 3 мая 1927 года.",
    en: "The Egyptian reciter Ahmad Muhammad Amer was born on 3 May 1927.",
    ar: "ولد القارئ المصري أحمد محمد عامر في 3 مايو 1927.",
    de: "Der ägyptische Rezitator Ahmad Muhammad Amer wurde am 3. Mai 1927 geboren.",
    uz: "Misrlik qori Ahmad Muhammad Omir 1927-yil 3-mayda tug‘ilgan.",
    az: "Misirli qari Əhməd Məhəmməd Amir 1927-ci il mayın 3-də doğulub.",
    kk: "Мысырлық қари Ахмад Мұхаммад Амир 1927 жылғы 3 мамырда туған.",
    tg: "Қории мисрӣ Аҳмад Муҳаммад Омир 3 майи соли 1927 таваллуд шуд."
  },
  abdullahkhayyat: {
    ru: "Служил имамом и проповедником Заповедной мечети в Мекке.",
    en: "He served as imam and preacher of the Grand Mosque in Makkah.",
    ar: "كان إمامًا وخطيبًا للمسجد الحرام بمكة.",
    de: "Er war Imam und Prediger der Großen Moschee in Mekka.",
    uz: "Makkadagi Masjidul Haromda imom-xatib bo‘lgan.",
    az: "Məkkədə Məscidül-Həramın imamı və xətibi olub.",
    kk: "Меккедегі Харам мешітінің имамы әрі хатибі болған.",
    tg: "Имомхатиби Масҷидулҳароми Макка буд."
  },
  abdulwadoodhaneef: {
    ru: "Возглавлял кафедру чтений Корана в Университете Умм аль-Кура в Мекке.",
    en: "He headed the Quranic readings department at Umm al-Qura University in Makkah.",
    ar: "ترأّس قسم القراءات بجامعة أم القرى بمكة.",
    de: "Er leitete die Abteilung für Koranlesarten an der Umm-al-Qura-Universität in Mekka.",
    uz: "Makkadagi Ummul Quro universitetining qiroatlar kafedrasini boshqargan.",
    az: "Məkkədə Ümmül-Qura Universitetinin qiraətlər kafedrasına rəhbərlik edib.",
    kk: "Меккедегі Умм әл-Қура университетінің қырағат кафедрасын басқарған.",
    tg: "Мудири кафедраи қироатҳои Донишгоҳи Уммулқурои Макка буд."
  },
  tariqmuhammad: {
    ru: "Египетский чтец. Записывает суры в передаче Хафса от Асыма.",
    en: "An Egyptian reciter who records surahs in the Hafs narration from Asim.",
    ar: "قارئ مصري يسجّل تلاواته برواية حفص عن عاصم.",
    de: "Der ägyptische Rezitator nimmt Suren in der Überlieferung Hafs nach Asim auf.",
    uz: "Misrlik qori. Suralarni Osimdan Hafs rivoyatida yozib boradi.",
    az: "Misirli qaridir. Surələri Asimdən Həfs rəvayəti ilə səsləndirir.",
    kk: "Мысырлық қари. Сүрелерді Асымнан жеткен Хафс риуаятымен оқып жазады.",
    tg: "Қории мисрӣ. Сураҳоро бо ривояти Ҳафс аз Осим сабт мекунад."
  },
  raadalkurdi: {
    ru: "Родился в Киркуке в 1991 году. Окончил местный институт имамов и проповедников.",
    en: "Born in Kirkuk in 1991, he graduated from the city’s institute for imams and preachers.",
    ar: "ولد بكركوك عام 1991 وتخرّج في معهد الأئمة والخطباء فيها.",
    de: "Er wurde 1991 in Kirkuk geboren und absolvierte dort das Institut für Imame und Prediger.",
    uz: "1991-yilda Kirkukda tug‘ilgan. Shu shahardagi imomlar va xatiblar institutini tamomlagan.",
    az: "1991-ci ildə Kərkükdə doğulub. Orada imamlar və xətiblər institutunu bitirib.",
    kk: "1991 жылы Киркукта туған. Сол қаладағы имамдар мен хатибтер институтын бітірген.",
    tg: "Соли 1991 дар Киркук таваллуд шуд. Донишкадаи имомону хатибони он ҷоро хатм кард."
  },
  hazzaalbalushi: {
    ru: "Чтец из Омана. К четырнадцати годам выучил Коран наизусть.",
    en: "A reciter from Oman, he memorized the Quran by the age of fourteen.",
    ar: "قارئ عُماني أتم حفظ القرآن في الرابعة عشرة.",
    de: "Der Rezitator aus Oman konnte mit vierzehn den Koran auswendig.",
    uz: "Ummonlik qori. O‘n to‘rt yoshida Qur’onni yod olgan.",
    az: "Omanlı qaridir. On dörd yaşında Quranı əzbərləyib.",
    kk: "Омандық қари. Он төрт жасында Құранды жаттап шыққан.",
    tg: "Қорӣ аз Умон. Дар чордаҳсолагӣ Қуръонро аз ёд кард."
  },
  haithamaljadani: {
    ru: "Вырос в Джидде. Служил имамом и проповедником в мечети Нур ар-Рахман в районе Ас-Салама.",
    en: "He grew up in Jeddah and served as imam and preacher at Nur al-Rahman Mosque in Al Salamah.",
    ar: "نشأ في جدة وكان إمامًا وخطيبًا بمسجد نور الرحمن بحي السلامة.",
    de: "Er wuchs in Dschidda auf und war Imam und Prediger der Nur-ar-Rahman-Moschee in As-Salama.",
    uz: "Jiddada ulg‘aygan. As-Saloma mahallasidagi Nur ar-Rahmon masjidida imom-xatib bo‘lgan.",
    az: "Ciddədə böyüyüb. Əs-Səlamə məhəlləsində Nur ər-Rəhman məscidinin imamı və xətibi olub.",
    kk: "Жиддада өскен. Әс-Салама ауданындағы Нұр ар-Рахман мешітінің имамы әрі хатибі болған.",
    tg: "Дар Ҷидда ба воя расид. Имомхатиби масҷиди Нур ар-Раҳмон дар маҳаллаи Ас-Салома буд."
  },
  haithamaldukhain: {
    ru: "При поддержке Qatar Foundation записал своё первое полное чтение Корана в передаче Хафса от Асыма.",
    en: "He recorded his first complete recitation in Hafs from Asim as part of a Qatar Foundation project.",
    ar: "سجّل ختمته الأولى برواية حفص عن عاصم بدعم من مؤسسة قطر.",
    de: "Mit Unterstützung der Qatar Foundation nahm er erstmals den gesamten Koran nach Hafs von Asim auf.",
    uz: "Qatar Foundation ko‘magida ilk bor Qur’onni Osimdan Hafs rivoyatida to‘liq yozib olgan.",
    az: "Qətər Fondunun dəstəyi ilə Quranı ilk dəfə Asimdən Həfs rəvayəti ilə bütövlükdə lentə alıb.",
    kk: "Қатар қорының қолдауымен алғаш рет Құранды Асымнан жеткен Хафс риуаятымен толық оқып жаздырған.",
    tg: "Бо дастгирии Бунёди Қатар аввалин хатми худро бо ривояти Ҳафс аз Осим сабт кард."
  },
  abdelazizsheim: {
    ru: "Родился в 1996 году в алжирской провинции Мсила. Изучал шариат и право в Университете Мухаммада Будиафа.",
    en: "Born in M’Sila, Algeria, in 1996, he studied Sharia and law at Mohamed Boudiaf University.",
    ar: "ولد عام 1996 بولاية المسيلة في الجزائر ودرس الشريعة والقانون بجامعة محمد بوضياف.",
    de: "Er wurde 1996 in M’Sila in Algerien geboren und studierte Scharia und Recht an der Mohamed-Boudiaf-Universität.",
    uz: "1996-yilda Jazoirning Msila viloyatida tug‘ilgan. Muhammad Budiaf universitetida shariat va huquqni o‘rgangan.",
    az: "1996-cı ildə Əlcəzairin Msila vilayətində doğulub. Məhəmməd Budiaf Universitetində şəriət və hüquq oxuyub.",
    kk: "1996 жылы Алжирдің Мсила аймағында туған. Мұхаммад Будиаф университетінде шариғат пен құқықты оқыған.",
    tg: "Соли 1996 дар вилояти Мсилаи Алҷазоир таваллуд шуд. Дар Донишгоҳи Муҳаммад Будиаф шариат ва ҳуқуқ омӯхт."
  },
  ahmedkaseb: {
    ru: "Среди чтецов, повлиявших на его манеру чтения, он называет Махмуда аль-Хусари и Мухаммада аль-Миншави.",
    en: "He cites Mahmoud al-Husary and Muhammad al-Minshawi among the reciters who influenced him.",
    ar: "يذكر محمود الحصري ومحمد المنشاوي بين القراء الذين تأثر بهم.",
    de: "Zu seinen Vorbildern zählt er Mahmud al-Husari und Muhammad al-Minschawi.",
    uz: "Qiroatiga Mahmud al-Husariy va Muhammad al-Minshoviy ta’sir qilganini aytadi.",
    az: "Qiraətinə Mahmud əl-Hüsəri və Məhəmməd əl-Minşavinin təsir etdiyini deyir.",
    kk: "Қырағатына Махмұд әл-Хусари мен Мұхаммад әл-Миншауи әсер еткенін айтады.",
    tg: "Маҳмуд ал-Ҳусарӣ ва Муҳаммад ал-Миншовиро аз қориёни таъсиргузор ба қироати худ медонад."
  },
  obaidamuafaq: {
    ru: "Провёл первую пятничную молитву после открытия мечети «Курдистан» в городе Рания.",
    en: "He led the first Friday prayer after the opening of Kurdistan Mosque in Ranya.",
    ar: "أمّ أول صلاة جمعة بعد افتتاح مسجد كردستان بمدينة رانية.",
    de: "Er leitete das erste Freitagsgebet nach der Eröffnung der Kurdistan-Moschee in Ranya.",
    uz: "Raniya shahridagi Kurdiston masjidi ochilgach, ilk juma namoziga imomlik qilgan.",
    az: "Raniyədə Kürdüstan məscidi açıldıqdan sonra ilk cümə namazına imamlıq edib.",
    kk: "Раниядағы Күрдістан мешіті ашылғаннан кейінгі алғашқы жұма намазына имамдық еткен.",
    tg: "Пас аз ифтитоҳи масҷиди Курдистон дар Рония аввалин намози ҷумъаро имомат кард."
  },
  abdulrahmanmossad: {
    ru: "Начал учить Коран в раннем детстве и к двенадцати годам знал его наизусть.",
    en: "He began studying the Quran as a young child and memorized it by twelve.",
    ar: "بدأ حفظ القرآن صغيرًا وأتمه في الثانية عشرة.",
    de: "Er lernte den Koran von klein auf und konnte ihn mit zwölf auswendig.",
    uz: "Bolaligidan Qur’on o‘rganib, o‘n ikki yoshida to‘liq yod olgan.",
    az: "Erkən yaşlarından Quranı öyrənib, on iki yaşında tam əzbərləyib.",
    kk: "Бала кезінен Құран үйреніп, он екі жасында толық жаттап шыққан.",
    tg: "Аз кӯдакӣ Қуръон омӯхт ва дар дувоздаҳсолагӣ онро аз ёд кард."
  },
  siratulloraupov: {
    ru: "Хафиз из Таджикистана. Выступает с публичными чтениями Корана.",
    en: "A hafiz from Tajikistan who recites the Quran in public.",
    ar: "حافظ من طاجيكستان يتلو القرآن في المحافل العامة.",
    de: "Ein Hafiz aus Tadschikistan, der den Koran öffentlich rezitiert.",
    uz: "Tojikistonlik hofiz. Jamoat oldida Qur’on tilovat qiladi.",
    az: "Tacikistanlı hafizdir. İctimai tədbirlərdə Quran oxuyur.",
    kk: "Тәжікстандық хафиз. Көпшілік алдында Құран оқиды.",
    tg: "Ҳофиз аз Тоҷикистон. Дар маҳфилҳо Қуръон тиловат мекунад."
  },
  idrisabkar: {
    ru: "До назначения в Абу-Даби три года проводил в этой мечети ночные молитвы таравих и тахаджуд.",
    en: "Before his appointment in Abu Dhabi, he led Tarawih and Tahajjud at the mosque for three years.",
    ar: "قبل تعيينه في أبوظبي أمّ المصلين في التراويح والتهجد بهذا الجامع لثلاث سنوات.",
    de: "Vor seiner Ernennung in Abu Dhabi leitete er hier drei Jahre lang Tarawih- und Tahadschud-Gebete.",
    uz: "Abu-Dabida imom etib tayinlanishidan oldin shu masjidda uch yil taroveh va tahajjud namozlarini o‘qitgan.",
    az: "Əbu-Dabidə təyinatından əvvəl üç il bu məsciddə təravih və təhəccüd namazlarına imamlıq edib.",
    kk: "Әбу-Дабиде имам болып тағайындалғанға дейін осы мешітте үш жыл тарауық пен тәһәжжүд намаздарын өткізген.",
    tg: "Пеш аз таъйин шуданаш дар Абу Забӣ се сол дар ин масҷид намозҳои таровеҳ ва таҳаҷҷудро имомат кард."
  },
  mansouralsalimi: {
    ru: "Саудовский чтец и проповедник. Родился 7 июня 1983 года в Джидде.",
    en: "A Saudi reciter and preacher born in Jeddah on 7 June 1983.",
    ar: "قارئ وداعية سعودي ولد في جدة في 7 يونيو 1983.",
    de: "Der saudische Rezitator und Prediger wurde am 7. Juni 1983 in Dschidda geboren.",
    uz: "Saudiyalik qori va voiz. 1983-yil 7-iyunda Jiddada tug‘ilgan.",
    az: "Səudiyyəli qari və vaizdir. 1983-cü il iyunun 7-də Ciddədə doğulub.",
    kk: "Саудиялық қари әрі уағызшы. 1983 жылғы 7 маусымда Жиддада туған.",
    tg: "Қорӣ ва воизи саудӣ. 7 июни соли 1983 дар Ҷидда таваллуд шудааст."
  },
  islamsobhi: {
    ru: "Египетский чтец и исполнитель нашидов из деревни Милидж.",
    en: "An Egyptian Quran reciter and nasheed singer from Milij.",
    ar: "قارئ ومنشد مصري من قرية مليج.",
    de: "Koranrezitator und Naschid-Sänger aus dem ägyptischen Dorf Milidsch.",
    uz: "Misrning Milij qishlog‘idan chiqqan qori va nashida ijrochisi.",
    az: "Misirin Milic kəndindən olan qari və nəşid ifaçısıdır.",
    kk: "Мысырдың Милиж ауылынан шыққан қари әрі нәшид орындаушысы.",
    tg: "Қорӣ ва иҷрокунандаи нашид аз деҳаи Милиҷи Миср."
  },
  abdulrahmanalawsi: {
    ru: "Родился в 1980 году. Преподавал и вёл молитвы в одной из мечетей Эль-Хубара.",
    en: "Born in 1980, he taught and led prayers at a mosque in Al Khobar.",
    ar: "ولد عام 1980 ودرّس وأمّ المصلين في أحد مساجد الخبر.",
    de: "Er wurde 1980 geboren, unterrichtete und leitete Gebete in einer Moschee in Al-Chubar.",
    uz: "1980-yilda tug‘ilgan. Al-Xubardagi masjidlardan birida dars bergan va imomlik qilgan.",
    az: "1980-ci ildə doğulub. Əl-Xubarda məscidlərin birində dərs deyib və imamlıq edib.",
    kk: "1980 жылы туған. Әл-Хубардағы мешіттердің бірінде дәріс беріп, имамдық еткен.",
    tg: "Соли 1980 таваллуд шудааст. Дар яке аз масҷидҳои Ал-Хубар дарс дода, имомат кардааст."
  },
  ahmadalnufais: {
    ru: "Окончил Исламский университет Медины, где изучал сравнительное исламское право и его основы.",
    en: "He studied comparative Islamic jurisprudence and its principles at the Islamic University of Madinah.",
    ar: "تخرّج في الجامعة الإسلامية بالمدينة متخصصًا في الفقه المقارن وأصول الفقه.",
    de: "Er studierte vergleichendes islamisches Recht und dessen Grundlagen an der Islamischen Universität Medina.",
    uz: "Madina Islom universitetida qiyosiy fiqh va fiqh asoslari bo‘yicha tahsil olgan.",
    az: "Mədinə İslam Universitetində müqayisəli fiqh və fiqhin əsaslarını öyrənib.",
    kk: "Мәдина Ислам университетінде салыстырмалы фиқһ пен оның негіздерін оқыған.",
    tg: "Дар Донишгоҳи исломии Мадина фиқҳи муқоисавӣ ва усули фиқҳро омӯхтааст."
  },
  khalidaljalil: {
    ru: "До назначения в мечеть короля Халида служил в нескольких мечетях. Особенно известны записи его утренних молитв.",
    en: "He served at several mosques before King Khalid Mosque and is known for his recitation at dawn prayers.",
    ar: "أمّ المصلين في عدة مساجد قبل جامع الملك خالد واشتهرت تلاواته في صلاة الفجر.",
    de: "Vor seiner Berufung an die König-Khalid-Moschee war er an mehreren Moscheen tätig. Bekannt sind seine Rezitationen beim Morgengebet.",
    uz: "Podshoh Xolid masjididan oldin bir necha masjidda imomlik qilgan. Bomdoddagi qiroatlari bilan tanilgan.",
    az: "Kral Xalid məscidindən əvvəl bir neçə məsciddə imamlıq edib. Sübh namazındakı qiraətləri ilə tanınır.",
    kk: "Халид король мешітіне дейін бірнеше мешітте имамдық еткен. Таң намазындағы қырағатымен танымал.",
    tg: "Пеш аз масҷиди шоҳ Холид дар чанд масҷид имомат кард. Бо қироати намози бомдод маъруф аст."
  },
  wadeealyamani: {
    ru: "Йеменский чтец. Получил степень бакалавра исламских наук в Университете науки и технологий.",
    en: "A Yemeni reciter with a degree in Islamic studies from the University of Science and Technology.",
    ar: "قارئ يمني نال البكالوريوس في الدراسات الإسلامية من جامعة العلوم والتكنولوجيا.",
    de: "Der jemenitische Rezitator erwarb einen Bachelor in Islamwissenschaft an der Universität für Wissenschaft und Technologie.",
    uz: "Yamanlik qori. Fan va texnologiya universitetida islomshunoslik bo‘yicha bakalavr darajasini olgan.",
    az: "Yəmənli qaridir. Elm və Texnologiya Universitetində islamşünaslıq üzrə bakalavr dərəcəsi alıb.",
    kk: "Йемендік қари. Ғылым және технология университетінде исламтану бойынша бакалавр дәрежесін алған.",
    tg: "Қории яманӣ. Дар Донишгоҳи илм ва технология дараҷаи бакалаври исломшиносиро гирифтааст."
  },
  abdullahkamel: {
    ru: "Родился в 1985 году в египетской провинции Файюм. В детстве выучил Коран с помощью шрифта Брайля.",
    en: "Born in Faiyum, Egypt, in 1985, he learned the Quran as a child using Braille.",
    ar: "ولد في الفيوم بمصر عام 1985 وحفظ القرآن في طفولته بطريقة برايل.",
    de: "Er wurde 1985 in Faiyum in Ägypten geboren und lernte als Kind den Koran in Brailleschrift.",
    uz: "1985-yilda Misrning Fayyum viloyatida tug‘ilgan. Bolaligida Brayl yozuvi yordamida Qur’onni yod olgan.",
    az: "1985-ci ildə Misirin Fəyyum vilayətində doğulub. Uşaqlıqda Brayl əlifbası ilə Quranı əzbərləyib.",
    kk: "1985 жылы Мысырдың Файюм аймағында туған. Бала кезінде Брайль жазуы арқылы Құран жаттаған.",
    tg: "Соли 1985 дар Файюми Миср таваллуд шуд. Дар кӯдакӣ бо хатти Брайл Қуръонро аз ёд кард."
  },
  salahbukhatir: {
    ru: "Вырос в Шардже. Начал учить Коран наизусть во время учёбы в США и завершил после выпуска.",
    en: "He grew up in Sharjah and began memorizing the Quran while studying in the US, finishing after graduation.",
    ar: "نشأ في الشارقة وبدأ حفظ القرآن أثناء دراسته في أمريكا وأتمه بعد التخرّج.",
    de: "Er wuchs in Schardscha auf. Während des Studiums in den USA begann er den Koran auswendig zu lernen und vollendete dies nach dem Abschluss.",
    uz: "Sharjada ulg‘aygan. AQSHda o‘qiyotganda Qur’onni yodlay boshlagan va o‘qishni bitirgach, yodlab tugatgan.",
    az: "Şarcada böyüyüb. ABŞ-da oxuyarkən Quranı əzbərləməyə başlayıb və məzun olduqdan sonra tamamlayıb.",
    kk: "Шаржада өскен. АҚШ-та оқып жүргенде Құран жаттай бастап, оқу бітіргеннен кейін толық жаттап шыққан.",
    tg: "Дар Шарҷа ба воя расид. Ҳифзи Қуръонро ҳангоми таҳсил дар ИМА оғоз кард ва пас аз хатм ба анҷом расонд."
  },
  peshawaalkurdi: {
    ru: "Курдский чтец из Ирака. Записал полный Коран в передаче Хафса от Асыма.",
    en: "An Iraqi Kurdish reciter who recorded the entire Quran in Hafs from Asim.",
    ar: "قارئ كردي من العراق سجّل المصحف كاملًا برواية حفص عن عاصم.",
    de: "Der kurdische Rezitator aus dem Irak nahm den gesamten Koran nach Hafs von Asim auf.",
    uz: "Iroqlik kurd qori. Qur’onni Osimdan Hafs rivoyatida to‘liq yozib olgan.",
    az: "İraqdan olan kürd qaridir. Quranı Asimdən Həfs rəvayəti ilə tam lentə alıb.",
    kk: "Ирактан шыққан күрд қари. Құранды Асымнан жеткен Хафс риуаятымен толық оқып жаздырған.",
    tg: "Қории курд аз Ироқ. Қуръонро бо ривояти Ҳафс аз Осим пурра сабт кардааст."
  },
  muhammadalfaqih: {
    ru: "Йеменский чтец, известный сананской манерой чтения. Получил иджазу по десяти чтениям Корана.",
    en: "A Yemeni reciter known for the Sana’a style, he holds an ijazah in the ten readings.",
    ar: "قارئ يمني اشتهر بالمقام الصنعاني وأُجيز بالقراءات العشر.",
    de: "Der jemenitische Rezitator ist für den Stil von Sanaa bekannt und hat die Idschāza für die zehn Lesarten.",
    uz: "San’o uslubida tilovat qilishi bilan tanilgan yamanlik qori. O‘n qiroat bo‘yicha ijoza olgan.",
    az: "Səna üslubu ilə tanınan yəmənli qaridir. On qiraət üzrə icazə alıb.",
    kk: "Сана мәнерімен танымал йемендік қари. Он қырағат бойынша ижаза алған.",
    tg: "Қории яманӣ бо шеваи санъонӣ маъруф аст. Аз рӯйи даҳ қироат иҷоза гирифтааст."
  },
  fahadalkandari: {
    ru: "Ведущий программы «Путешествие с Кораном». В ней он знакомит зрителей с хафизами из разных стран.",
    en: "He hosts Traveling with the Quran, a series about people around the world who have memorized the Quran.",
    ar: "يقدّم برنامج «مسافر مع القرآن» ويعرّف المشاهدين بحفّاظ من مختلف البلدان.",
    de: "In seiner Sendung „Reisen mit dem Koran“ stellt er Menschen aus aller Welt vor, die den Koran auswendig kennen.",
    uz: "«Qur’on bilan sayohat» dasturida turli mamlakatlardan kelgan hofizlarni tanishtiradi.",
    az: "«Quranla səyahət» verilişində müxtəlif ölkələrdən olan hafizləri tanıdır.",
    kk: "«Құранмен саяхат» бағдарламасында көрерменді түрлі елдердің хафиздерімен таныстырады.",
    tg: "Дар барномаи «Сафар бо Қуръон» тамошобинонро бо ҳофизони кишварҳои гуногун ошно мекунад."
  },
  noreensiddiq: {
    ru: "Суданский чтец и проповедник. Окончил Университет Священного Корана и исламских наук.",
    en: "A Sudanese reciter and preacher who graduated from the University of the Holy Quran and Islamic Sciences.",
    ar: "قارئ وداعية سوداني تخرّج في جامعة القرآن الكريم والعلوم الإسلامية.",
    de: "Der sudanesische Rezitator und Prediger absolvierte die Universität für den Heiligen Koran und Islamwissenschaften.",
    uz: "Sudanlik qori va voiz. Qur’oni Karim va islom ilmlari universitetini tamomlagan.",
    az: "Sudanlı qari və vaizdir. Qurani-Kərim və İslam Elmləri Universitetini bitirib.",
    kk: "Судандық қари әрі уағызшы. Қасиетті Құран және ислам ғылымдары университетін бітірген.",
    tg: "Қорӣ ва воизи судонӣ. Донишгоҳи Қуръони Карим ва улуми исломиро хатм кардааст."
  },
  muhammaddibirov: {
    ru: "Публикует записи на своём канале под именем Muhammad Dibirov. Среди них — полные чтения сур «Юсуф» и «Ясин».",
    en: "He publishes Quran recitations on his own channel, including Surah Yusuf and Surah Ya-Sin.",
    ar: "ينشر تلاواته على قناة Muhammad Dibirov ومنها سورتا يوسف ويس كاملتين.",
    de: "Auf seinem Kanal Muhammad Dibirov veröffentlicht er unter anderem die vollständigen Suren Yusuf und Ya-Sin.",
    uz: "Muhammad Dibirov kanalida «Yusuf» va «Yosin» suralarining to‘liq qiroatlarini e’lon qilgan.",
    az: "Muhammad Dibirov kanalında «Yusuf» və «Yasin» surələrinin tam qiraətini yayımlayıb.",
    kk: "Muhammad Dibirov арнасында «Юсуф» пен «Ясин» сүрелерінің толық қырағатын жариялаған.",
    tg: "Дар канали Muhammad Dibirov қироати пурраи сураҳои «Юсуф» ва «Ёсин»-ро нашр кардааст."
  },
  alijonqori: {
    ru: "Алижон кори Хамдан — чтец из Узбекистана. Читает в передаче Хафса от Асыма.",
    en: "Alijon Qori Hamdan is an Uzbek reciter who reads in Hafs from Asim.",
    ar: "عليجان قوري حمدان قارئ أوزبكي يتلو برواية حفص عن عاصم.",
    de: "Alijon Qori Hamdan aus Usbekistan rezitiert nach Hafs von Asim.",
    uz: "O‘zbekistonlik Alijon qori Hamdon Osimdan Hafs rivoyatida tilovat qiladi.",
    az: "Özbəkistanlı Əlican qari Həmdan Asimdən Həfs rəvayəti ilə oxuyur.",
    kk: "Өзбекстандық Әліжон қари Хамдан Асымнан жеткен Хафс риуаятымен оқиды.",
    tg: "Алиҷон қорӣ Ҳамдон аз Ӯзбекистон аст. Бо ривояти Ҳафс аз Осим қироат мекунад."
  },
  jahongirnematov: {
    ru: "Преподаёт таджвид — правила произношения и чтения Корана.",
    en: "He teaches tajwid, the rules of pronunciation in Quran recitation.",
    ar: "يدرّس التجويد وأحكام النطق في تلاوة القرآن.",
    de: "Er unterrichtet Tadschwid, die Regeln der Aussprache bei der Koranrezitation.",
    uz: "Tajviddan, ya’ni Qur’onni to‘g‘ri talaffuz qilish va o‘qish qoidalaridan dars beradi.",
    az: "Təcvidi, yəni Quran oxuyarkən düzgün tələffüz qaydalarını öyrədir.",
    kk: "Тәжуидтен, яғни Құранды дұрыс оқу ережелерінен сабақ береді.",
    tg: "Таҷвид, яъне қоидаҳои талаффуз ва қироати Қуръонро меомӯзонад."
  },
  khalifaaltunaiji: {
    ru: "По образованию инженер-строитель. Входит в жюри международных конкурсов чтецов Корана.",
    en: "Trained as a civil engineer, he has judged international Quran recitation competitions.",
    ar: "مهندس مدني ومحكّم في مسابقات القرآن الدولية.",
    de: "Er ist Bauingenieur und Juror bei internationalen Wettbewerben für Koranrezitation.",
    uz: "Qurilish muhandisi. Xalqaro Qur’on musobaqalarida hakamlik qiladi.",
    az: "İnşaat mühəndisidir. Beynəlxalq Quran müsabiqələrində münsif kimi iştirak edir.",
    kk: "Мамандығы — құрылыс инженері. Халықаралық Құран жарыстарында қазылық етеді.",
    tg: "Муҳандиси сохтмон аст. Дар озмунҳои байналмилалии қироати Қуръон доварӣ мекунад."
  },
  abdulhadikanakeri: {
    ru: "Родился в Дамаске в 1956 году. Первым учителем Корана был его отец Ахмад Канакири.",
    en: "Born in Damascus in 1956, he first studied the Quran with his father, Ahmad Kanakeri.",
    ar: "ولد في دمشق عام 1956 وتلقى القرآن أولًا عن والده أحمد كناكري.",
    de: "Er wurde 1956 in Damaskus geboren. Sein erster Koranlehrer war sein Vater Ahmad Kanakeri.",
    uz: "1956-yilda Damashqda tug‘ilgan. Qur’ondan ilk ustozi otasi Ahmad Kanakariy bo‘lgan.",
    az: "1956-cı ildə Dəməşqdə doğulub. İlk Quran müəllimi atası Əhməd Kənakəri olub.",
    kk: "1956 жылы Дамаскіде туған. Құранды алғаш әкесі Ахмад Канакериден үйренген.",
    tg: "Соли 1956 дар Димишқ таваллуд шуд. Нахустин устоди Қуръонаш падараш Аҳмад Канакарӣ буд."
  },
  abdullahalmatroud: {
    ru: "Преподавал в школе заучивания Корана в Эр-Рияде и вёл пятничные проповеди.",
    en: "He taught at a Quran memorization school in Riyadh and delivered Friday sermons.",
    ar: "درّس في مدرسة لتحفيظ القرآن بالرياض وألقى خطب الجمعة.",
    de: "Er unterrichtete an einer Koranschule in Riad und hielt Freitagspredigten.",
    uz: "Ar-Riyoddagi Qur’on yodlash maktabida dars bergan va juma xutbalarini o‘qigan.",
    az: "Ər-Riyadda Quranı əzbərləmə məktəbində dərs deyib və cümə xütbələri oxuyub.",
    kk: "Эр-Риядтағы Құран жаттау мектебінде сабақ беріп, жұма уағыздарын айтқан.",
    tg: "Дар мактаби ҳифзи Қуръони Риёз дарс медод ва хутбаи ҷумъа мехонд."
  },
  zainmuhammadahmad: {
    ru: "Родился в 1982 году на севере Судана. Выучил Коран наизусть в детстве.",
    en: "Born in northern Sudan in 1982, he memorized the Quran as a child.",
    ar: "ولد شمال السودان عام 1982 وحفظ القرآن في طفولته.",
    de: "Er wurde 1982 im Nordsudan geboren und lernte als Kind den Koran auswendig.",
    uz: "1982-yilda Sudan shimolida tug‘ilgan. Bolaligida Qur’onni yod olgan.",
    az: "1982-ci ildə Sudanın şimalında doğulub. Uşaqlıqda Quranı əzbərləyib.",
    kk: "1982 жылы Суданның солтүстігінде туған. Құранды бала кезінде жаттаған.",
    tg: "Соли 1982 дар шимоли Судон таваллуд шуд. Дар кӯдакӣ Қуръонро аз ёд кард."
  },
  muhammadrashidalsharif: {
    ru: "Палестинский чтец. Родился в 1925 году и вырос в городе Хевроне.",
    en: "A Palestinian reciter born in Hebron in 1925, he grew up in his hometown.",
    ar: "قارئ فلسطيني ولد عام 1925 في مدينة الخليل ونشأ فيها.",
    de: "Der palästinensische Rezitator wurde 1925 in Hebron geboren und wuchs dort auf.",
    uz: "Falastinlik qori. 1925-yilda Al-Xalil shahrida tug‘ilgan va shu yerda ulg‘aygan.",
    az: "Fələstinli qaridir. 1925-ci ildə Əl-Xəlildə doğulub və orada böyüyüb.",
    kk: "Палестиналық қари. 1925 жылы әл-Халил қаласында туып, сол жерде өскен.",
    tg: "Қории фаластинӣ. Соли 1925 дар шаҳри Ал-Халил таваллуд шуд ва дар он ҷо ба воя расид."
  },
  abdullahalkhalaf: {
    ru: "Вёл молитвы в мечетях Аз-Зайд и Абдуль-Карима аш-Шайи в саудовском городе Хаиль.",
    en: "He led prayers at Al-Zaid and Abdul Karim al-Shaya mosques in Hail, Saudi Arabia.",
    ar: "أمّ المصلين بجامع الزيد وجامع عبد الكريم الشايع في حائل بالسعودية.",
    de: "Er leitete Gebete in der Az-Zaid-Moschee und der Abdul-Karim-asch-Schaya-Moschee in Ha’il in Saudi-Arabien.",
    uz: "Saudiya Arabistonining Hoil shahridagi Az-Zayd va Abdulkarim ash-Shoyi’ masjidlarida imomlik qilgan.",
    az: "Səudiyyə Ərəbistanının Hail şəhərində Əz-Zeyd və Əbdülkərim əş-Şayi məscidlərində imamlıq edib.",
    kk: "Сауд Арабиясының Хаиль қаласындағы әз-Зәйд және Абдулкәрім әш-Шайи мешіттерінде имамдық еткен.",
    tg: "Дар масҷидҳои Аз-Зайд ва Абдулкарим аш-Шойи шаҳри Ҳоили Арабистони Саудӣ имомат кардааст."
  },
  hasansaleh: {
    ru: "Уроженец египетской провинции Бухейра. В Институте чтений изучил десять способов чтения Корана.",
    en: "Born in Beheira, Egypt, he studied the ten Quranic readings at the Institute of Readings.",
    ar: "ولد بمحافظة البحيرة في مصر ودرس القراءات العشر بمعهد القراءات.",
    de: "Er stammt aus Beheira in Ägypten und studierte am Institut für Koranlesarten die zehn Lesarten.",
    uz: "Misrning Buhayra viloyatida tug‘ilgan. Qiroatlar institutida o‘n qiroatni o‘rgangan.",
    az: "Misirin Büheyrə vilayətində doğulub. Qiraətlər İnstitutunda on qiraət üsulunu öyrənib.",
    kk: "Мысырдың Бухейра аймағында туған. Қырағат институтында он қырағатты меңгерген.",
    tg: "Дар вилояти Буҳайраи Миср таваллуд шуд. Дар Донишкадаи қироатҳо даҳ қироатро омӯхт."
  },
  abdurrahmanalshahhat: {
    ru: "Египетский чтец, известный спокойной манерой чтения в передаче Хафса от Асыма.",
    en: "An Egyptian reciter known for his calm recitation in Hafs from Asim.",
    ar: "قارئ مصري عُرف بتلاوته الهادئة برواية حفص عن عاصم.",
    de: "Der ägyptische Rezitator ist für seinen ruhigen Vortrag nach Hafs von Asim bekannt.",
    uz: "Osimdan Hafs rivoyatidagi sokin qiroati bilan tanilgan misrlik qori.",
    az: "Misirli qaridir. Asimdən Həfs rəvayətində sakit qiraəti ilə tanınır.",
    kk: "Мысырлық қари. Асымнан жеткен Хафс риуаятымен байыпты оқуымен танымал.",
    tg: "Қории мисрӣ бо қироати оромаш бо ривояти Ҳафс аз Осим маъруф аст."
  },
  omaribndiyaaldin: {
    ru: "Среди его опубликованных записей — чтение аятов из суры «Аль Имран».",
    en: "His published recordings include a recitation of verses from Surah Al Imran.",
    ar: "من تسجيلاته المنشورة تلاوة آيات من سورة آل عمران.",
    de: "Zu seinen veröffentlichten Aufnahmen gehören Verse aus der Sure Al Imran.",
    uz: "E’lon qilgan yozuvlari orasida «Oli Imron» surasidan oyatlar ham bor.",
    az: "Yayımladığı qiraətlər arasında «Ali-İmran» surəsindən ayələr də var.",
    kk: "Жарияланған жазбаларының арасында «Әли Имран» сүресінің аяттары бар.",
    tg: "Дар миёни сабтҳои нашркардааш қироати оятҳои сураи «Оли Имрон» низ ҳаст."
  },
  abdullahalmousa: {
    ru: "Саудовский чтец. Записал полный Коран в передаче Хафса от Асыма.",
    en: "A Saudi reciter who recorded the entire Quran in Hafs from Asim.",
    ar: "قارئ سعودي سجّل المصحف كاملًا برواية حفص عن عاصم.",
    de: "Der saudische Rezitator nahm den gesamten Koran nach Hafs von Asim auf.",
    uz: "Saudiyalik qori. Qur’onni Osimdan Hafs rivoyatida to‘liq yozib olgan.",
    az: "Səudiyyəli qaridir. Quranı Asimdən Həfs rəvayəti ilə tam lentə alıb.",
    kk: "Саудиялық қари. Құранды Асымнан жеткен Хафс риуаятымен толық оқып жаздырған.",
    tg: "Қории саудӣ. Қуръонро бо ривояти Ҳафс аз Осим пурра сабт кардааст."
  },
  abdulwalialarkani: {
    ru: "Начал вести молитвы в тринадцать лет в мечети шейха Мухаммада Салиха Джамаля.",
    en: "At thirteen he began leading prayers at Sheikh Muhammad Salih Jamal Mosque.",
    ar: "بدأ الإمامة في الثالثة عشرة بمسجد الشيخ محمد صالح جمال.",
    de: "Mit dreizehn begann er, in der Moschee von Scheich Muhammad Salih Dschamal die Gebete zu leiten.",
    uz: "O‘n uch yoshida shayx Muhammad Solih Jamol masjidida imomlik qila boshlagan.",
    az: "On üç yaşında şeyx Məhəmməd Saleh Camal məscidində imamlığa başlayıb.",
    kk: "Он үш жасында шейх Мұхаммад Салих Жамал мешітінде имамдық ете бастаған.",
    tg: "Дар сездаҳсолагӣ дар масҷиди шайх Муҳаммад Солеҳ Ҷамол ба имомат оғоз кард."
  },
  fatihseferagic: {
    ru: "Переехал в США в четыре года. Значительная часть его детства прошла в Балтиморе.",
    en: "He moved to the US at the age of four and spent much of his childhood in Baltimore.",
    ar: "انتقل إلى الولايات المتحدة في الرابعة وقضى معظم طفولته في بالتيمور.",
    de: "Mit vier zog er in die USA. Einen großen Teil seiner Kindheit verbrachte er in Baltimore.",
    uz: "To‘rt yoshida AQSHga ko‘chgan. Bolaligining katta qismi Baltimorda o‘tgan.",
    az: "Dörd yaşında ABŞ-a köçüb. Uşaqlığının çox hissəsi Baltimorda keçib.",
    kk: "Төрт жасында АҚШ-қа көшкен. Балалық шағының көбі Балтиморда өтті.",
    tg: "Дар чорсолагӣ ба ИМА кӯчид. Бештари кӯдакиаш дар Балтимор гузашт."
  },
  muhammadtahaaljunaid: {
    ru: "Родился в Бахрейне. Любовь к чтению Корана ему с детства прививал отец.",
    en: "Born in Bahrain, he was encouraged by his father to recite the Quran from childhood.",
    ar: "ولد في البحرين وشجّعه والده على تلاوة القرآن منذ طفولته.",
    de: "Er stammt aus Bahrain. Sein Vater ermutigte ihn schon als Kind, den Koran zu rezitieren.",
    uz: "Bahraynda tug‘ilgan. Otasi uni bolaligidan Qur’on tilovatiga undagan.",
    az: "Bəhreyndə doğulub. Atası onu uşaqlıqdan Quran oxumağa həvəsləndirib.",
    kk: "Бахрейнде туған. Әкесі оны бала кезінен Құран оқуға баулыған.",
    tg: "Дар Баҳрайн таваллуд шудааст. Падараш ӯро аз кӯдакӣ ба тиловати Қуръон ташвиқ мекард."
  },
  omarhisham: {
    ru: "Автор серии записей Be Heaven, в которую входит чтение суры «Марьям».",
    en: "His Be Heaven series of recordings includes Surah Maryam.",
    ar: "من أعماله سلسلة Be Heaven التي تضم تلاوة سورة مريم.",
    de: "Zu seiner Aufnahmereihe Be Heaven gehört die Sure Maryam.",
    uz: "Uning Be Heaven turkumiga «Maryam» surasi qiroati ham kiradi.",
    az: "Onun Be Heaven silsiləsinə «Məryəm» surəsinin qiraəti də daxildir.",
    kk: "Оның Be Heaven топтамасына «Мәриям» сүресінің қырағаты да кіреді.",
    tg: "Ба силсилаи сабтҳои Be Heaven-и ӯ қироати сураи «Марям» низ дохил аст."
  },
  sherifmostafa: {
    ru: "Египетский чтец Корана и исполнитель религиозных песнопений.",
    en: "An Egyptian Quran reciter and singer of religious chants.",
    ar: "قارئ قرآن ومنشد ديني مصري.",
    de: "Ägyptischer Koranrezitator und Sänger religiöser Lieder.",
    uz: "Misrlik qori va diniy qo‘shiqlar ijrochisi.",
    az: "Misirli qari və dini nəğmələr ifaçısıdır.",
    kk: "Мысырлық қари әрі діни әндер орындаушысы.",
    tg: "Қории мисрӣ ва иҷрокунандаи сурудҳои динӣ."
  },
  abdulazizalzahrani: {
    ru: "Учился чтению Корана у своего отца и шейха Абду Джауды. Вёл молитвы в Джидде.",
    en: "He studied recitation with his father and Sheikh Abdu Jawda and led prayers in Jeddah.",
    ar: "تعلّم القرآن على يد والده والشيخ عبده جودة وأمّ المصلين في جدة.",
    de: "Er lernte bei seinem Vater und Scheich Abdu Dschauda und leitete Gebete in Dschidda.",
    uz: "Otasi va shayx Abdu Javdadan Qur’on o‘rgangan. Jiddada imomlik qilgan.",
    az: "Quranı atasından və şeyx Əbdu Cövdədən öyrənib. Ciddədə imamlıq edib.",
    kk: "Құранды әкесінен және шейх Абду Жаудадан үйренген. Жиддада имамдық еткен.",
    tg: "Аз падар ва шайх Абду Ҷавда Қуръон омӯхт. Дар Ҷидда имомат кард."
  },
  mustafaraadalazzawi: {
    ru: "Иракский чтец и муэдзин. Изучал и практиковал искусство таджвида.",
    en: "An Iraqi Quran reciter and muezzin trained in tajwid.",
    ar: "قارئ ومؤذن عراقي عُرف بتجويد القرآن.",
    de: "Irakischer Koranrezitator und Muezzin mit Ausbildung in Tadschwid.",
    uz: "Tajvidni o‘rgangan iroqlik qori va muazzin.",
    az: "Təcvid üzrə təhsil almış iraqlı qari və müəzzindir.",
    kk: "Тәжуидті меңгерген ирактық қари әрі азаншы.",
    tg: "Қорӣ ва муаззини ироқӣ. Илми таҷвидро омӯхтааст."
  },
  aymanrushdisuwaid: {
    ru: "Изучал классические труды по таджвиду и десяти чтениям Корана, в том числе поэмы Ибн аль-Джазари.",
    en: "He studied classical works on tajwid and the ten readings, including poems by Ibn al-Jazari.",
    ar: "درس متون التجويد والقراءات العشر ومنها منظومات ابن الجزري.",
    de: "Er studierte klassische Werke zu Tadschwid und den zehn Lesarten, darunter Lehrgedichte von Ibn al-Dschazari.",
    uz: "Tajvid va o‘n qiroatga oid mumtoz asarlarni, jumladan Ibn al-Jazariy nazmlarini o‘rgangan.",
    az: "Təcvid və on qiraətə dair klassik əsərləri, o cümlədən İbn əl-Cəzərinin mənzumələrini öyrənib.",
    kk: "Тәжуид пен он қырағат туралы классикалық еңбектерді, соның ішінде Ибн әл-Жазаридің дастандарын зерттеген.",
    tg: "Осори классикии таҷвид ва даҳ қироат, аз ҷумла манзумаҳои Ибни Ҷазариро омӯхтааст."
  },
  omaralqazabri: {
    ru: "До возвращения в Марокко изучал Коран у нескольких учёных, в том числе у Махмуда Исмаила из Аль-Азхара.",
    en: "Before returning to Morocco he studied with several scholars, including Mahmoud Ismail of Al-Azhar.",
    ar: "قبل عودته إلى المغرب تلقّى القرآن عن عدد من العلماء منهم محمود إسماعيل من الأزهر.",
    de: "Vor seiner Rückkehr nach Marokko studierte er bei mehreren Gelehrten, darunter Mahmud Ismail von der Al-Azhar.",
    uz: "Marokashga qaytishidan oldin bir necha olimdan, jumladan Al-Azhar olimi Mahmud Ismoildan Qur’on o‘rgangan.",
    az: "Mərakeşə qayıtmazdan əvvəl bir neçə alimdən, o cümlədən Əl-Əzhər alimi Mahmud İsmayıldan Quran öyrənib.",
    kk: "Мароккоға оралмас бұрын бірнеше ғалымнан, соның ішінде әл-Азһардың ғалымы Махмұд Исмаилдан Құран үйренген.",
    tg: "Пеш аз бозгашт ба Марокаш аз чанд олим, аз ҷумла аз Маҳмуд Исмоили Ал-Азҳар, Қуръон омӯхт."
  },
  salmanalmutairi: {
    ru: "Записал полный Коран в передаче Хафса от Асыма.",
    en: "He recorded the full Quran in the Hafs narration from Asim.",
    ar: "سجّل المصحف كاملًا برواية حفص عن عاصم.",
    de: "Er nahm den gesamten Koran nach Hafs von Asim auf.",
    uz: "Qur’onni Osimdan Hafs rivoyatida to‘liq yozib olgan.",
    az: "Quranı Asimdən Həfs rəvayəti ilə tam lentə alıb.",
    kk: "Құранды Асымнан жеткен Хафс риуаятымен толық оқып жаздырған.",
    tg: "Қуръонро бо ривояти Ҳафс аз Осим пурра сабт кардааст."
  },
  khalilalsaghir: {
    ru: "Родился в 1984 году. Получил иджазу по десяти чтениям Корана и преподаёт их.",
    en: "Born in 1984, he is authorized to teach the ten Quranic readings and trains students in them.",
    ar: "ولد عام 1984 وأُجيز بالقراءات العشر ويدرّسها.",
    de: "Er wurde 1984 geboren und unterrichtet die zehn Lesarten, für die er die Idschāza erhielt.",
    uz: "1984-yilda tug‘ilgan. O‘n qiroat bo‘yicha ijoza olgan va ulardan dars beradi.",
    az: "1984-cü ildə doğulub. On qiraət üzrə icazə alıb və onları tədris edir.",
    kk: "1984 жылы туған. Он қырағаттан ижаза алған және оларды үйретеді.",
    tg: "Соли 1984 таваллуд шудааст. Аз рӯйи даҳ қироат иҷоза гирифтааст ва онҳоро дарс медиҳад."
  },
  abdulrahmanalsuwayid: {
    ru: "В Рамадан вёл молитвы в мечети Аль-Музайиль в районе Аль-Малька в Эр-Рияде.",
    en: "He led Ramadan prayers at Al-Muzayil Mosque in Riyadh’s Al-Malqa district.",
    ar: "أمّ المصلين في رمضان بمسجد المزيل بحي الملقا في الرياض.",
    de: "Im Ramadan leitete er Gebete in der Al-Muzayil-Moschee im Viertel Al-Malqa in Riad.",
    uz: "Ramazonda Ar-Riyodning Al-Malqo mahallasidagi Al-Muzayil masjidida imomlik qilgan.",
    az: "Ramazanda Ər-Riyadın Əl-Məlqa məhəlləsində Əl-Müzəyil məscidində imamlıq edib.",
    kk: "Рамазанда Эр-Риядтың әл-Малқа ауданындағы әл-Музайил мешітінде имамдық еткен.",
    tg: "Дар моҳи Рамазон дар масҷиди Ал-Музайили маҳаллаи Ал-Малқои Риёз имомат кард."
  },
  jaberalqaytan: {
    ru: "Кувейтский чтец. Записал Коран в передаче Хафса от Асыма.",
    en: "A Kuwaiti reciter who recorded the Quran in Hafs from Asim.",
    ar: "قارئ كويتي سجّل القرآن برواية حفص عن عاصم.",
    de: "Der kuwaitische Rezitator nahm den Koran nach Hafs von Asim auf.",
    uz: "Kuvaytlik qori. Qur’onni Osimdan Hafs rivoyatida yozib olgan.",
    az: "Küveytli qaridir. Quranı Asimdən Həfs rəvayəti ilə lentə alıb.",
    kk: "Кувейттік қари. Құранды Асымнан жеткен Хафс риуаятымен оқып жаздырған.",
    tg: "Қории кувайтӣ. Қуръонро бо ривояти Ҳафс аз Осим сабт кардааст."
  }
};

const posts = {
  makkah: {
    ru: ["Мечеть аль-Харам","Мекка, Саудовская Аравия"],
    en: ["Grand Mosque","Makkah, Saudi Arabia"],
    ar: ["المسجد الحرام","مكة المكرمة، السعودية"],
    de: ["Große Moschee","Mekka, Saudi-Arabien"],
    uz: ["Masjidul Harom","Makka, Saudiya Arabistoni"],
    az: ["Məscidül-Həram","Məkkə, Səudiyyə Ərəbistanı"],
    kk: ["Харам мешіті","Мекке, Сауд Арабиясы"],
    tg: ["Масҷидулҳаром","Макка, Арабистони Саудӣ"]
  },
  madinah: {
    ru: ["Мечеть Пророка","Медина, Саудовская Аравия"],
    en: ["Prophet’s Mosque","Madinah, Saudi Arabia"],
    ar: ["المسجد النبوي","المدينة المنورة، السعودية"],
    de: ["Prophetenmoschee","Medina, Saudi-Arabien"],
    uz: ["Masjidun Nabaviy","Madina, Saudiya Arabistoni"],
    az: ["Peyğəmbər məscidi","Mədinə, Səudiyyə Ərəbistanı"],
    kk: ["Пайғамбар мешіті","Мәдина, Сауд Арабиясы"],
    tg: ["Масҷиди Набавӣ","Мадина, Арабистони Саудӣ"]
  },
  jeddah: {
    ru: ["Мечеть Аль-Фарид","Джидда, Саудовская Аравия"],
    en: ["Al-Farid Mosque","Jeddah, Saudi Arabia"],
    ar: ["الجامع الفريد","جدة، السعودية"],
    de: ["Al-Farid-Moschee","Dschidda, Saudi-Arabien"],
    uz: ["Al-Farid masjidi","Jidda, Saudiya Arabistoni"],
    az: ["Əl-Fərid məscidi","Ciddə, Səudiyyə Ərəbistanı"],
    kk: ["Әл-Фарид мешіті","Жидда, Сауд Арабиясы"],
    tg: ["Масҷиди Ал-Фарид","Ҷидда, Арабистони Саудӣ"]
  },
  riyadh: {
    ru: ["Мечеть короля Халида","Эр-Рияд, Саудовская Аравия"],
    en: ["King Khalid Mosque","Riyadh, Saudi Arabia"],
    ar: ["جامع الملك خالد","الرياض، السعودية"],
    de: ["König-Khalid-Moschee","Riad, Saudi-Arabien"],
    uz: ["Podshoh Xolid masjidi","Ar-Riyod, Saudiya Arabistoni"],
    az: ["Kral Xalid məscidi","Ər-Riyad, Səudiyyə Ərəbistanı"],
    kk: ["Халид король мешіті","Эр-Рияд, Сауд Арабиясы"],
    tg: ["Масҷиди шоҳ Холид","Риёз, Арабистони Саудӣ"]
  },
  abudhabi: {
    ru: ["Мечеть шейха Зайда","Абу-Даби, ОАЭ"],
    en: ["Sheikh Zayed Grand Mosque","Abu Dhabi, UAE"],
    ar: ["جامع الشيخ زايد الكبير","أبوظبي، الإمارات"],
    de: ["Scheich-Zayid-Moschee","Abu Dhabi, VAE"],
    uz: ["Shayx Zayd masjidi","Abu-Dabi, BAA"],
    az: ["Şeyx Zayed məscidi","Əbu-Dabi, BƏƏ"],
    kk: ["Шейх Зайд мешіті","Әбу-Даби, БАӘ"],
    tg: ["Масҷиди шайх Зоид","Абу Забӣ, Амороти Муттаҳидаи Араб"]
  },
  casablanca: {
    ru: ["Мечеть Хасана II","Касабланка, Марокко"],
    en: ["Hassan II Mosque","Casablanca, Morocco"],
    ar: ["مسجد الحسن الثاني","الدار البيضاء، المغرب"],
    de: ["Hassan-II.-Moschee","Casablanca, Marokko"],
    uz: ["Hasan II masjidi","Kasablanka, Marokash"],
    az: ["II Həsən məscidi","Kasablanka, Mərakeş"],
    kk: ["II Хасан мешіті","Касабланка, Марокко"],
    tg: ["Масҷиди Ҳасани II","Касабланка, Марокаш"]
  },
  kirkuk: {
    ru: ["Мечеть имама аш-Шафии","Киркук, Ирак"],
    en: ["Imam al-Shafi’i Mosque","Kirkuk, Iraq"],
    ar: ["جامع الإمام الشافعي","كركوك، العراق"],
    de: ["Imam-asch-Schafii-Moschee","Kirkuk, Irak"],
    uz: ["Imom Shofi’iy masjidi","Kirkuk, Iroq"],
    az: ["İmam Şafii məscidi","Kərkük, İraq"],
    kk: ["Имам әш-Шафиғи мешіті","Киркук, Ирак"],
    tg: ["Масҷиди имом Шофеӣ","Киркук, Ироқ"]
  },
  khartoum: {
    ru: ["Мечеть Сайиды Санхури","Хартум, Судан"],
    en: ["Sayyida Sanhouri Mosque","Khartoum, Sudan"],
    ar: ["مسجد السيدة سنهوري","الخرطوم، السودان"],
    de: ["Sayyida-Sanhuri-Moschee","Khartum, Sudan"],
    uz: ["Sayyida Sanhuriy masjidi","Xartum, Sudan"],
    az: ["Seyyidə Sənhuri məscidi","Xartum, Sudan"],
    kk: ["Сәйида Санхури мешіті","Хартум, Судан"],
    tg: ["Масҷиди Сайида Санҳурӣ","Хартум, Судон"]
  }
};
const appointments = new Map();
function assign(place,ids){
  for(const id of ids.split(' '))appointments.set(id,posts[place]);
}
assign('makkah','abdurrahmanalsudais mahermuaiqly abdullahaljuhany bandarbalilah yasseraldossaricontinuous badralturki alwaleedalshamsan');
assign('madinah','abdullahalbuayjan salahalbudair alialhuthaifi abdulbarialthubaity abdulmuhsinalqasim khalidalmuhanna ahmadalhuthaifi abdullahalqarafi');
assign('jeddah','nabilalrifai');
assign('riyadh','khalidaljalil');
assign('abudhabi','idrisabkar');
assign('casablanca','omaralqazabri');
assign('kirkuk','raadalkurdi');
assign('khartoum','zainmuhammadahmad');

const titles={ru:'Имам',en:'Imam',ar:'إمام',az:'İmam',de:'Imam',kk:'Имам',tg:'Имом',uz:'Imom'};
export function reciterProfile(reciter,locale='ru'){
  const key=reciter?.variantOf||reciter?.id;
  if(!key?.startsWith('ar.'))return null;
  const id=key.slice(3);
  if(!Object.hasOwn(biographies,id))return null;
  const code=locale.split('-')[0];
  const lang=Object.hasOwn(titles,code)?code:'en';
  const post=appointments.get(id)?.[lang];
  const imam=post?{title:titles[lang],mosque:post[0],location:post[1]}:null;
  return {imam,bio:biographies[id][lang],bioLang:lang};
}
