import type { Language } from '@/types';

// English display names are stable storage keys. Keep renames as aliases.
// Coverage reference: https://egov.kz/cms/ru/articles/university_degree/2Fvusi_rk
// Format: canonical English | Russian | Kazakh | optional comma-separated aliases.
export interface EducationOption {
  en: string;
  ru: string;
  kk: string;
  aliases: string[];
}

function catalog(rows: string): EducationOption[] {
  return rows.trim().split('\n').map(row => {
    const [en, ru, kk, aliases] = row.split('|');
    return { en, ru, kk, aliases: aliases?.split(',') ?? [] };
  });
}

export const universities = catalog(`
Kazakh-British Technical University|Казахстанско-Британский технический университет|Қазақстан-Британ техникалық университеті|KBTU,КБТУ,ҚБТУ,Казахско-Британский технический университет,Қазақ-Британ техникалық университеті
Nazarbayev University|Назарбаев Университет|Назарбаев Университеті|NU,НУ,Назарбаев университет
Al-Farabi Kazakh National University|Казахский национальный университет имени аль-Фараби|Әл-Фараби атындағы Қазақ ұлттық университеті|KazNU,КазНУ,ҚазҰУ,КазГУ
Satbayev University|Казахский национальный исследовательский технический университет имени К. Сатпаева|Қ. Сәтбаев атындағы Қазақ ұлттық техникалық зерттеу университеті|KazNRTU,КазНИТУ,ҚазҰТЗУ,КазНТУ,Satpaev,Сәтбаев университеті,Сатбаев
SDU University|Университет Сулеймана Демиреля|Сүлейман Демирел университеті|SDU,СДУ,Suleyman Demirel University
KIMEP University|Университет КИМЭП|КИМЭП университеті|KIMEP,КИМЭП
Astana IT University|Астана IT Университет|Астана IT университеті|AITU,АИТУ,Астана Айти
International Information Technology University|Международный университет информационных технологий|Халықаралық ақпараттық технологиялар университеті|IITU,МУИТ,ХАТУ
L.N. Gumilyov Eurasian National University|Евразийский национальный университет имени Л. Н. Гумилева|Л. Н. Гумилев атындағы Еуразия ұлттық университеті|ENU,ЕНУ,ЕҰУ,Gumilev
Maqsut Narikbayev University|Университет Максута Нарикбаева|Мақсұт Нәрікбаев университеті|MNU,KAZGUU,КАЗГЮУ,МНУ
Astana Medical University|Медицинский университет Астана|Астана медицина университеті|AMU,МУА,АМУ
S. Seifullin Kazakh Agrotechnical Research University|Казахский агротехнический исследовательский университет имени С. Сейфуллина|С. Сейфуллин атындағы Қазақ агротехникалық зерттеу университеті|KATRU,КазАТУ,ҚазАТЗУ
Kazakh National University of Arts|Казахский национальный университет искусств|Қазақ ұлттық өнер университеті|KazNUA,КазНУИ,ҚазҰӨУ,Шабыт
Kazakh National Academy of Choreography|Казахская национальная академия хореографии|Қазақ ұлттық хореография академиясы|КазНАХ
Esil University|Университет Есиль|Есіл университеті|КазУЭФМТ
Turan-Astana University|Университет Туран-Астана|Тұран-Астана университеті|TAU,ТАУ
A. Kussayinov Eurasian Humanities Institute|Евразийский гуманитарный институт имени А. Кусаинова|А. Құсайынов атындағы Еуразия гуманитарлық институты|EAGI,ЕАГИ,ЕГИ
Astana International University|Международный университет Астана|Астана халықаралық университеті|AIU,АХУ
K. Kulazhanov Kazakh University of Technology and Business|Казахский университет технологии и бизнеса имени К. Кулажанова|Қ. Құлажанов атындағы Қазақ технология және бизнес университеті|KazUTB,КазУТБ,ҚазТБУ
Academy of Physical Education and Mass Sports|Академия физической культуры и массового спорта|Дене шынықтыру және бұқаралық спорт академиясы|APEMS
Academy of Public Administration under the President of Kazakhstan|Академия государственного управления при Президенте РК|ҚР Президентінің жанындағы Мемлекеттік басқару академиясы|APA,АГУ
Abai Kazakh National Pedagogical University|Казахский национальный педагогический университет имени Абая|Абай атындағы Қазақ ұлттық педагогикалық университеті|Abai University,KazNPU,КазНПУ,ҚазҰПУ
Kazakh National Women's Teacher Training University|Казахский национальный женский педагогический университет|Қазақ ұлттық қыздар педагогикалық университеті|QyzPU,ЖенПУ,ҚызПУ
Kazakh National Agrarian Research University|Казахский национальный аграрный исследовательский университет|Қазақ ұлттық аграрлық зерттеу университеті|KazNARU,КазНАИУ,ҚазҰАЗУ
Asfendiyarov Kazakh National Medical University|Казахский национальный медицинский университет имени С. Асфендиярова|С. Асфендияров атындағы Қазақ ұлттық медицина университеті|KazNMU,КазНМУ,ҚазҰМУ
Kurmangazy Kazakh National Conservatory|Казахская национальная консерватория имени Курмангазы|Құрманғазы атындағы Қазақ ұлттық консерваториясы|КНК
T. Zhurgenov Kazakh National Academy of Arts|Казахская национальная академия искусств имени Т. Жургенова|Т. Жүргенов атындағы Қазақ ұлттық өнер академиясы|КазНАИ,ҚазҰӨА
Kainar Academy|Академия Кайнар|Қайнар академиясы|Qainar
Kazakh-Russian Medical University|Казахстанско-Российский медицинский университет|Қазақстан-Ресей медицина университеті|KRMU,КРМУ,ҚРМУ
Turan University|Университет Туран|Тұран университеті
International Educational Corporation|Международная образовательная корпорация|Халықаралық білім беру корпорациясы|IEC,МОК,ХБК,KazGASA,КазГАСА,ҚазБСҚА,Kazakh Leading Academy of Architecture and Civil Engineering
ALT University|АЛТ Университет имени М. Тынышпаева|М. Тынышпаев атындағы АЛТ университеті|ALT,Academy of Logistics and Transport,КазАТК,АЛТ
Narxoz University|Университет Нархоз|Нархоз университеті|Narkhoz,Нархоз
Kazakh Academy of Sport and Tourism|Казахская академия спорта и туризма|Қазақ спорт және туризм академиясы|KazAST,КазАСТ,ҚазСТА
G. Daukeyev Almaty University of Power Engineering and Telecommunications|Алматинский университет энергетики и связи имени Г. Даукеева|Ғ. Дәукеев атындағы Алматы энергетика және байланыс университеті|AUPET,AUES,АУЭС,АЭжБУ,Energo University
Almaty Technological University|Алматинский технологический университет|Алматы технологиялық университеті|ATU,АТУ
Kazakhstan Medical University KSPH|Казахстанский медицинский университет ВШОЗ|Қазақстандық медицина университеті ҚДСЖМ|KSPH,ВШОЗ,ҚДСЖМ
Almaty Management University|Алматы Менеджмент Университет|Алматы Менеджмент Университеті|AlmaU,АлмаУ,МАБ
Eurasian Technological University|Евразийский технологический университет|Еуразия технологиялық университеті|ETU,ЕТУ
Civil Aviation Academy|Академия гражданской авиации|Азаматтық авиация академиясы|АГА,ААА
Ablai Khan Kazakh University of International Relations and World Languages|Казахский университет международных отношений и мировых языков имени Абылай хана|Абылай хан атындағы Қазақ халықаралық қатынастар және әлем тілдері университеті|КазУМОиМЯ,ҚазХҚжӘТУ,Inyaz,Иняз
Almaty Humanitarian and Economic University|Алматинский гуманитарно-экономический университет|Алматы гуманитарлық-экономикалық университеті|AGEU,АГЭУ
Nur-Mubarak Egyptian University of Islamic Culture|Египетский университет исламской культуры Нур-Мубарак|Нұр-Мүбарак Египет ислам мәдениеті университеті|NMU
L. Goncharov Kazakh Automobile and Road Institute|Казахский автомобильно-дорожный институт имени Л. Гончарова|Л. Гончаров атындағы Қазақ автомобиль-жол институты|KazADI,КазАДИ,ҚазАЖИ
Caspian University|Каспийский общественный университет|Каспий қоғамдық университеті|КОУ,Каспийский университет
De Montfort University Kazakhstan|Университет Де Монфорт Казахстан|Де Монфорт Қазақстан университеті|DMUK
International Engineering and Technological University|Международный инженерно-технологический университет|Халықаралық инженерлік-технологиялық университет|METU,МИТУ,ХИТУ,KazETU
D. Kunaev Eurasian Law Academy|Евразийская юридическая академия имени Д. Кунаева|Д. Қонаев атындағы Еуразиялық заң академиясы|ЕЮА
Kazakh University of Railways|Казахский университет путей сообщения|Қазақ қатынас жолдары университеті|КУПС
K. Sagadiyev University of International Business|Университет международного бизнеса имени К. Сагадиева|К. Сағадиев атындағы Халықаралық бизнес университеті|UIB,УМБ,ХБУ
Kazakh-German University|Казахстанско-Немецкий университет|Қазақстан-Неміс университеті|DKU,КНУ,ҚНУ,Deutsch-Kasachische Universität
South Kazakhstan Medical Academy|Южно-Казахстанская медицинская академия|Оңтүстік Қазақстан медицина академиясы|SKMA,ЮКМА,ОҚМА
Ozbekali Zhanibekov South Kazakhstan Pedagogical University|Южно-Казахстанский педагогический университет имени Узбекали Жанибекова|Өзбекәлі Жәнібеков атындағы Оңтүстік Қазақстан педагогикалық университеті|ЮКГПУ,ОҚПУ
M. Auezov South Kazakhstan University|Южно-Казахстанский университет имени М. Ауэзова|М. Әуезов атындағы Оңтүстік Қазақстан университеті|SKU,ЮКУ,ОҚУ,Auezov University
Miras University|Университет Мирас|Мирас университеті
Shymkent University|Шымкентский университет|Шымкент университеті
Central Asian Innovation University|Центрально-Азиатский инновационный университет|Орталық Азия инновациялық университеті|CAIU,ЦАИУ
A. Kuatbekov Peoples' Friendship University|Университет дружбы народов имени А. Куатбекова|А. Қуатбеков атындағы Халықтар достығы университеті|УДН
Zh. Tashenev University|Университет имени Ж. Ташенева|Ж. Тәшенев атындағы университет|Tashenev University
Humanitarian and Technical Academy|Гуманитарно-техническая академия|Гуманитарлық-техникалық академия|Кокшетау,Көкшетау,Kokshetau
A. Myrzakhmetov Kokshetau University|Кокшетауский университет имени А. Мырзахметова|А. Мырзахметов атындағы Көкшетау университеті|КУАМ
Sh. Ualikhanov Kokshetau University|Кокшетауский университет имени Ш. Уалиханова|Ш. Уәлиханов атындағы Көкшетау университеті|Ualikhanov University
K. Zhubanov Aktobe Regional University|Актюбинский региональный университет имени К. Жубанова|Қ. Жұбанов атындағы Ақтөбе өңірлік университеті|Zhubanov University,АРУ,АӨУ
Marat Ospanov West Kazakhstan Medical University|Западно-Казахстанский медицинский университет имени Марата Оспанова|Марат Оспанов атындағы Батыс Қазақстан медицина университеті|WKMU,ЗКМУ,БҚМУ
Baishev University|Университет Баишева|Бәйішев университеті|Актобе,Aktobe,Ақтөбе
Kazakh-Russian International University|Казахско-Русский международный университет|Қазақ-Орыс халықаралық университеті|КРМУ,ҚОХУ
Kh. Dosmukhamedov Atyrau University|Атырауский университет имени Х. Досмухамедова|Х. Досмұхамедов атындағы Атырау университеті|АтУ
Safi Utebayev Atyrau University of Oil and Gas|Атырауский университет нефти и газа имени Сафи Утебаева|Сафи Өтебаев атындағы Атырау мұнай және газ университеті|AUNG,АУНГ
Atyrau Institute of Engineering and Humanities|Атырауский инженерно-гуманитарный институт|Атырау инженерлік-гуманитарлық институты|АИГИ
Zhangir Khan West Kazakhstan Agrarian and Technical University|Западно-Казахстанский аграрно-технический университет имени Жангир хана|Жәңгір хан атындағы Батыс Қазақстан аграрлық-техникалық университеті|ЗКАТУ,БҚАТУ
M. Utemisov West Kazakhstan University|Западно-Казахстанский университет имени М. Утемисова|М. Өтемісов атындағы Батыс Қазақстан университеті|WKU,ЗКУ,БҚУ
West Kazakhstan Innovation and Technology University|Западно-Казахстанский инновационно-технологический университет|Батыс Қазақстан инновациялық-технологиялық университеті|WKITU,ЗКИТУ
Kazakhstan University of Innovation and Telecommunication Systems|Казахстанский университет инновационных и телекоммуникационных систем|Қазақстан инновациялық және телекоммуникациялық жүйелер университеті|КУИТС
M. Kh. Dulaty Taraz University|Таразский университет имени М. Х. Дулати|М. Х. Дулати атындағы Тараз университеті|Dulaty University,ТарГУ
International Taraz Innovative Institute|Международный Таразский инновационный институт|Халықаралық Тараз инновациялық институты|МТИИ,МТИУ,International Taraz Innovative University
Abylkas Saginov Karaganda Technical University|Карагандинский технический университет имени Абылкаса Сагинова|Әбілқас Сағынов атындағы Қарағанды техникалық университеті|KarTU,КарТУ,ҚарТУ,КарГТУ
Karaganda Industrial University|Карагандинский индустриальный университет|Қарағанды индустриялық университеті|Темиртау,Temirtau,Теміртау
Karaganda Medical University|Медицинский университет Караганды|Қарағанды медицина университеті|QMU,МУК,ҚМУ
Buketov Karaganda University|Карагандинский университет имени Е. А. Букетова|Е. А. Бөкетов атындағы Қарағанды университеті|Buketov University,КарГУ,ҚарУ
Karaganda University of Kazpotrebsoyuz|Карагандинский университет Казпотребсоюза|Қазтұтынуодағы Қарағанды университеті|КЭУК
Bolashaq Academy|Академия Болашак|Болашақ академиясы|Karaganda,Караганда,Қарағанды
Central Kazakhstan Academy|Центрально-Казахстанская академия|Орталық Қазақстан академиясы|ЦКА
Rudny Industrial University|Рудненский индустриальный университет|Рудный индустриялық университеті|РИИ,РИУ
M. Dulatov Kostanay Engineering and Economics University|Костанайский инженерно-экономический университет имени М. Дулатова|М. Дулатов атындағы Қостанай инженерлік-экономикалық университеті|КИнЭУ
A. Baitursynuly Kostanay Regional University|Костанайский региональный университет имени А. Байтурсынова|А. Байтұрсынұлы атындағы Қостанай өңірлік университеті|Baitursynov,KRU,КРУ,ҚӨУ
I. Altynsarin Arkalyk Pedagogical Institute|Аркалыкский педагогический институт имени И. Алтынсарина|Ы. Алтынсарин атындағы Арқалық педагогикалық институты|АркПИ
Korkyt Ata Kyzylorda University|Кызылординский университет имени Коркыт Ата|Қорқыт Ата атындағы Қызылорда университеті|Korkyt Ata University
Kyzylorda Bolashak University|Кызылординский университет Болашак|Қызылорда Болашақ университеті
Kyzylorda Institute of Technology and Service|Кызылординский институт технологии и сервиса|Қызылорда технология және сервис институты|КИТС
Yessenov University|Каспийский университет технологий и инжиниринга имени Ш. Есенова|Ш. Есенов атындағы Каспий технологиялар және инжиниринг университеті|Есенов университеті,Актау,Aktau,Ақтау
Toraighyrov University|Торайгыров университет|Торайғыров университеті|ToU,ПГУ,Pavlodar,Павлодар
Margulan University|Павлодарский педагогический университет имени А. Маргулана|Ә. Марғұлан атындағы Павлодар педагогикалық университеті|ППУ
Innovative University of Eurasia|Инновационный Евразийский университет|Инновациялық Еуразия университеті|InEU,ИнЕУ
K. Satpayev Ekibastuz Engineering and Technical Institute|Екибастузский инженерно-технический институт имени К. Сатпаева|Қ. Сәтбаев атындағы Екібастұз инженерлік-техникалық институты|ЕИТИ
M. Kozybayev North Kazakhstan University|Северо-Казахстанский университет имени М. Козыбаева|М. Қозыбаев атындағы Солтүстік Қазақстан университеті|Kozybayev University,NKU,СКУ,СҚУ
D. Serikbayev East Kazakhstan Technical University|Восточно-Казахстанский технический университет имени Д. Серикбаева|Д. Серікбаев атындағы Шығыс Қазақстан техникалық университеті|EKTU,ВКТУ,ШҚТУ
S. Amanzholov East Kazakhstan University|Восточно-Казахстанский университет имени С. Аманжолова|С. Аманжолов атындағы Шығыс Қазақстан университеті|EKU,ВКУ,ШҚУ
Kazakh-American Free University|Казахстанско-Американский свободный университет|Қазақстан-Американдық еркін университеті|KAFU,КАСУ,ҚАЕУ
Khoja Akhmet Yassawi International Kazakh-Turkish University|Международный казахско-турецкий университет имени Ходжи Ахмеда Ясави|Қожа Ахмет Ясауи атындағы Халықаралық қазақ-түрік университеті|AYU,МКТУ,ХҚТУ,Yasawi
International University of Tourism and Hospitality|Международный университет туризма и гостеприимства|Халықаралық туризм және меймандостық университеті|IUTH,МУТГ
Alikhan Bokeikhan University|Университет Алихана Бокейхана|Әлихан Бөкейхан университеті|ABU,АБУ
Semey Medical University|Медицинский университет Семей|Семей медицина университеті|SMU,МУС,СМУ
Shakarim University|Университет имени Шакарима города Семей|Семей қаласының Шәкәрім атындағы университеті|Шакарим,Шәкәрім
I. Zhansugurov Zhetysu University|Жетысуский университет имени И. Жансугурова|І. Жансүгіров атындағы Жетісу университеті|ЖУ,Zhetysu
O. Baikonurov Zhezkazgan University|Жезказганский университет имени О. Байконурова|Ө. Байқоңыров атындағы Жезқазған университеті|ЖезУ
`);

// Broad fields follow https://adilet.zan.kz/rus/docs/V1800017565.
// These are common program names, not official qualification codes.
export const majors = catalog(`
Computer Science|Компьютерные науки|Компьютерлік ғылымдар|CS,Информатика
Information Systems|Информационные системы|Ақпараттық жүйелер|IS,ИС,АЖ
Information Technology|Информационные технологии|Ақпараттық технологиялар|IT,ИТ,АТ
Software Engineering|Программная инженерия|Бағдарламалық инженерия|SE,Разработка ПО
Data Science|Наука о данных|Деректер ғылымы|DS,Анализ данных,Деректерді талдау
Artificial Intelligence|Искусственный интеллект|Жасанды интеллект|AI,ИИ,ЖИ,Machine Learning
Cybersecurity|Кибербезопасность|Киберқауіпсіздік|Information Security,Информационная безопасность,Ақпараттық қауіпсіздік
Computer Engineering|Компьютерная инженерия|Компьютерлік инженерия|Вычислительная техника
Robotics|Робототехника|Робототехника
Telecommunications|Телекоммуникации|Телекоммуникациялар
Automation and Control|Автоматизация и управление|Автоматтандыру және басқару
Electrical Engineering|Электротехника|Электр техникасы
Power Engineering|Электроэнергетика|Электр энергетикасы
Mechanical Engineering|Машиностроение|Машина жасау
Civil Engineering|Строительство|Құрылыс
Chemical Engineering|Химическая инженерия|Химиялық инженерия
Petroleum Engineering|Нефтегазовое дело|Мұнай-газ ісі|Oil and Gas
Mining Engineering|Горное дело|Тау-кен ісі
Metallurgy|Металлургия|Металлургия
Aerospace Engineering|Аэрокосмическая инженерия|Аэроғарыштық инженерия
Environmental Engineering|Экологическая инженерия|Экологиялық инженерия
Transport Engineering|Транспортная техника|Көлік техникасы
Business Administration|Деловое администрирование|Іскерлік әкімшілендіру|MBA,BBA,Управление бизнесом,Бизнесті басқару
Management|Менеджмент|Менеджмент
Economics|Экономика|Экономика
Finance|Финансы|Қаржы
Accounting and Audit|Учет и аудит|Есеп және аудит|Бухгалтерский учет,Бухгалтерлік есеп
Marketing|Маркетинг|Маркетинг
Logistics|Логистика|Логистика
Business Analytics|Бизнес-аналитика|Бизнес-талдау
International Business|Международный бизнес|Халықаралық бизнес
Tourism|Туризм|Туризм
Hospitality Management|Гостиничный бизнес|Қонақ үй бизнесі
Mathematics|Математика|Математика
Applied Mathematics|Прикладная математика|Қолданбалы математика
Statistics|Статистика|Статистика
Physics|Физика|Физика
Chemistry|Химия|Химия
Biology|Биология|Биология
Biotechnology|Биотехнология|Биотехнология
Ecology|Экология|Экология
Geography|География|География
Geology|Геология|Геология
Agronomy|Агрономия|Агрономия
Veterinary Medicine|Ветеринария|Ветеринария
General Medicine|Общая медицина|Жалпы медицина|Лечебное дело
Dentistry|Стоматология|Стоматология
Nursing|Сестринское дело|Мейіргер ісі
Pharmacy|Фармация|Фармация
Public Health|Общественное здравоохранение|Қоғамдық денсаулық сақтау
Pediatrics|Педиатрия|Педиатрия
Pedagogy and Psychology|Педагогика и психология|Педагогика және психология
Primary Education|Начальное образование|Бастауыш білім беру
Preschool Education|Дошкольное образование|Мектепке дейінгі білім беру
Special Education|Специальная педагогика|Арнайы педагогика
Foreign Language Education|Преподавание иностранных языков|Шет тілдерін оқыту
Physical Education and Sports|Физическая культура и спорт|Дене шынықтыру және спорт
History|История|Тарих
Philosophy|Философия|Философия
Philology|Филология|Филология
Linguistics|Лингвистика|Тіл білімі
Translation Studies|Переводческое дело|Аударма ісі
Kazakh Language and Literature|Казахский язык и литература|Қазақ тілі мен әдебиеті
Psychology|Психология|Психология
Sociology|Социология|Әлеуметтану
Political Science|Политология|Саясаттану
International Relations|Международные отношения|Халықаралық қатынастар|IR,МО,ХҚ
Journalism|Журналистика|Журналистика
Social Work|Социальная работа|Әлеуметтік жұмыс
Public Administration|Государственное управление|Мемлекеттік басқару
Law|Юриспруденция|Құқықтану|Право,Құқық
International Law|Международное право|Халықаралық құқық
Architecture|Архитектура|Сәулет
Graphic Design|Графический дизайн|Графикалық дизайн
Interior Design|Дизайн интерьера|Интерьер дизайны
Fashion Design|Дизайн одежды|Киім дизайны
Fine Arts|Изобразительное искусство|Бейнелеу өнері
Music|Музыка|Музыка
Film and Television|Кино и телевидение|Кино және теледидар
Acting|Актерское искусство|Актерлік өнер
`);

export function educationLabel(options: EducationOption[], value: string, language: Language) {
  return options.find(item => item.en === value)?.[language] ?? value;
}

function normalize(text: string) {
  return text.toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function searchEducation(options: EducationOption[], query: string) {
  const term = normalize(query);
  if (!term) return options;
  return options.map(item => {
    const rank = Math.min(...[item.en, item.ru, item.kk, ...item.aliases].map(label => {
      const key = normalize(label);
      if (key === term) return 0;
      if (key.startsWith(term)) return 1;
      if (key.includes(term)) return 2;
      return term.split(' ').every(word => key.includes(word)) ? 3 : 4;
    }));
    return { item, rank };
  }).filter(result => result.rank < 4).sort((a, b) => a.rank - b.rank).map(result => result.item);
}
