-- Step 10. Apply after Step 09. Search is read-only for clients.
begin;

create schema skillo_search;
revoke all on schema skillo_search from public, anon, authenticated;
create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;

-- NFKC and whitespace handling mirror discoverMatching.normalizeLabel.
-- Explicit Cyrillic folding also works in databases using the C locale.
create function skillo_search.norm(value text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select lower(btrim(regexp_replace(translate(normalize(coalesce(value,''), NFKC),
    'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯӘҒҚҢӨҰҮҺІ',
    'абвгдеёжзийклмнопрстуфхцчшщъыьэюяәғқңөұүһі'), '[[:space:]]+', ' ', 'g')))
$$;

create table skillo_search.aliases (
  kind text not null,
  canonical text not null,
  alias text not null,
  primary key (kind, canonical, alias)
);
create index search_alias_lookup on skillo_search.aliases(kind, alias, canonical);
alter table skillo_search.aliases enable row level security;
revoke all on skillo_search.aliases from public, anon, authenticated;

-- Catalog snapshot from src/data/education.ts and src/data/searchAliases.ts.
-- Canonical keys are independent of language. Ambiguous aliases are retained
-- for searching, but are never used to silently merge distinct values.
insert into skillo_search.aliases(kind,canonical,alias)
select kind, skillo_search.norm(canonical), skillo_search.norm(alias)
from (values
  ('university', 'Kazakh-British Technical University', array['Kazakh-British Technical University', 'Казахстанско-Британский технический университет', 'Қазақстан-Британ техникалық университеті', 'KBTU', 'КБТУ', 'ҚБТУ', 'Казахско-Британский технический университет', 'Қазақ-Британ техникалық университеті']),
  ('university', 'Nazarbayev University', array['Nazarbayev University', 'Назарбаев Университет', 'Назарбаев Университеті', 'NU', 'НУ', 'Назарбаев университет']),
  ('university', 'Al-Farabi Kazakh National University', array['Al-Farabi Kazakh National University', 'Казахский национальный университет имени аль-Фараби', 'Әл-Фараби атындағы Қазақ ұлттық университеті', 'KazNU', 'КазНУ', 'ҚазҰУ', 'КазГУ']),
  ('university', 'Satbayev University', array['Satbayev University', 'Казахский национальный исследовательский технический университет имени К. Сатпаева', 'Қ. Сәтбаев атындағы Қазақ ұлттық техникалық зерттеу университеті', 'KazNRTU', 'КазНИТУ', 'ҚазҰТЗУ', 'КазНТУ', 'Satpaev', 'Сәтбаев университеті', 'Сатбаев']),
  ('university', 'SDU University', array['SDU University', 'Университет Сулеймана Демиреля', 'Сүлейман Демирел университеті', 'SDU', 'СДУ', 'Suleyman Demirel University']),
  ('university', 'KIMEP University', array['KIMEP University', 'Университет КИМЭП', 'КИМЭП университеті', 'KIMEP', 'КИМЭП']),
  ('university', 'Astana IT University', array['Astana IT University', 'Астана IT Университет', 'Астана IT университеті', 'AITU', 'АИТУ', 'Астана Айти']),
  ('university', 'International Information Technology University', array['International Information Technology University', 'Международный университет информационных технологий', 'Халықаралық ақпараттық технологиялар университеті', 'IITU', 'МУИТ', 'ХАТУ']),
  ('university', 'L.N. Gumilyov Eurasian National University', array['L.N. Gumilyov Eurasian National University', 'Евразийский национальный университет имени Л. Н. Гумилева', 'Л. Н. Гумилев атындағы Еуразия ұлттық университеті', 'ENU', 'ЕНУ', 'ЕҰУ', 'Gumilev']),
  ('university', 'Maqsut Narikbayev University', array['Maqsut Narikbayev University', 'Университет Максута Нарикбаева', 'Мақсұт Нәрікбаев университеті', 'MNU', 'KAZGUU', 'КАЗГЮУ', 'МНУ']),
  ('university', 'Astana Medical University', array['Astana Medical University', 'Медицинский университет Астана', 'Астана медицина университеті', 'AMU', 'МУА', 'АМУ']),
  ('university', 'S. Seifullin Kazakh Agrotechnical Research University', array['S. Seifullin Kazakh Agrotechnical Research University', 'Казахский агротехнический исследовательский университет имени С. Сейфуллина', 'С. Сейфуллин атындағы Қазақ агротехникалық зерттеу университеті', 'KATRU', 'КазАТУ', 'ҚазАТЗУ']),
  ('university', 'Kazakh National University of Arts', array['Kazakh National University of Arts', 'Казахский национальный университет искусств', 'Қазақ ұлттық өнер университеті', 'KazNUA', 'КазНУИ', 'ҚазҰӨУ', 'Шабыт']),
  ('university', 'Kazakh National Academy of Choreography', array['Kazakh National Academy of Choreography', 'Казахская национальная академия хореографии', 'Қазақ ұлттық хореография академиясы', 'КазНАХ']),
  ('university', 'Esil University', array['Esil University', 'Университет Есиль', 'Есіл университеті', 'КазУЭФМТ']),
  ('university', 'Turan-Astana University', array['Turan-Astana University', 'Университет Туран-Астана', 'Тұран-Астана университеті', 'TAU', 'ТАУ']),
  ('university', 'A. Kussayinov Eurasian Humanities Institute', array['A. Kussayinov Eurasian Humanities Institute', 'Евразийский гуманитарный институт имени А. Кусаинова', 'А. Құсайынов атындағы Еуразия гуманитарлық институты', 'EAGI', 'ЕАГИ', 'ЕГИ']),
  ('university', 'Astana International University', array['Astana International University', 'Международный университет Астана', 'Астана халықаралық университеті', 'AIU', 'АХУ']),
  ('university', 'K. Kulazhanov Kazakh University of Technology and Business', array['K. Kulazhanov Kazakh University of Technology and Business', 'Казахский университет технологии и бизнеса имени К. Кулажанова', 'Қ. Құлажанов атындағы Қазақ технология және бизнес университеті', 'KazUTB', 'КазУТБ', 'ҚазТБУ']),
  ('university', 'Academy of Physical Education and Mass Sports', array['Academy of Physical Education and Mass Sports', 'Академия физической культуры и массового спорта', 'Дене шынықтыру және бұқаралық спорт академиясы', 'APEMS']),
  ('university', 'Academy of Public Administration under the President of Kazakhstan', array['Academy of Public Administration under the President of Kazakhstan', 'Академия государственного управления при Президенте РК', 'ҚР Президентінің жанындағы Мемлекеттік басқару академиясы', 'APA', 'АГУ']),
  ('university', 'Abai Kazakh National Pedagogical University', array['Abai Kazakh National Pedagogical University', 'Казахский национальный педагогический университет имени Абая', 'Абай атындағы Қазақ ұлттық педагогикалық университеті', 'Abai University', 'KazNPU', 'КазНПУ', 'ҚазҰПУ']),
  ('university', 'Kazakh National Women''s Teacher Training University', array['Kazakh National Women''s Teacher Training University', 'Казахский национальный женский педагогический университет', 'Қазақ ұлттық қыздар педагогикалық университеті', 'QyzPU', 'ЖенПУ', 'ҚызПУ']),
  ('university', 'Kazakh National Agrarian Research University', array['Kazakh National Agrarian Research University', 'Казахский национальный аграрный исследовательский университет', 'Қазақ ұлттық аграрлық зерттеу университеті', 'KazNARU', 'КазНАИУ', 'ҚазҰАЗУ']),
  ('university', 'Asfendiyarov Kazakh National Medical University', array['Asfendiyarov Kazakh National Medical University', 'Казахский национальный медицинский университет имени С. Асфендиярова', 'С. Асфендияров атындағы Қазақ ұлттық медицина университеті', 'KazNMU', 'КазНМУ', 'ҚазҰМУ']),
  ('university', 'Kurmangazy Kazakh National Conservatory', array['Kurmangazy Kazakh National Conservatory', 'Казахская национальная консерватория имени Курмангазы', 'Құрманғазы атындағы Қазақ ұлттық консерваториясы', 'КНК']),
  ('university', 'T. Zhurgenov Kazakh National Academy of Arts', array['T. Zhurgenov Kazakh National Academy of Arts', 'Казахская национальная академия искусств имени Т. Жургенова', 'Т. Жүргенов атындағы Қазақ ұлттық өнер академиясы', 'КазНАИ', 'ҚазҰӨА']),
  ('university', 'Kainar Academy', array['Kainar Academy', 'Академия Кайнар', 'Қайнар академиясы', 'Qainar']),
  ('university', 'Kazakh-Russian Medical University', array['Kazakh-Russian Medical University', 'Казахстанско-Российский медицинский университет', 'Қазақстан-Ресей медицина университеті', 'KRMU', 'КРМУ', 'ҚРМУ']),
  ('university', 'Turan University', array['Turan University', 'Университет Туран', 'Тұран университеті']),
  ('university', 'International Educational Corporation', array['International Educational Corporation', 'Международная образовательная корпорация', 'Халықаралық білім беру корпорациясы', 'IEC', 'МОК', 'ХБК', 'KazGASA', 'КазГАСА', 'ҚазБСҚА', 'Kazakh Leading Academy of Architecture and Civil Engineering']),
  ('university', 'ALT University', array['ALT University', 'АЛТ Университет имени М. Тынышпаева', 'М. Тынышпаев атындағы АЛТ университеті', 'ALT', 'Academy of Logistics and Transport', 'КазАТК', 'АЛТ']),
  ('university', 'Narxoz University', array['Narxoz University', 'Университет Нархоз', 'Нархоз университеті', 'Narkhoz', 'Нархоз']),
  ('university', 'Kazakh Academy of Sport and Tourism', array['Kazakh Academy of Sport and Tourism', 'Казахская академия спорта и туризма', 'Қазақ спорт және туризм академиясы', 'KazAST', 'КазАСТ', 'ҚазСТА']),
  ('university', 'G. Daukeyev Almaty University of Power Engineering and Telecommunications', array['G. Daukeyev Almaty University of Power Engineering and Telecommunications', 'Алматинский университет энергетики и связи имени Г. Даукеева', 'Ғ. Дәукеев атындағы Алматы энергетика және байланыс университеті', 'AUPET', 'AUES', 'АУЭС', 'АЭжБУ', 'Energo University']),
  ('university', 'Almaty Technological University', array['Almaty Technological University', 'Алматинский технологический университет', 'Алматы технологиялық университеті', 'ATU', 'АТУ']),
  ('university', 'Kazakhstan Medical University KSPH', array['Kazakhstan Medical University KSPH', 'Казахстанский медицинский университет ВШОЗ', 'Қазақстандық медицина университеті ҚДСЖМ', 'KSPH', 'ВШОЗ', 'ҚДСЖМ']),
  ('university', 'Almaty Management University', array['Almaty Management University', 'Алматы Менеджмент Университет', 'Алматы Менеджмент Университеті', 'AlmaU', 'АлмаУ', 'МАБ']),
  ('university', 'Eurasian Technological University', array['Eurasian Technological University', 'Евразийский технологический университет', 'Еуразия технологиялық университеті', 'ETU', 'ЕТУ']),
  ('university', 'Civil Aviation Academy', array['Civil Aviation Academy', 'Академия гражданской авиации', 'Азаматтық авиация академиясы', 'АГА', 'ААА']),
  ('university', 'Ablai Khan Kazakh University of International Relations and World Languages', array['Ablai Khan Kazakh University of International Relations and World Languages', 'Казахский университет международных отношений и мировых языков имени Абылай хана', 'Абылай хан атындағы Қазақ халықаралық қатынастар және әлем тілдері университеті', 'КазУМОиМЯ', 'ҚазХҚжӘТУ', 'Inyaz', 'Иняз']),
  ('university', 'Almaty Humanitarian and Economic University', array['Almaty Humanitarian and Economic University', 'Алматинский гуманитарно-экономический университет', 'Алматы гуманитарлық-экономикалық университеті', 'AGEU', 'АГЭУ']),
  ('university', 'Nur-Mubarak Egyptian University of Islamic Culture', array['Nur-Mubarak Egyptian University of Islamic Culture', 'Египетский университет исламской культуры Нур-Мубарак', 'Нұр-Мүбарак Египет ислам мәдениеті университеті', 'NMU']),
  ('university', 'L. Goncharov Kazakh Automobile and Road Institute', array['L. Goncharov Kazakh Automobile and Road Institute', 'Казахский автомобильно-дорожный институт имени Л. Гончарова', 'Л. Гончаров атындағы Қазақ автомобиль-жол институты', 'KazADI', 'КазАДИ', 'ҚазАЖИ']),
  ('university', 'Caspian University', array['Caspian University', 'Каспийский общественный университет', 'Каспий қоғамдық университеті', 'КОУ', 'Каспийский университет']),
  ('university', 'De Montfort University Kazakhstan', array['De Montfort University Kazakhstan', 'Университет Де Монфорт Казахстан', 'Де Монфорт Қазақстан университеті', 'DMUK']),
  ('university', 'International Engineering and Technological University', array['International Engineering and Technological University', 'Международный инженерно-технологический университет', 'Халықаралық инженерлік-технологиялық университет', 'METU', 'МИТУ', 'ХИТУ', 'KazETU']),
  ('university', 'D. Kunaev Eurasian Law Academy', array['D. Kunaev Eurasian Law Academy', 'Евразийская юридическая академия имени Д. Кунаева', 'Д. Қонаев атындағы Еуразиялық заң академиясы', 'ЕЮА']),
  ('university', 'Kazakh University of Railways', array['Kazakh University of Railways', 'Казахский университет путей сообщения', 'Қазақ қатынас жолдары университеті', 'КУПС']),
  ('university', 'K. Sagadiyev University of International Business', array['K. Sagadiyev University of International Business', 'Университет международного бизнеса имени К. Сагадиева', 'К. Сағадиев атындағы Халықаралық бизнес университеті', 'UIB', 'УМБ', 'ХБУ']),
  ('university', 'Kazakh-German University', array['Kazakh-German University', 'Казахстанско-Немецкий университет', 'Қазақстан-Неміс университеті', 'DKU', 'КНУ', 'ҚНУ', 'Deutsch-Kasachische Universität']),
  ('university', 'South Kazakhstan Medical Academy', array['South Kazakhstan Medical Academy', 'Южно-Казахстанская медицинская академия', 'Оңтүстік Қазақстан медицина академиясы', 'SKMA', 'ЮКМА', 'ОҚМА']),
  ('university', 'Ozbekali Zhanibekov South Kazakhstan Pedagogical University', array['Ozbekali Zhanibekov South Kazakhstan Pedagogical University', 'Южно-Казахстанский педагогический университет имени Узбекали Жанибекова', 'Өзбекәлі Жәнібеков атындағы Оңтүстік Қазақстан педагогикалық университеті', 'ЮКГПУ', 'ОҚПУ']),
  ('university', 'M. Auezov South Kazakhstan University', array['M. Auezov South Kazakhstan University', 'Южно-Казахстанский университет имени М. Ауэзова', 'М. Әуезов атындағы Оңтүстік Қазақстан университеті', 'SKU', 'ЮКУ', 'ОҚУ', 'Auezov University']),
  ('university', 'Miras University', array['Miras University', 'Университет Мирас', 'Мирас университеті']),
  ('university', 'Shymkent University', array['Shymkent University', 'Шымкентский университет', 'Шымкент университеті']),
  ('university', 'Central Asian Innovation University', array['Central Asian Innovation University', 'Центрально-Азиатский инновационный университет', 'Орталық Азия инновациялық университеті', 'CAIU', 'ЦАИУ']),
  ('university', 'A. Kuatbekov Peoples'' Friendship University', array['A. Kuatbekov Peoples'' Friendship University', 'Университет дружбы народов имени А. Куатбекова', 'А. Қуатбеков атындағы Халықтар достығы университеті', 'УДН']),
  ('university', 'Zh. Tashenev University', array['Zh. Tashenev University', 'Университет имени Ж. Ташенева', 'Ж. Тәшенев атындағы университет', 'Tashenev University']),
  ('university', 'Humanitarian and Technical Academy', array['Humanitarian and Technical Academy', 'Гуманитарно-техническая академия', 'Гуманитарлық-техникалық академия', 'Кокшетау', 'Көкшетау', 'Kokshetau']),
  ('university', 'A. Myrzakhmetov Kokshetau University', array['A. Myrzakhmetov Kokshetau University', 'Кокшетауский университет имени А. Мырзахметова', 'А. Мырзахметов атындағы Көкшетау университеті', 'КУАМ']),
  ('university', 'Sh. Ualikhanov Kokshetau University', array['Sh. Ualikhanov Kokshetau University', 'Кокшетауский университет имени Ш. Уалиханова', 'Ш. Уәлиханов атындағы Көкшетау университеті', 'Ualikhanov University']),
  ('university', 'K. Zhubanov Aktobe Regional University', array['K. Zhubanov Aktobe Regional University', 'Актюбинский региональный университет имени К. Жубанова', 'Қ. Жұбанов атындағы Ақтөбе өңірлік университеті', 'Zhubanov University', 'АРУ', 'АӨУ']),
  ('university', 'Marat Ospanov West Kazakhstan Medical University', array['Marat Ospanov West Kazakhstan Medical University', 'Западно-Казахстанский медицинский университет имени Марата Оспанова', 'Марат Оспанов атындағы Батыс Қазақстан медицина университеті', 'WKMU', 'ЗКМУ', 'БҚМУ']),
  ('university', 'Baishev University', array['Baishev University', 'Университет Баишева', 'Бәйішев университеті', 'Актобе', 'Aktobe', 'Ақтөбе']),
  ('university', 'Kazakh-Russian International University', array['Kazakh-Russian International University', 'Казахско-Русский международный университет', 'Қазақ-Орыс халықаралық университеті', 'КРМУ', 'ҚОХУ']),
  ('university', 'Kh. Dosmukhamedov Atyrau University', array['Kh. Dosmukhamedov Atyrau University', 'Атырауский университет имени Х. Досмухамедова', 'Х. Досмұхамедов атындағы Атырау университеті', 'АтУ']),
  ('university', 'Safi Utebayev Atyrau University of Oil and Gas', array['Safi Utebayev Atyrau University of Oil and Gas', 'Атырауский университет нефти и газа имени Сафи Утебаева', 'Сафи Өтебаев атындағы Атырау мұнай және газ университеті', 'AUNG', 'АУНГ']),
  ('university', 'Atyrau Institute of Engineering and Humanities', array['Atyrau Institute of Engineering and Humanities', 'Атырауский инженерно-гуманитарный институт', 'Атырау инженерлік-гуманитарлық институты', 'АИГИ']),
  ('university', 'Zhangir Khan West Kazakhstan Agrarian and Technical University', array['Zhangir Khan West Kazakhstan Agrarian and Technical University', 'Западно-Казахстанский аграрно-технический университет имени Жангир хана', 'Жәңгір хан атындағы Батыс Қазақстан аграрлық-техникалық университеті', 'ЗКАТУ', 'БҚАТУ']),
  ('university', 'M. Utemisov West Kazakhstan University', array['M. Utemisov West Kazakhstan University', 'Западно-Казахстанский университет имени М. Утемисова', 'М. Өтемісов атындағы Батыс Қазақстан университеті', 'WKU', 'ЗКУ', 'БҚУ']),
  ('university', 'West Kazakhstan Innovation and Technology University', array['West Kazakhstan Innovation and Technology University', 'Западно-Казахстанский инновационно-технологический университет', 'Батыс Қазақстан инновациялық-технологиялық университеті', 'WKITU', 'ЗКИТУ']),
  ('university', 'Kazakhstan University of Innovation and Telecommunication Systems', array['Kazakhstan University of Innovation and Telecommunication Systems', 'Казахстанский университет инновационных и телекоммуникационных систем', 'Қазақстан инновациялық және телекоммуникациялық жүйелер университеті', 'КУИТС']),
  ('university', 'M. Kh. Dulaty Taraz University', array['M. Kh. Dulaty Taraz University', 'Таразский университет имени М. Х. Дулати', 'М. Х. Дулати атындағы Тараз университеті', 'Dulaty University', 'ТарГУ']),
  ('university', 'International Taraz Innovative Institute', array['International Taraz Innovative Institute', 'Международный Таразский инновационный институт', 'Халықаралық Тараз инновациялық институты', 'МТИИ', 'МТИУ', 'International Taraz Innovative University']),
  ('university', 'Abylkas Saginov Karaganda Technical University', array['Abylkas Saginov Karaganda Technical University', 'Карагандинский технический университет имени Абылкаса Сагинова', 'Әбілқас Сағынов атындағы Қарағанды техникалық университеті', 'KarTU', 'КарТУ', 'ҚарТУ', 'КарГТУ']),
  ('university', 'Karaganda Industrial University', array['Karaganda Industrial University', 'Карагандинский индустриальный университет', 'Қарағанды индустриялық университеті', 'Темиртау', 'Temirtau', 'Теміртау']),
  ('university', 'Karaganda Medical University', array['Karaganda Medical University', 'Медицинский университет Караганды', 'Қарағанды медицина университеті', 'QMU', 'МУК', 'ҚМУ']),
  ('university', 'Buketov Karaganda University', array['Buketov Karaganda University', 'Карагандинский университет имени Е. А. Букетова', 'Е. А. Бөкетов атындағы Қарағанды университеті', 'Buketov University', 'КарГУ', 'ҚарУ']),
  ('university', 'Karaganda University of Kazpotrebsoyuz', array['Karaganda University of Kazpotrebsoyuz', 'Карагандинский университет Казпотребсоюза', 'Қазтұтынуодағы Қарағанды университеті', 'КЭУК']),
  ('university', 'Bolashaq Academy', array['Bolashaq Academy', 'Академия Болашак', 'Болашақ академиясы', 'Karaganda', 'Караганда', 'Қарағанды']),
  ('university', 'Central Kazakhstan Academy', array['Central Kazakhstan Academy', 'Центрально-Казахстанская академия', 'Орталық Қазақстан академиясы', 'ЦКА']),
  ('university', 'Rudny Industrial University', array['Rudny Industrial University', 'Рудненский индустриальный университет', 'Рудный индустриялық университеті', 'РИИ', 'РИУ']),
  ('university', 'M. Dulatov Kostanay Engineering and Economics University', array['M. Dulatov Kostanay Engineering and Economics University', 'Костанайский инженерно-экономический университет имени М. Дулатова', 'М. Дулатов атындағы Қостанай инженерлік-экономикалық университеті', 'КИнЭУ']),
  ('university', 'A. Baitursynuly Kostanay Regional University', array['A. Baitursynuly Kostanay Regional University', 'Костанайский региональный университет имени А. Байтурсынова', 'А. Байтұрсынұлы атындағы Қостанай өңірлік университеті', 'Baitursynov', 'KRU', 'КРУ', 'ҚӨУ']),
  ('university', 'I. Altynsarin Arkalyk Pedagogical Institute', array['I. Altynsarin Arkalyk Pedagogical Institute', 'Аркалыкский педагогический институт имени И. Алтынсарина', 'Ы. Алтынсарин атындағы Арқалық педагогикалық институты', 'АркПИ']),
  ('university', 'Korkyt Ata Kyzylorda University', array['Korkyt Ata Kyzylorda University', 'Кызылординский университет имени Коркыт Ата', 'Қорқыт Ата атындағы Қызылорда университеті', 'Korkyt Ata University']),
  ('university', 'Kyzylorda Bolashak University', array['Kyzylorda Bolashak University', 'Кызылординский университет Болашак', 'Қызылорда Болашақ университеті']),
  ('university', 'Kyzylorda Institute of Technology and Service', array['Kyzylorda Institute of Technology and Service', 'Кызылординский институт технологии и сервиса', 'Қызылорда технология және сервис институты', 'КИТС']),
  ('university', 'Yessenov University', array['Yessenov University', 'Каспийский университет технологий и инжиниринга имени Ш. Есенова', 'Ш. Есенов атындағы Каспий технологиялар және инжиниринг университеті', 'Есенов университеті', 'Актау', 'Aktau', 'Ақтау']),
  ('university', 'Toraighyrov University', array['Toraighyrov University', 'Торайгыров университет', 'Торайғыров университеті', 'ToU', 'ПГУ', 'Pavlodar', 'Павлодар']),
  ('university', 'Margulan University', array['Margulan University', 'Павлодарский педагогический университет имени А. Маргулана', 'Ә. Марғұлан атындағы Павлодар педагогикалық университеті', 'ППУ']),
  ('university', 'Innovative University of Eurasia', array['Innovative University of Eurasia', 'Инновационный Евразийский университет', 'Инновациялық Еуразия университеті', 'InEU', 'ИнЕУ']),
  ('university', 'K. Satpayev Ekibastuz Engineering and Technical Institute', array['K. Satpayev Ekibastuz Engineering and Technical Institute', 'Екибастузский инженерно-технический институт имени К. Сатпаева', 'Қ. Сәтбаев атындағы Екібастұз инженерлік-техникалық институты', 'ЕИТИ']),
  ('university', 'M. Kozybayev North Kazakhstan University', array['M. Kozybayev North Kazakhstan University', 'Северо-Казахстанский университет имени М. Козыбаева', 'М. Қозыбаев атындағы Солтүстік Қазақстан университеті', 'Kozybayev University', 'NKU', 'СКУ', 'СҚУ']),
  ('university', 'D. Serikbayev East Kazakhstan Technical University', array['D. Serikbayev East Kazakhstan Technical University', 'Восточно-Казахстанский технический университет имени Д. Серикбаева', 'Д. Серікбаев атындағы Шығыс Қазақстан техникалық университеті', 'EKTU', 'ВКТУ', 'ШҚТУ']),
  ('university', 'S. Amanzholov East Kazakhstan University', array['S. Amanzholov East Kazakhstan University', 'Восточно-Казахстанский университет имени С. Аманжолова', 'С. Аманжолов атындағы Шығыс Қазақстан университеті', 'EKU', 'ВКУ', 'ШҚУ']),
  ('university', 'Kazakh-American Free University', array['Kazakh-American Free University', 'Казахстанско-Американский свободный университет', 'Қазақстан-Американдық еркін университеті', 'KAFU', 'КАСУ', 'ҚАЕУ']),
  ('university', 'Khoja Akhmet Yassawi International Kazakh-Turkish University', array['Khoja Akhmet Yassawi International Kazakh-Turkish University', 'Международный казахско-турецкий университет имени Ходжи Ахмеда Ясави', 'Қожа Ахмет Ясауи атындағы Халықаралық қазақ-түрік университеті', 'AYU', 'МКТУ', 'ХҚТУ', 'Yasawi']),
  ('university', 'International University of Tourism and Hospitality', array['International University of Tourism and Hospitality', 'Международный университет туризма и гостеприимства', 'Халықаралық туризм және меймандостық университеті', 'IUTH', 'МУТГ']),
  ('university', 'Alikhan Bokeikhan University', array['Alikhan Bokeikhan University', 'Университет Алихана Бокейхана', 'Әлихан Бөкейхан университеті', 'ABU', 'АБУ']),
  ('university', 'Semey Medical University', array['Semey Medical University', 'Медицинский университет Семей', 'Семей медицина университеті', 'SMU', 'МУС', 'СМУ']),
  ('university', 'Shakarim University', array['Shakarim University', 'Университет имени Шакарима города Семей', 'Семей қаласының Шәкәрім атындағы университеті', 'Шакарим', 'Шәкәрім']),
  ('university', 'I. Zhansugurov Zhetysu University', array['I. Zhansugurov Zhetysu University', 'Жетысуский университет имени И. Жансугурова', 'І. Жансүгіров атындағы Жетісу университеті', 'ЖУ', 'Zhetysu']),
  ('university', 'O. Baikonurov Zhezkazgan University', array['O. Baikonurov Zhezkazgan University', 'Жезказганский университет имени О. Байконурова', 'Ө. Байқоңыров атындағы Жезқазған университеті', 'ЖезУ']),
  ('major', 'Computer Science', array['Computer Science', 'Компьютерные науки', 'Компьютерлік ғылымдар', 'CS', 'Информатика']),
  ('major', 'Information Systems', array['Information Systems', 'Информационные системы', 'Ақпараттық жүйелер', 'IS', 'ИС', 'АЖ']),
  ('major', 'Information Technology', array['Information Technology', 'Информационные технологии', 'Ақпараттық технологиялар', 'IT', 'ИТ', 'АТ']),
  ('major', 'Software Engineering', array['Software Engineering', 'Программная инженерия', 'Бағдарламалық инженерия', 'SE', 'Разработка ПО']),
  ('major', 'Data Science', array['Data Science', 'Наука о данных', 'Деректер ғылымы', 'DS', 'Анализ данных', 'Деректерді талдау']),
  ('major', 'Artificial Intelligence', array['Artificial Intelligence', 'Искусственный интеллект', 'Жасанды интеллект', 'AI', 'ИИ', 'ЖИ', 'Machine Learning']),
  ('major', 'Cybersecurity', array['Cybersecurity', 'Кибербезопасность', 'Киберқауіпсіздік', 'Information Security', 'Информационная безопасность', 'Ақпараттық қауіпсіздік']),
  ('major', 'Computer Engineering', array['Computer Engineering', 'Компьютерная инженерия', 'Компьютерлік инженерия', 'Вычислительная техника']),
  ('major', 'Robotics', array['Robotics', 'Робототехника']),
  ('major', 'Telecommunications', array['Telecommunications', 'Телекоммуникации', 'Телекоммуникациялар']),
  ('major', 'Automation and Control', array['Automation and Control', 'Автоматизация и управление', 'Автоматтандыру және басқару']),
  ('major', 'Electrical Engineering', array['Electrical Engineering', 'Электротехника', 'Электр техникасы']),
  ('major', 'Power Engineering', array['Power Engineering', 'Электроэнергетика', 'Электр энергетикасы']),
  ('major', 'Mechanical Engineering', array['Mechanical Engineering', 'Машиностроение', 'Машина жасау']),
  ('major', 'Civil Engineering', array['Civil Engineering', 'Строительство', 'Құрылыс']),
  ('major', 'Chemical Engineering', array['Chemical Engineering', 'Химическая инженерия', 'Химиялық инженерия']),
  ('major', 'Petroleum Engineering', array['Petroleum Engineering', 'Нефтегазовое дело', 'Мұнай-газ ісі', 'Oil and Gas']),
  ('major', 'Mining Engineering', array['Mining Engineering', 'Горное дело', 'Тау-кен ісі']),
  ('major', 'Metallurgy', array['Metallurgy', 'Металлургия']),
  ('major', 'Aerospace Engineering', array['Aerospace Engineering', 'Аэрокосмическая инженерия', 'Аэроғарыштық инженерия']),
  ('major', 'Environmental Engineering', array['Environmental Engineering', 'Экологическая инженерия', 'Экологиялық инженерия']),
  ('major', 'Transport Engineering', array['Transport Engineering', 'Транспортная техника', 'Көлік техникасы']),
  ('major', 'Business Administration', array['Business Administration', 'Деловое администрирование', 'Іскерлік әкімшілендіру', 'MBA', 'BBA', 'Управление бизнесом', 'Бизнесті басқару']),
  ('major', 'Management', array['Management', 'Менеджмент']),
  ('major', 'Economics', array['Economics', 'Экономика']),
  ('major', 'Finance', array['Finance', 'Финансы', 'Қаржы']),
  ('major', 'Accounting and Audit', array['Accounting and Audit', 'Учет и аудит', 'Есеп және аудит', 'Бухгалтерский учет', 'Бухгалтерлік есеп']),
  ('major', 'Marketing', array['Marketing', 'Маркетинг']),
  ('major', 'Logistics', array['Logistics', 'Логистика']),
  ('major', 'Business Analytics', array['Business Analytics', 'Бизнес-аналитика', 'Бизнес-талдау']),
  ('major', 'International Business', array['International Business', 'Международный бизнес', 'Халықаралық бизнес']),
  ('major', 'Tourism', array['Tourism', 'Туризм']),
  ('major', 'Hospitality Management', array['Hospitality Management', 'Гостиничный бизнес', 'Қонақ үй бизнесі']),
  ('major', 'Mathematics', array['Mathematics', 'Математика']),
  ('major', 'Applied Mathematics', array['Applied Mathematics', 'Прикладная математика', 'Қолданбалы математика']),
  ('major', 'Statistics', array['Statistics', 'Статистика']),
  ('major', 'Physics', array['Physics', 'Физика']),
  ('major', 'Chemistry', array['Chemistry', 'Химия']),
  ('major', 'Biology', array['Biology', 'Биология']),
  ('major', 'Biotechnology', array['Biotechnology', 'Биотехнология']),
  ('major', 'Ecology', array['Ecology', 'Экология']),
  ('major', 'Geography', array['Geography', 'География']),
  ('major', 'Geology', array['Geology', 'Геология']),
  ('major', 'Agronomy', array['Agronomy', 'Агрономия']),
  ('major', 'Veterinary Medicine', array['Veterinary Medicine', 'Ветеринария']),
  ('major', 'General Medicine', array['General Medicine', 'Общая медицина', 'Жалпы медицина', 'Лечебное дело']),
  ('major', 'Dentistry', array['Dentistry', 'Стоматология']),
  ('major', 'Nursing', array['Nursing', 'Сестринское дело', 'Мейіргер ісі']),
  ('major', 'Pharmacy', array['Pharmacy', 'Фармация']),
  ('major', 'Public Health', array['Public Health', 'Общественное здравоохранение', 'Қоғамдық денсаулық сақтау']),
  ('major', 'Pediatrics', array['Pediatrics', 'Педиатрия']),
  ('major', 'Pedagogy and Psychology', array['Pedagogy and Psychology', 'Педагогика и психология', 'Педагогика және психология']),
  ('major', 'Primary Education', array['Primary Education', 'Начальное образование', 'Бастауыш білім беру']),
  ('major', 'Preschool Education', array['Preschool Education', 'Дошкольное образование', 'Мектепке дейінгі білім беру']),
  ('major', 'Special Education', array['Special Education', 'Специальная педагогика', 'Арнайы педагогика']),
  ('major', 'Foreign Language Education', array['Foreign Language Education', 'Преподавание иностранных языков', 'Шет тілдерін оқыту']),
  ('major', 'Physical Education and Sports', array['Physical Education and Sports', 'Физическая культура и спорт', 'Дене шынықтыру және спорт']),
  ('major', 'History', array['History', 'История', 'Тарих']),
  ('major', 'Philosophy', array['Philosophy', 'Философия']),
  ('major', 'Philology', array['Philology', 'Филология']),
  ('major', 'Linguistics', array['Linguistics', 'Лингвистика', 'Тіл білімі']),
  ('major', 'Translation Studies', array['Translation Studies', 'Переводческое дело', 'Аударма ісі']),
  ('major', 'Kazakh Language and Literature', array['Kazakh Language and Literature', 'Казахский язык и литература', 'Қазақ тілі мен әдебиеті']),
  ('major', 'Psychology', array['Psychology', 'Психология']),
  ('major', 'Sociology', array['Sociology', 'Социология', 'Әлеуметтану']),
  ('major', 'Political Science', array['Political Science', 'Политология', 'Саясаттану']),
  ('major', 'International Relations', array['International Relations', 'Международные отношения', 'Халықаралық қатынастар', 'IR', 'МО', 'ХҚ']),
  ('major', 'Journalism', array['Journalism', 'Журналистика']),
  ('major', 'Social Work', array['Social Work', 'Социальная работа', 'Әлеуметтік жұмыс']),
  ('major', 'Public Administration', array['Public Administration', 'Государственное управление', 'Мемлекеттік басқару']),
  ('major', 'Law', array['Law', 'Юриспруденция', 'Құқықтану', 'Право', 'Құқық']),
  ('major', 'International Law', array['International Law', 'Международное право', 'Халықаралық құқық']),
  ('major', 'Architecture', array['Architecture', 'Архитектура', 'Сәулет']),
  ('major', 'Graphic Design', array['Graphic Design', 'Графический дизайн', 'Графикалық дизайн']),
  ('major', 'Interior Design', array['Interior Design', 'Дизайн интерьера', 'Интерьер дизайны']),
  ('major', 'Fashion Design', array['Fashion Design', 'Дизайн одежды', 'Киім дизайны']),
  ('major', 'Fine Arts', array['Fine Arts', 'Изобразительное искусство', 'Бейнелеу өнері']),
  ('major', 'Music', array['Music', 'Музыка']),
  ('major', 'Film and Television', array['Film and Television', 'Кино и телевидение', 'Кино және теледидар']),
  ('major', 'Acting', array['Acting', 'Актерское искусство', 'Актерлік өнер']),
  ('skill', 'Programming', array['Programming', 'Программирование', 'Бағдарламалау']),
  ('skill', 'Mathematics', array['Mathematics', 'Math', 'Математика']),
  ('skill', 'English', array['English', 'English language', 'Английский', 'Английский язык', 'Ағылшын', 'Ағылшын тілі']),
  ('skill', 'Russian', array['Russian', 'Russian language', 'Русский', 'Русский язык', 'Орыс тілі']),
  ('skill', 'Kazakh', array['Kazakh', 'Kazakh language', 'Казахский', 'Казахский язык', 'Қазақ тілі']),
  ('skill', 'Python', array['Python', 'Питон']),
  ('skill', 'JavaScript', array['JavaScript', 'JS', 'Джаваскрипт']),
  ('skill', 'Java', array['Java', 'Джава']),
  ('skill', 'TypeScript', array['TypeScript', 'TS']),
  ('skill', 'Computer Science', array['Computer Science', 'Информатика', 'Компьютерные науки', 'Информатика пәні']),
  ('skill', 'Graphic Design', array['Graphic Design', 'Графический дизайн', 'Графикалық дизайн']),
  ('skill', 'Web Development', array['Web Development', 'Веб-разработка', 'Веб-әзірлеу']),
  ('skill', 'Physics', array['Physics', 'Физика']),
  ('skill', 'Chemistry', array['Chemistry', 'Химия']),
  ('skill', 'Biology', array['Biology', 'Биология']),
  ('skill', 'Photography', array['Photography', 'Фотография', 'Фотосурет']),
  ('skill', 'Chess', array['Chess', 'Шахматы', 'Шахмат']),
  ('skill', 'Drawing', array['Drawing', 'Рисование', 'Сурет салу']),
  ('skill', 'Design', array['Design', 'Дизайн']),
  ('skill', 'Data Analysis', array['Data Analysis', 'Анализ данных', 'Деректерді талдау']),
  ('skill', 'Public Speaking', array['Public Speaking', 'Ораторское искусство', 'Шешендік өнер']),
  ('skill', 'Guitar', array['Guitar', 'Гитара']),
  ('skill', 'Music', array['Music', 'Музыка']),
  ('skill', 'Football', array['Football', 'Футбол']),
  ('meetup', 'Study', array['Study', 'Учёба', 'Оқу']),
  ('meetup', 'Sports', array['Sports', 'Спорт']),
  ('meetup', 'Arts', array['Arts', 'Искусство', 'Өнер']),
  ('meetup', 'Tech', array['Tech', 'Технологии', 'Технологиялар']),
  ('meetup', 'Culture', array['Culture', 'Культура', 'Мәдениет']),
  ('meetup', 'Social', array['Social', 'Общение', 'Қарым-қатынас']),
  ('meetup', 'Online', array['Online', 'Онлайн']),
  ('meetup', 'In person', array['In person', 'Очно', 'Офлайн'])
) as groups(kind, canonical, labels) cross join lateral unnest(labels) as alias
on conflict do nothing;

create function skillo_search.canonical(p_kind text, value text) returns text
language sql stable set search_path = '' as $$
  select coalesce(
    (select a.canonical from skillo_search.aliases a where a.kind=p_kind and a.canonical=skillo_search.norm(value) limit 1),
    (select min(a.canonical) from skillo_search.aliases a where a.kind=p_kind and a.alias=skillo_search.norm(value) having count(distinct a.canonical)=1),
    skillo_search.norm(value))
$$;

-- One insertion, deletion, substitution or adjacent transposition, for words
-- of at least four characters. No fuzzy comparisons of technical punctuation.
create function skillo_search.one_edit(a text,b text) returns boolean
language plpgsql immutable set search_path = '' as $$
declare i integer := 1; la integer := char_length(a); lb integer := char_length(b);
begin
  if la < 4 or lb < 4 or abs(la-lb)>1 or la>80 or lb>80
      or a !~ '^[[:alnum:]а-яёәғқңөұүһі]+$' or b !~ '^[[:alnum:]а-яёәғқңөұүһі]+$' then return false; end if;
  while i<=least(la,lb) and substr(a,i,1)=substr(b,i,1) loop i:=i+1; end loop;
  if la=lb then
    return substr(a,i+1)=substr(b,i+1) or
      (substr(a,i,1)=substr(b,i+1,1) and substr(a,i+1,1)=substr(b,i,1) and substr(a,i+2)=substr(b,i+2));
  elsif la>lb then return substr(a,i+1)=substr(b,i);
  else return substr(a,i)=substr(b,i+1); end if;
end;
$$;

create function skillo_search.raw_rank(value text, q text, fuzzy boolean default true) returns integer
language sql immutable set search_path = '' as $$
  select case when q='' or value='' then 0
    when value=q then 100
    when char_length(q)=1 then 0
    when starts_with(value,q) then 80
    when strpos(value,q)>0 then 60
    when fuzzy and char_length(q)>=4 and exists (
      select 1 from regexp_split_to_table(value, '[^[:alnum:]а-яёәғқңөұүһі+#.]+') word
      where skillo_search.one_edit(word,q)) then 40 else 0 end
$$;

create function skillo_search.label_rank(value text, q text, p_kind text) returns integer
language sql stable set search_path = '' as $$
  select case when p_kind not in ('university','major','skill','meetup')
    then skillo_search.raw_rank(skillo_search.norm(value),q,p_kind<>'literal') else (
  with keys as (select skillo_search.canonical(p_kind,value) as key,
    p_kind<>'literal' and not exists (select 1 from skillo_search.aliases a where a.kind=p_kind and a.alias=q
      and a.canonical<>skillo_search.canonical(p_kind,value)) as fuzzy)
  select greatest(skillo_search.raw_rank(skillo_search.norm(value),q,keys.fuzzy),
    coalesce((select max(skillo_search.raw_rank(a.alias,q,keys.fuzzy)-5) from skillo_search.aliases a
      where a.kind=p_kind and a.canonical=keys.key),0)) from keys) end
$$;

create function skillo_search.field_rank(fields text[], kinds text[], q text) returns integer
language plpgsql stable set search_path = '' as $$
declare direct integer; mixed integer;
begin
  if q='' then return 0; end if;
  select coalesce(max(skillo_search.label_rank(f.value,q,f.kind)),0) into direct
    from unnest(fields,kinds) f(value,kind);
  if direct>=60 or strpos(q,' ')=0 then return direct; end if;
  select min(best.rank) into mixed from unnest(string_to_array(q,' ')) term
    cross join lateral (select coalesce(max(skillo_search.label_rank(f.value,term,f.kind)),0) rank
      from unnest(fields,kinds) f(value,kind)) best;
  return greatest(direct,coalesce(mixed,0)-10);
end;
$$;

-- Literal wildcard escaping, including backslash, percent and underscore.
create function skillo_search.pattern(value text) returns text
language sql immutable set search_path = '' as $$
  select '%'||replace(replace(replace(value,chr(92),chr(92)||chr(92)),'%',chr(92)||'%'),'_',chr(92)||'_')||'%'
$$;
create function skillo_search.patterns(q text) returns text[]
language sql stable set search_path = '' as $$
  with terms as (select q as term union select unnest(string_to_array(q,' '))),
  groups as (select distinct a.kind,a.canonical from skillo_search.aliases a join terms t on skillo_search.raw_rank(a.alias,t.term)>0),
  variants as (select term as value from terms union select a.alias from skillo_search.aliases a join groups g using(kind,canonical))
  select coalesce(array_agg(skillo_search.pattern(value)),array[]::text[]) from variants where value<>''
$$;
create function skillo_search.fuzzy_terms(q text) returns text[]
language sql immutable set search_path = '' as $$
  select coalesce(array_agg(term),array[]::text[]) from unnest(string_to_array(q,' ')) term where term ~ '^[[:alnum:]а-яёәғқңөұүһі]{4,80}$'
$$;

-- Trigram candidate indexes use the existing extension's actual schema. This
-- works on hosted projects with pg_trgm already installed in another schema.
create function skillo_search.profile_doc(n text,u text,m text,d text,b text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select skillo_search.norm(coalesce(n,'')||' '||coalesce(u,'')||' '||coalesce(m,'')||' '||coalesce(d,'')||' '||coalesce(b,''))
$$;
create function skillo_search.meetup_doc(t text,s text,d text,c text,f text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select skillo_search.norm(t||' '||s||' '||d||' '||c||' '||replace(f,'_',' '))
$$;
do $migration$
declare ext_schema text;
begin
  select n.nspname into strict ext_schema from pg_catalog.pg_extension e join pg_catalog.pg_namespace n on n.oid=e.extnamespace where e.extname='pg_trgm';
  execute format('create index search_profiles_text on public.profiles using gin (skillo_search.profile_doc(full_name,university,academic_major,degree,bio) %I.gin_trgm_ops) where setup_complete', ext_schema);
  execute format('create index search_profile_names on public.profiles using gin (skillo_search.norm(full_name) %I.gin_trgm_ops)', ext_schema);
  execute format('create index search_tags_text on public.profile_tags using gin (skillo_search.norm(label) %I.gin_trgm_ops)', ext_schema);
  execute format('create index search_meetups_text on public.meetups using gin (skillo_search.meetup_doc(title,topic,description,category,meeting_format) %I.gin_trgm_ops)', ext_schema);
  -- Keep the two candidate predicates separate so PostgreSQL can inline
  -- them even when the indexed normalization expression is expensive.
  execute format($ddl$create function skillo_search.fuzzy_candidate(doc text, fuzzy text[]) returns boolean
    language sql stable as $body$ select doc operator(%I.%%>) any(fuzzy) $body$$ddl$, ext_schema);
  execute format($ddl$create function skillo_search.needs_broad(fuzzy text[]) returns boolean
    language sql stable set search_path='' as $body$ select exists(select 1 from unnest(fuzzy) term where cardinality(%I.show_trgm(term))<2) $body$$ddl$, ext_schema);
end;
$migration$;
create index search_tags_normalized on public.profile_tags (skillo_search.norm(label),kind,profile_id);

create function skillo_search.check_request(p_query text,p_filters jsonb,p_limit integer,p_offset integer) returns text
language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'search_forbidden' using errcode='42501'; end if;
  if p_query is null or char_length(p_query)>120 or char_length(skillo_search.norm(p_query))>120
    or p_filters is null or jsonb_typeof(p_filters)<>'object' or octet_length(p_filters::text)>4000
    or p_limit is null or p_limit not between 1 and 40 or p_offset is null or p_offset not between 0 and 10000
    then raise exception 'search_invalid' using errcode='22023'; end if;
  return skillo_search.norm(p_query);
end;
$$;

-- Same set normalization and formula as discoverMatching.ts. Skills here use
-- the existing exact label matching rule (search aliases do not change scores).
create function skillo_search.norm_set(values_ text[]) returns text[]
language sql immutable set search_path = '' as $$
  select coalesce(array_agg(distinct skillo_search.norm(value)) filter(where skillo_search.norm(value)<>''),'{}') from unnest(values_) value
$$;
create function skillo_search.jaccard(a text[],b text[]) returns numeric
language sql immutable set search_path = '' as $$
  select coalesce((select count(*) from unnest(a) x where x=any(b))::numeric /
    nullif((select count(distinct x) from unnest(a||b) x),0),0)
$$;
create function skillo_search.score(my_teach text[],my_learn text[],my_interests text[],my_days text[],my_format text,my_university text,
  teach text[],learn text[],interests text[],days text[],fmt text,university text) returns integer
language sql stable set search_path = '' as $$
  select round(25*((skillo_search.norm_set(my_learn)&&skillo_search.norm_set(teach))::int +
      (skillo_search.norm_set(my_teach)&&skillo_search.norm_set(learn))::int)
    + 15*skillo_search.jaccard(skillo_search.norm_set(my_interests),skillo_search.norm_set(interests))
    + 15*skillo_search.jaccard(skillo_search.norm_set(my_days),skillo_search.norm_set(days))
    + case when my_format in ('online','in_person','both') and fmt in ('online','in_person','both') and (my_format=fmt or my_format='both' or fmt='both') then 10 else 0 end
    + case when skillo_search.canonical('university',my_university)<>'' and skillo_search.canonical('university',my_university)=skillo_search.canonical('university',university) then 10 else 0 end)::integer
$$;

create function skillo_search.has_skill(labels text[], key text) returns boolean
language sql stable set search_path = '' as $$
  select exists(select 1 from unnest(labels) label where skillo_search.canonical('skill',label)=key)
$$;
create function skillo_search.skill_filter(label text, q text) returns boolean
language sql stable set search_path='' as $$
  select case when exists (select 1 from skillo_search.aliases where kind='skill' and alias=skillo_search.norm(q))
    then skillo_search.canonical('skill',label)=skillo_search.canonical('skill',q)
    else skillo_search.label_rank(label,skillo_search.norm(q),'skill')>=55 end
$$;
create function skillo_search.topic_matches(topic text,key text) returns boolean
language sql stable set search_path = '' as $$
  select skillo_search.canonical('skill',topic)=key or exists (
    select 1 from (select key as label union select alias from skillo_search.aliases where kind='skill' and canonical=key) aliases
    where strpos(' '||regexp_replace(skillo_search.norm(topic),'[^[:alnum:]а-яёәғқңөұүһі+#.]+',' ','g')||' ', ' '||btrim(regexp_replace(label,'[^[:alnum:]а-яёәғқңөұүһі+#.]+',' ','g'))||' ')>0)
$$;

create function public.search_skillo_students(p_query text,p_filters jsonb default '{}',p_limit integer default 20,p_offset integer default 0)
returns jsonb language plpgsql stable security definer set search_path = '' set pg_trgm.word_similarity_threshold='0.05' as $$
declare q text:=skillo_search.check_request(p_query,p_filters,p_limit,p_offset);
  actor uuid:=auth.uid(); patterns text[]:=skillo_search.patterns(q); fuzzy text[]:=skillo_search.fuzzy_terms(q);
  skill text:=skillo_search.canonical('skill',p_filters->>'skill'); result jsonb;
  -- Non-Latin typo candidates use the exact one-edit check regardless of database collation.
  broad boolean:=skillo_search.needs_broad(fuzzy);
begin
  if q='' and skill='' then return jsonb_build_object('total',0,'items','[]'::jsonb); end if;
  with skill_labels as (select skill as label where skill<>'' union select alias from skillo_search.aliases where kind='skill' and canonical=skill),
  candidates as (
    select p.id from public.profiles p where p.setup_complete and q<>'' and
      (broad or (skillo_search.profile_doc(p.full_name,p.university,p.academic_major,p.degree,p.bio) like any(patterns) or skillo_search.fuzzy_candidate(skillo_search.profile_doc(p.full_name,p.university,p.academic_major,p.degree,p.bio),fuzzy)))
    union
    select t.profile_id from public.profile_tags t where q<>'' and (skillo_search.norm(t.label) like any(patterns) or skillo_search.fuzzy_candidate(skillo_search.norm(t.label),fuzzy))
    union
    select t.profile_id from skill_labels l join public.profile_tags t on skillo_search.norm(t.label)=l.label where t.kind in ('teach','learn')
  ), profiles as (
    select p.id,p.full_name,case when p.avatar_url ~ ('^'||p.id::text||'/[a-f0-9-]+[.](jpg|png|webp)$') then p.avatar_url end avatar_path,
      p.university,p.degree,p.degree_level,p.academic_major,p.study_year,p.bio,p.available_days,p.meeting_format,
      coalesce(tags.teach,'{}') skills_to_teach, coalesce(tags.learn,'{}') skills_to_learn, coalesce(tags.interests,'{}') interests
    from public.profiles p join candidates c on c.id=p.id
    cross join lateral (select array_agg(label order by position,label_key) filter(where kind='teach') teach,
      array_agg(label order by position,label_key) filter(where kind='learn') learn,
      array_agg(label order by position,label_key) filter(where kind='interest') interests from public.profile_tags where profile_id=p.id) tags
    where p.setup_complete and p.id<>actor
      and (coalesce(p_filters->>'format','')='' or p.meeting_format in (p_filters->>'format','both'))
      and p.available_days @> array(select jsonb_array_elements_text(coalesce(p_filters->'days','[]'::jsonb)))
      and (coalesce(p_filters->>'university','')='' or skillo_search.label_rank(p.university,skillo_search.norm(p_filters->>'university'),'university')>=55)
      and (coalesce(p_filters->>'major','')='' or skillo_search.label_rank(coalesce(nullif(p.academic_major,''),p.degree),skillo_search.norm(p_filters->>'major'),'major')>=55)
  ), me as (
    select p.university,p.meeting_format,p.available_days,
      array(select label from public.profile_tags where profile_id=actor and kind='teach') teach,
      array(select label from public.profile_tags where profile_id=actor and kind='learn') learn,
      array(select label from public.profile_tags where profile_id=actor and kind='interest') interests
    from public.profiles p where p.id=actor
  ), ranked as (
    select p.*, skillo_search.field_rank(array[p.full_name,p.university,p.academic_major,p.degree,p.bio]||p.skills_to_teach||p.skills_to_learn||p.interests,
      array['','university','major','major','literal']||array_fill('skill'::text,array[cardinality(p.skills_to_teach)+cardinality(p.skills_to_learn)+cardinality(p.interests)]),q) relevance,
      skillo_search.score(me.teach,me.learn,me.interests,me.available_days,me.meeting_format,me.university,
        p.skills_to_teach,p.skills_to_learn,p.interests,p.available_days,p.meeting_format,p.university) compatibility
    from profiles p left join me on true
    where (coalesce(p_filters->>'teach','')='' or exists (select 1 from unnest(p.skills_to_teach) label where skillo_search.skill_filter(label,p_filters->>'teach')))
      and (coalesce(p_filters->>'learn','')='' or exists (select 1 from unnest(p.skills_to_learn) label where skillo_search.skill_filter(label,p_filters->>'learn')))
      and (skill='' or case p_filters->>'direction' when 'teach' then skillo_search.has_skill(p.skills_to_teach,skill) when 'learn' then skillo_search.has_skill(p.skills_to_learn,skill) else skillo_search.has_skill(p.skills_to_teach,skill) or skillo_search.has_skill(p.skills_to_learn,skill) end)
  ), filtered as materialized (
    select * from ranked where (q='' or relevance>0) and compatibility>=coalesce((p_filters->>'minimum')::integer,0)
  ), page as (select * from filtered order by relevance desc,compatibility desc,id limit p_limit offset p_offset)
  select jsonb_build_object('total',(select count(*) from filtered),'items',coalesce(jsonb_agg(to_jsonb(page) order by relevance desc,compatibility desc,id),'[]')) into result from page;
  return result;
end;
$$;

create function public.search_skillo_skills(p_query text,p_filters jsonb default '{}',p_limit integer default 20,p_offset integer default 0)
returns jsonb language plpgsql stable security definer set search_path = '' set pg_trgm.word_similarity_threshold='0.05' as $$
declare q text:=skillo_search.check_request(p_query,p_filters,p_limit,p_offset); actor uuid:=auth.uid(); result jsonb;
  patterns text[]:=skillo_search.patterns(q); fuzzy text[]:=skillo_search.fuzzy_terms(q);
  broad boolean:=skillo_search.needs_broad(fuzzy);
begin
  if q='' then return jsonb_build_object('total',0,'items','[]'::jsonb); end if;
  with matches as (
    select distinct skillo_search.canonical('skill',t.label) key
    from public.profile_tags t join public.profiles p on p.id=t.profile_id
    where p.setup_complete and p.id<>actor and t.kind in ('teach','learn')
      and (broad or (skillo_search.norm(t.label) like any(patterns) or skillo_search.fuzzy_candidate(skillo_search.norm(t.label),fuzzy)))
      and skillo_search.label_rank(t.label,q,'skill')>0
  ), labels as (
    select key,key as label from matches union
    select m.key,a.alias from matches m join skillo_search.aliases a on a.kind='skill' and a.canonical=m.key
  ), tags as materialized (
    select l.key,t.label,t.kind,t.profile_id
    from labels l join public.profile_tags t on skillo_search.norm(t.label)=l.label
    join public.profiles p on p.id=t.profile_id
    where p.setup_complete and p.id<>actor and t.kind in ('teach','learn') and skillo_search.canonical('skill',t.label)=l.key
  ), grouped as (
    select t.key,min(t.label collate "C") label,count(distinct t.profile_id) filter(where kind='teach') teaching,
      count(distinct t.profile_id) filter(where kind='learn') learning,count(distinct t.profile_id) students,
      max(skillo_search.label_rank(t.label,q,'skill')) relevance
    from tags t group by t.key
  ), filtered as materialized (
    select g.*,exists(select 1 from public.meetups m where m.cancelled_at is null and m.starts_at>now() and skillo_search.topic_matches(m.topic,g.key)) upcoming
    from grouped g where (not coalesce((p_filters->>'teaching')::boolean,false) or g.teaching>0)
      and (not coalesce((p_filters->>'learning')::boolean,false) or g.learning>0)
  ), selected as materialized (select * from filtered where not coalesce((p_filters->>'upcoming')::boolean,false) or upcoming),
  page as (select * from selected order by relevance desc,students desc,key collate "C" limit p_limit offset p_offset)
  select jsonb_build_object('total',(select count(*) from selected),'items',coalesce(jsonb_agg(to_jsonb(page)||jsonb_build_object('previews',
    (select coalesce(jsonb_agg(jsonb_build_object('id',preview.id,'name',preview.full_name) order by preview.id),'[]')
      from (select distinct p.id,p.full_name from tags t join public.profiles p on p.id=t.profile_id where t.key=page.key order by p.id limit 3) preview))
    order by relevance desc,students desc,key collate "C"),'[]')) into result from page;
  return result;
end;
$$;

create function public.search_skillo_meetups(p_query text,p_filters jsonb default '{}',p_limit integer default 20,p_offset integer default 0)
returns jsonb language plpgsql stable security definer set search_path = '' set pg_trgm.word_similarity_threshold='0.05' as $$
declare q text:=skillo_search.check_request(p_query,p_filters,p_limit,p_offset); actor uuid:=auth.uid(); result jsonb;
  patterns text[]:=skillo_search.patterns(q); fuzzy text[]:=skillo_search.fuzzy_terms(q); skill text:=skillo_search.canonical('skill',p_filters->>'skill');
  broad boolean:=skillo_search.needs_broad(fuzzy);
begin
  if q='' and skill='' then return jsonb_build_object('total',0,'items','[]'::jsonb); end if;
  with candidates as (
    select m.id from public.meetups m where (q='' and m.cancelled_at is null and m.starts_at>now() and skillo_search.topic_matches(m.topic,skill)) or (q<>'' and (broad or (skillo_search.meetup_doc(m.title,m.topic,m.description,m.category,m.meeting_format) like any(patterns) or skillo_search.fuzzy_candidate(skillo_search.meetup_doc(m.title,m.topic,m.description,m.category,m.meeting_format),fuzzy))))
    union select m.id from public.meetups m join public.profiles p on p.id=m.organizer_id
    where q<>'' and (skillo_search.norm(p.full_name) like any(patterns) or skillo_search.fuzzy_candidate(skillo_search.norm(p.full_name),fuzzy))
  ), ranked as (
    select m.id,m.title,m.topic,m.description,m.category,m.starts_at,m.duration_minutes,m.meeting_format,m.capacity,m.cancelled_at,m.revision,m.participant_version,
      m.organizer_id,p.full_name organizer_name,case when p.setup_complete and p.avatar_url ~ ('^'||p.id::text||'/[a-f0-9-]+[.](jpg|png|webp)$') then p.avatar_url end organizer_avatar_path,
      members.total participant_count,members.own joined,
      skillo_search.field_rank(array[m.title,m.topic,m.description,m.category,replace(m.meeting_format,'_',' '),p.full_name],array['','skill','literal','meetup','meetup',''],q) relevance,
      case when m.cancelled_at is not null then 3 when m.starts_at>now() then 0 when m.starts_at+m.duration_minutes*interval '1 minute'>now() then 1 else 2 end status_order
    from public.meetups m join candidates c on c.id=m.id join public.profiles p on p.id=m.organizer_id
    cross join lateral (select count(*) total,coalesce(bool_or(mp.profile_id=actor),false) own from public.meetup_participants mp where mp.meetup_id=m.id) members
    where (members.own or (m.cancelled_at is null and m.starts_at+m.duration_minutes*interval '1 minute'>now()))
      and (skill='' or (m.cancelled_at is null and m.starts_at>now() and skillo_search.topic_matches(m.topic,skill)))
      and (coalesce(p_filters->>'category','')='' or m.category=p_filters->>'category')
      and (coalesce(p_filters->>'format','')='' or m.meeting_format=p_filters->>'format')
      and (not coalesce((p_filters->>'capacity')::boolean,false) or (m.cancelled_at is null and m.starts_at>now() and members.total<m.capacity))
      and (nullif(p_filters->>'from','') is null or m.starts_at>=(p_filters->>'from')::timestamptz)
      and (nullif(p_filters->>'until','') is null or m.starts_at<(p_filters->>'until')::timestamptz)
  ), filtered as materialized (select * from ranked where q='' or relevance>0),
  page as (select * from filtered order by relevance desc,status_order,starts_at,id limit p_limit offset p_offset)
  select jsonb_build_object('total',(select count(*) from filtered),'items',coalesce(jsonb_agg(to_jsonb(page)-'status_order' order by relevance desc,status_order,starts_at,id),'[]')) into result from page;
  return result;
end;
$$;

revoke all on all functions in schema skillo_search from public,anon,authenticated;
-- Owner-authorized profile/tag writes maintain expression indexes in the
-- caller's role. Grant only the pure text transforms needed by those indexes.
-- The alias table and every catalog/ranking helper remain inaccessible.
grant usage on schema skillo_search to authenticated;
grant execute on function skillo_search.norm(text), skillo_search.profile_doc(text,text,text,text,text) to authenticated;
revoke all on function public.search_skillo_students(text,jsonb,integer,integer), public.search_skillo_skills(text,jsonb,integer,integer), public.search_skillo_meetups(text,jsonb,integer,integer) from public,anon,authenticated;
grant execute on function public.search_skillo_students(text,jsonb,integer,integer), public.search_skillo_skills(text,jsonb,integer,integer), public.search_skillo_meetups(text,jsonb,integer,integer) to authenticated;
notify pgrst,'reload schema';
commit;
