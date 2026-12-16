import type { Language } from '@/types';

/** Localize fixed display labels and seeded demo copy, without changing stored values. */
const content: Record<string, readonly [string, string]> = {
  "Close": [
    "Закрыть",
    "Жабу"
  ],
  "Notifications": [
    "Уведомления",
    "Хабарландырулар"
  ],
  "Account menu": [
    "Меню аккаунта",
    "Аккаунт мәзірі"
  ],
  "Close menu": [
    "Закрыть меню",
    "Мәзірді жабу"
  ],
  "Open menu": [
    "Открыть меню",
    "Мәзірді ашу"
  ],
  "All students": [
    "Все студенты",
    "Барлық студенттер"
  ],
  "Shared interests": [
    "Общие интересы",
    "Ортақ қызығушылықтар"
  ],
  "Skill match": [
    "Совпадение навыков",
    "Дағды сәйкестігі"
  ],
  "Search by name, skill or interest...": [
    "Поиск по имени, навыку или интересу...",
    "Аты, дағдысы немесе қызығушылығы бойынша іздеу..."
  ],
  "Try a different search or add more interests to your profile.": [
    "Попробуй другой запрос или добавь интересы в профиль.",
    "Басқа сұрауды көр немесе профильге қызығушылық қос."
  ],
  "Year": [
    "Курс",
    "Курс"
  ],
  "Free together": [
    "Общие свободные дни",
    "Ортақ бос күндер"
  ],
  "going": [
    "участников",
    "қатысушы"
  ],
  "attendees": [
    "участников",
    "қатысушы"
  ],
  "Awaiting reply": [
    "Ожидает ответа",
    "Жауап күтілуде"
  ],
  "Remove friend": [
    "Удалить из друзей",
    "Достардан алып тастау"
  ],
  "Back": [
    "Назад",
    "Артқа"
  ],
  "Pick a conversation from the left to continue chatting.": [
    "Выбери диалог слева, чтобы продолжить общение.",
    "Сөйлесуді жалғастыру үшін сол жақтан диалог таңда."
  ],
  "Student": [
    "Студент",
    "Студент"
  ],
  "Full": [
    "Мест нет",
    "Орын жоқ"
  ],
  "Attendees": [
    "Участники",
    "Қатысушылар"
  ],
  "Please fill in the name, date, time and location.": [
    "Заполни название, дату, время и место.",
    "Атауды, күнді, уақытты және орынды толтыр."
  ],
  "Weekly study jam": [
    "Еженедельная учебная встреча",
    "Апталық оқу кездесуі"
  ],
  "What will happen at your meetup?": [
    "Что будет на встрече?",
    "Кездесуде не болады?"
  ],
  "Dec 30, 2026": [
    "30 дек. 2026",
    "2026 ж. 30 жел."
  ],
  "6:00 PM": [
    "18:00",
    "18:00"
  ],
  "Library, Room 204": [
    "Библиотека, аудитория 204",
    "Кітапхана, 204-аудитория"
  ],
  "Creating as": [
    "Создаётся от имени",
    "Ұйымдастырушы"
  ],
  "Demo data only — meetups are not persisted yet.": [
    "Только демонстрационные данные — встречи пока не сохраняются.",
    "Тек демонстрациялық деректер — кездесулер әзірге сақталмайды."
  ],
  "Please fill in your name, university and degree.": [
    "Заполни имя, университет и специальность.",
    "Аты-жөніңді, университетіңді және мамандығыңды толтыр."
  ],
  "A friendly photo helps other students recognize you.": [
    "Фото помогает другим студентам узнать тебя.",
    "Сурет басқа студенттерге сені тануға көмектеседі."
  ],
  "A friendly photo helps other students recognize you. You can change it anytime.": [
    "Фото помогает другим студентам узнать тебя. Его можно изменить в любое время.",
    "Сурет басқа студенттерге сені тануға көмектеседі. Оны кез келген уақытта өзгерте аласың."
  ],
  "Chess, Hiking": [
    "Шахматы, походы",
    "Шахмат, жаяу серуен"
  ],
  "English, Guitar": [
    "Английский, гитара",
    "Ағылшын тілі, гитара"
  ],
  "Step 2 of 2": [
    "Шаг 2 из 2",
    "2-қадам (2 қадамның)"
  ],
  "Basics": [
    "Основная информация",
    "Негізгі ақпарат"
  ],
  "Profile": [
    "Профиль",
    "Профиль"
  ],
  "Interests & skills": [
    "Интересы и навыки",
    "Қызығушылықтар мен дағдылар"
  ],
  "Chess, Hiking, Music...": [
    "Шахматы, походы, музыка...",
    "Шахмат, жаяу серуен, музыка..."
  ],
  "English, Guitar...": [
    "Английский, гитара...",
    "Ағылшын тілі, гитара..."
  ],
  "Preferences": [
    "Предпочтения",
    "Қалаулар"
  ],
  "Remove": [
    "Удалить",
    "Жою"
  ],
  "This preview saves changes in memory only. Profile data will be stored securely in Supabase once the backend is connected.": [
    "В демоверсии изменения хранятся только в памяти. Данные профиля будут сохраняться в Supabase после подключения сервера.",
    "Бұл нұсқада өзгерістер тек жадта сақталады. Сервер қосылғанда профиль деректері Supabase-те сақталады."
  ],
  "Please fill in the skill, milestone and target date.": [
    "Заполни навык, этап и срок достижения.",
    "Дағдыны, келесі қадамды және мерзімді толтыр."
  ],
  "Target": [
    "Срок",
    "Мерзім"
  ],
  "with": [
    "с",
    "серіктес:"
  ],
  "skill exchange": [
    "Обмен навыками",
    "Дағды алмасу"
  ],
  "meetup": [
    "Встреча",
    "Кездесу"
  ],
  "goal": [
    "Цель",
    "Мақсат"
  ],
  "IELTS preparation": [
    "Подготовка к IELTS",
    "IELTS-ке дайындық"
  ],
  "Pass a mock speaking test": [
    "Пройти пробный экзамен по говорению",
    "Сөйлеу бойынша сынақ емтиханынан өту"
  ],
  "Mar 2027": [
    "март 2027",
    "2027 ж. наурыз"
  ],
  "Starting progress (%)": [
    "Начальный прогресс (%)",
    "Бастапқы ілгерілеу (%)"
  ],
  "Nothing earned yet — join a meetup or complete your profile to start.": [
    "Пока нет достижений — присоединись к встрече или заполни профиль.",
    "Әзірге жетістік жоқ — кездесуге қатыс немесе профиліңді толтыр."
  ],
  "Weekly digest and important updates": [
    "Еженедельная подборка и важные обновления",
    "Апталық шолу және маңызды жаңалықтар"
  ],
  "New messages, requests and meetup reminders": [
    "Новые сообщения, запросы и напоминания о встречах",
    "Жаңа хабарламалар, сұраулар және кездесу еске салғыштары"
  ],
  "Privacy": [
    "Конфиденциальность",
    "Құпиялылық"
  ],
  "Other students can find you through matching": [
    "Другие студенты могут найти тебя через рекомендации",
    "Басқа студенттер сені ұсыныстар арқылы таба алады"
  ],
  "Password change will be available once the backend is connected.": [
    "Смена пароля станет доступна после подключения сервера.",
    "Сервер қосылғаннан кейін құпиясөзді өзгерту қолжетімді болады."
  ],
  "Please fill in the name and university.": [
    "Заполни имя и университет.",
    "Аты-жөні мен университетті толтыр."
  ],
  "Please give the meetup a name.": [
    "Укажи название встречи.",
    "Кездесу атауын енгіз."
  ],
  "Delete user": [
    "Удалить пользователя",
    "Пайдаланушыны жою"
  ],
  "Delete meetup": [
    "Удалить встречу",
    "Кездесуді жою"
  ],
  "New category name": [
    "Название новой категории",
    "Жаңа санат атауы"
  ],
  "No categories yet.": [
    "Пока нет категорий.",
    "Әзірге санаттар жоқ."
  ],
  "Delete category": [
    "Удалить категорию",
    "Санатты жою"
  ],
  "No reports pending.": [
    "Нет жалоб на рассмотрении.",
    "Қаралатын шағымдар жоқ."
  ],
  "Sample report": [
    "Пример жалобы",
    "Шағым үлгісі"
  ],
  "Awaiting moderation review": [
    "Ожидает проверки модератором",
    "Модератор тексеруі күтілуде"
  ],
  "Resolve": [
    "Рассмотреть",
    "Қарау"
  ],
  "Full name": [
    "Полное имя",
    "Аты-жөні"
  ],
  "University": [
    "Университет",
    "Университет"
  ],
  "Degree": [
    "Специальность",
    "Мамандық"
  ],
  "Meetup name": [
    "Название встречи",
    "Кездесу атауы"
  ],
  "Category": [
    "Категория",
    "Санат"
  ],
  "Tap to see matching students": [
    "Посмотреть подходящих студентов",
    "Сәйкес студенттерді көру"
  ],
  "No results for": [
    "Нет результатов для",
    "Нәтиже табылмады:"
  ],
  "How does skill matching work on Skillo?": [
    "Как работает подбор по навыкам в Skillo?",
    "Skillo дағдылар бойынша қалай сәйкестендіреді?"
  ],
  "What meetups are happening this week?": [
    "Какие встречи будут на этой неделе?",
    "Осы аптада қандай кездесулер болады?"
  ],
  "How can I find a language partner?": [
    "Как найти партнёра для изучения языка?",
    "Тіл үйренуге серіктесті қалай табамын?"
  ],
  "Tips to grow my network on campus": [
    "Советы для новых знакомств в университете",
    "Университетте жаңа таныстар табуға кеңестер"
  ],
  "This is a preview answer. Once the Skillo backend is connected, I will analyze your profile, interests and meetups to give you a real, personalized answer here.": [
    "Это демонстрационный ответ. После подключения сервера Skillo я смогу анализировать твой профиль, интересы и встречи для персональных рекомендаций.",
    "Бұл демонстрациялық жауап. Skillo сервері қосылғанда профиліңді, қызығушылықтарыңды және кездесулерді талдап, жеке ұсыныстар беремін."
  ],
  "All": [
    "Все",
    "Барлығы"
  ],
  "Study": [
    "Учёба",
    "Оқу"
  ],
  "Sports": [
    "Спорт",
    "Спорт"
  ],
  "Arts": [
    "Искусство",
    "Өнер"
  ],
  "Tech": [
    "Технологии",
    "Технологиялар"
  ],
  "Culture": [
    "Культура",
    "Мәдениет"
  ],
  "Social": [
    "Общение",
    "Қарым-қатынас"
  ],
  "Online": [
    "Онлайн",
    "Онлайн"
  ],
  "In person": [
    "Очно",
    "Офлайн"
  ],
  "Both": [
    "Оба формата",
    "Екі формат та"
  ],
  "Chess": [
    "Шахматы",
    "Шахмат"
  ],
  "Hiking": [
    "Походы",
    "Жаяу серуен"
  ],
  "Photography": [
    "Фотография",
    "Фотография"
  ],
  "Startups": [
    "Стартапы",
    "Стартаптар"
  ],
  "Football": [
    "Футбол",
    "Футбол"
  ],
  "Music": [
    "Музыка",
    "Музыка"
  ],
  "Board Games": [
    "Настольные игры",
    "Үстел ойындары"
  ],
  "Travel": [
    "Путешествия",
    "Саяхат"
  ],
  "Podcasts": [
    "Подкасты",
    "Подкасттар"
  ],
  "Gaming": [
    "Видеоигры",
    "Бейнеойындар"
  ],
  "Anime": [
    "Аниме",
    "Аниме"
  ],
  "Films": [
    "Фильмы",
    "Фильмдер"
  ],
  "Cycling": [
    "Велоспорт",
    "Велоспорт"
  ],
  "Books": [
    "Книги",
    "Кітаптар"
  ],
  "Volunteering": [
    "Волонтёрство",
    "Волонтерлік"
  ],
  "Yoga": [
    "Йога",
    "Йога"
  ],
  "Basketball": [
    "Баскетбол",
    "Баскетбол"
  ],
  "Art": [
    "Искусство",
    "Өнер"
  ],
  "UI Design": [
    "Дизайн интерфейсов",
    "Интерфейс дизайны"
  ],
  "English": [
    "Английский",
    "Ағылшын тілі"
  ],
  "Guitar": [
    "Гитара",
    "Гитара"
  ],
  "Public Speaking": [
    "Публичные выступления",
    "Көпшілік алдында сөйлеу"
  ],
  "Calculus": [
    "Математический анализ",
    "Математикалық талдау"
  ],
  "Algorithms": [
    "Алгоритмы",
    "Алгоритмдер"
  ],
  "Linear Algebra": [
    "Линейная алгебра",
    "Сызықтық алгебра"
  ],
  "Korean": [
    "Корейский",
    "Корей тілі"
  ],
  "Video Editing": [
    "Видеомонтаж",
    "Бейнемонтаж"
  ],
  "Physics": [
    "Физика",
    "Физика"
  ],
  "Academic Writing": [
    "Академическое письмо",
    "Академиялық жазу"
  ],
  "Presentation Skills": [
    "Навыки презентации",
    "Презентация дағдылары"
  ],
  "Data Visualization": [
    "Визуализация данных",
    "Деректерді визуалдау"
  ],
  "Business Modeling": [
    "Бизнес-моделирование",
    "Бизнес-модельдеу"
  ],
  "Sketching": [
    "Рисование эскизов",
    "Нобай салу"
  ],
  "3D Modeling": [
    "3D-моделирование",
    "3D-модельдеу"
  ],
  "Digital Marketing": [
    "Цифровой маркетинг",
    "Цифрлық маркетинг"
  ],
  "Statistics": [
    "Статистика",
    "Статистика"
  ],
  "Information Systems": [
    "Информационные системы",
    "Ақпараттық жүйелер"
  ],
  "Software Engineering": [
    "Программная инженерия",
    "Бағдарламалық инженерия"
  ],
  "International Relations": [
    "Международные отношения",
    "Халықаралық қатынастар"
  ],
  "Mathematics": [
    "Математика",
    "Математика"
  ],
  "Media Business": [
    "Медиабизнес",
    "Медиабизнес"
  ],
  "Energy Systems": [
    "Энергетические системы",
    "Энергетикалық жүйелер"
  ],
  "Psychology": [
    "Психология",
    "Психология"
  ],
  "Business Analytics": [
    "Бизнес-аналитика",
    "Бизнес-аналитика"
  ],
  "Architecture": [
    "Архитектура",
    "Сәулет"
  ],
  "Economics": [
    "Экономика",
    "Экономика"
  ],
  "Nazarbayev University": [
    "Назарбаев Университет",
    "Назарбаев Университеті"
  ],
  "KBTU": [
    "КБТУ",
    "ҚБТУ"
  ],
  "SDU University": [
    "Университет SDU",
    "SDU университеті"
  ],
  "Yesterday": [
    "Вчера",
    "Кеше"
  ],
  "Monday": [
    "Понедельник",
    "Дүйсенбі"
  ],
  "Tuesday": [
    "Вторник",
    "Сейсенбі"
  ],
  "Just now": [
    "Только что",
    "Жаңа ғана"
  ],
  "2 hours ago": [
    "2 часа назад",
    "2 сағат бұрын"
  ],
  "2h ago": [
    "2 часа назад",
    "2 сағат бұрын"
  ],
  "4h ago": [
    "4 часа назад",
    "4 сағат бұрын"
  ],
  "1 day ago": [
    "1 день назад",
    "1 күн бұрын"
  ],
  "2 days ago": [
    "2 дня назад",
    "2 күн бұрын"
  ],
  "3 days ago": [
    "3 дня назад",
    "3 күн бұрын"
  ],
  "4 days ago": [
    "4 дня назад",
    "4 күн бұрын"
  ],
  "5 days ago": [
    "5 дней назад",
    "5 күн бұрын"
  ],
  "Third-year Information Systems student who loves turning ideas into small working products. Happy to help with coding basics, and always keen to find a language partner.": [
    "Студентка третьего курса информационных систем. Люблю воплощать идеи в работающие продукты, помогать с программированием и искать языковых партнёров.",
    "Ақпараттық жүйелер мамандығының үшінші курс студентімін. Идеяларды іске асыруды, бағдарламалауға көмектесуді және тіл үйренетін серіктес табуды ұнатамын."
  ],
  "Backend developer in the making. I enjoy explaining algorithms without the jargon and I am learning guitar to balance screen time.": [
    "Будущий backend-разработчик. Люблю объяснять алгоритмы простыми словами и учусь играть на гитаре.",
    "Болашақ backend әзірлеушісімін. Алгоритмдерді қарапайым тілмен түсіндіруді ұнатамын және гитара үйреніп жүрмін."
  ],
  "Debate club captain and language enthusiast. I have helped dozens of students prepare for IELTS, and I am slowly picking up Python.": [
    "Капитан дебатного клуба, люблю языки. Помогала студентам готовиться к IELTS, изучаю Python.",
    "Дебат клубының капитанымын, тілдерді ұнатамын. Студенттерге IELTS-ке дайындалуға көмектестім, Python үйреніп жүрмін."
  ],
  "If you are afraid of linear algebra, I can fix that. Quiet person, friendly teacher. Currently obsessed with learning Korean.": [
    "Помогу разобраться с линейной алгеброй. Спокойный и дружелюбный преподаватель, сейчас увлечён корейским языком.",
    "Сызықтық алгебраны түсінуге көмектесемін. Сабырлы, ақкөңіл үйретушімін, қазір корей тілін үйреніп жүрмін."
  ],
  "Content creator for the student media club. I edit videos for fun and would love to finally become fluent in English.": [
    "Создаю контент для студенческого медиаклуба. Увлекаюсь видеомонтажом и хочу свободно говорить по-английски.",
    "Студенттік медиаклубқа контент жасаймын. Бейнемонтажды ұнатамын және ағылшынша еркін сөйлегім келеді."
  ],
  "Freshman who plays way too much guitar. Physics tutor at the learning center, looking for help with my first Python course.": [
    "Первокурсник, люблю гитару. Помогаю с физикой в учебном центре, хочу разобраться с Python.",
    "Бірінші курс студентімін, гитараны жақсы көремін. Оқу орталығында физикадан көмектесемін, Python үйренгім келеді."
  ],
  "Believe that every student has something worth teaching. Volunteer, book club regular, and an enthusiastic (if slow) chess learner.": [
    "Верю, что каждый студент может чему-то научить. Волонтёр, участница книжного клуба, увлекаюсь шахматами.",
    "Әр студенттің үйрететін дағдысы бар деп сенемін. Волонтермін, кітап клубына қатысамын, шахмат үйренемін."
  ],
  "Data person. I make Excel and Power BI less scary, one chart at a time. Looking for a speaking partner to prepare for a semester abroad.": [
    "Люблю данные. Помогаю освоить Excel и Power BI. Ищу партнёра для разговорной практики перед семестром за границей.",
    "Деректерді жақсы көремін. Excel мен Power BI үйренуге көмектесемін. Шетелдегі семестрге дайындалу үшін сөйлесу серіктесін іздеймін."
  ],
  "Studio life means coffee and sketching at 2am. I can teach sketching and 3D modeling, and I want to learn digital marketing for my portfolio.": [
    "Люблю кофе и поздние зарисовки. Могу научить рисованию и 3D-моделированию, хочу освоить цифровой маркетинг для портфолио.",
    "Кофе мен түнгі нобай салуды ұнатамын. Нобай мен 3D-модельдеуді үйрете аламын, портфолиом үшін цифрлық маркетинг үйренгім келеді."
  ],
  "Chess club president. I organize weekly study jams and love meeting new people over a board or a basketball game.": [
    "Президент шахматного клуба. Организую учебные встречи и люблю знакомиться за настольными играми или баскетболом.",
    "Шахмат клубының президентімін. Апта сайын оқу кездесулерін ұйымдастырамын, үстел ойындары мен баскетбол арқылы танысқанды ұнатамын."
  ],
  "Morning Chess in the Park": [
    "Утренние шахматы в парке",
    "Саябақтағы таңғы шахмат"
  ],
  "Casual blitz games for all levels. Bring a board if you have one, we bring the coffee.": [
    "Дружеские блиц-партии для всех уровней. Возьми доску, если есть, а мы принесём кофе.",
    "Барлық деңгейге арналған достық блиц ойындары. Тақтаң болса алып кел, біз кофе әкелеміз."
  ],
  "City Park, Pavilion 3": [
    "Городской парк, павильон 3",
    "Қалалық саябақ, 3-павильон"
  ],
  "IELTS Speaking Practice Circle": [
    "Разговорный клуб IELTS",
    "IELTS сөйлеу практикасы"
  ],
  "Small-group speaking practice with rotating partners. Questions modeled on the real exam.": [
    "Разговорная практика в небольших группах со сменой партнёров. Вопросы в формате экзамена.",
    "Шағын топтарда серіктестерді ауыстырып сөйлеу практикасы. Сұрақтар емтиханға ұқсас."
  ],
  "Weekend Football Match": [
    "Футбольный матч выходного дня",
    "Демалыс күнгі футбол матчы"
  ],
  "Friendly 7-a-side game. All skill levels welcome — we just want to run around a bit.": [
    "Дружеская игра 7 на 7. Приглашаем всех, независимо от уровня.",
    "7 адамнан тұратын командалардың достық ойыны. Барлық деңгейдегі ойыншыларды күтеміз."
  ],
  "University Sports Ground": [
    "Спортивная площадка университета",
    "Университеттің спорт алаңы"
  ],
  "Intro to Python: Hands-on Workshop": [
    "Введение в Python: практический воркшоп",
    "Python-ға кіріспе: практикалық шеберлік сабағы"
  ],
  "Beginner-friendly session. We build a tiny project together in two hours. Laptops required.": [
    "Занятие для начинающих. За два часа создадим небольшой проект. Нужны ноутбуки.",
    "Бастаушыларға арналған сабақ. Екі сағатта шағын жоба жасаймыз. Ноутбук қажет."
  ],
  "Innovation Lab, Hall B": [
    "Лаборатория инноваций, зал B",
    "Инновация зертханасы, B залы"
  ],
  "Sketching Walk Through Old Town": [
    "Прогулка с зарисовками по старому городу",
    "Ескі қалада нобай салу серуені"
  ],
  "We walk, we sketch, we compare sketchbooks at the end. Materials provided by the host.": [
    "Гуляем, рисуем и в конце сравниваем рисунки. Материалы предоставляет организатор.",
    "Серуендейміз, сурет саламыз және соңында салыстырамыз. Материалдарды ұйымдастырушы береді."
  ],
  "Old Town Main Gate": [
    "Главные ворота старого города",
    "Ескі қаланың бас қақпасы"
  ],
  "Kazakh Traditions Evening": [
    "Вечер казахских традиций",
    "Қазақ дәстүрлері кеші"
  ],
  "Traditional music, food and stories. Open to international students who want to learn about local culture.": [
    "Традиционная музыка, еда и истории. Приглашаем иностранных студентов познакомиться с местной культурой.",
    "Дәстүрлі музыка, тағам және әңгімелер. Жергілікті мәдениетпен танысқысы келетін шетелдік студенттерге ашық."
  ],
  "Student Center, Main Hall": [
    "Студенческий центр, главный зал",
    "Студенттер орталығы, бас зал"
  ],
  "Startup Ideas Brainstorm": [
    "Обсуждение идей стартапов",
    "Стартап идеяларын талқылау"
  ],
  "Pitch your idea in 60 seconds, get friendly feedback, and find potential teammates.": [
    "Представь идею за 60 секунд, получи обратную связь и найди будущих участников команды.",
    "Идеяңды 60 секундта таныстыр, пікір ал және болашақ командаластарыңды тап."
  ],
  "Coworking Space, 2nd Floor": [
    "Коворкинг, второй этаж",
    "Коворкинг, 2-қабат"
  ],
  "Hiking Trip: Big Almaty Peak": [
    "Поход на Большой Алматинский пик",
    "Үлкен Алматы шыңына жорық"
  ],
  "Moderate 4-hour trail, stunning views. Pack water and warm layers. We meet at the bus stop.": [
    "Четырёхчасовой маршрут средней сложности с красивыми видами. Возьми воду и тёплую одежду. Встречаемся на остановке.",
    "Орташа күрделі төрт сағаттық бағыт, керемет көріністер. Су мен жылы киім ал. Аялдамада кездесеміз."
  ],
  "Bus Stop 12, Almaty": [
    "Остановка 12, Алматы",
    "12-аялдама, Алматы"
  ],
  "Hi! I saw we both love music and you know Python — I would love to connect.": [
    "Привет! Мы оба любим музыку, а ты знаешь Python — давай познакомимся.",
    "Сәлем! Екеуміз де музыканы жақсы көреміз, сен Python білесің. Танысайық!"
  ],
  "Fellow chess learner here! Maybe we could practice together sometime?": [
    "Я тоже учусь играть в шахматы! Может, потренируемся вместе?",
    "Мен де шахмат үйреніп жүрмін! Бірге жаттығамыз ба?"
  ],
  "Your sketching meetup looks amazing. Would love to be friends!": [
    "Твоя встреча по рисованию выглядит здорово. Давай дружить!",
    "Сурет салу кездесуің керемет! Дос болайық!"
  ],
  "Heard you play guitar and want to learn Python — perfect swap!": [
    "Ты играешь на гитаре и хочешь учить Python? Отличный обмен!",
    "Гитарада ойнайсың және Python үйренгің келе ме? Керемет алмасу!"
  ],
  "Hey Alia! Are you joining the IELTS speaking circle on Thursday?": [
    "Привет, Alia! Ты придёшь на разговорный клуб IELTS в четверг?",
    "Сәлем, Alia! Бейсенбіде IELTS сөйлесу клубына келесің бе?"
  ],
  "Hi Madina! Yes, I signed up yesterday. Are you hosting again?": [
    "Привет, Madina! Да, записалась вчера. Ты снова организуешь?",
    "Сәлем, Madina! Иә, кеше тіркелдім. Тағы сен ұйымдастырасың ба?"
  ],
  "I am! By the way, do you have 30 minutes this week to help me with pandas? I keep breaking my dataframe.": [
    "Да! Кстати, у тебя будет 30 минут на этой неделе помочь с pandas? У меня проблемы с dataframe.",
    "Иә! Осы аптада pandas бойынша көмектесуге 30 минутыңа бола ма? Dataframe-пен қиындықтарым бар."
  ],
  "Haha of course. Wednesday evening works — and you can check my essay in return.": [
    "Конечно! В среду вечером удобно — а ты можешь проверить моё эссе.",
    "Әрине! Сәрсенбі кеші ыңғайлы, ал сен менің эссемді тексере аласың."
  ],
  "Deal. See you Wednesday at 6pm in the library!": [
    "Договорились. До встречи в среду в 18:00 в библиотеке!",
    "Келістік. Сәрсенбі 18:00-де кітапханада кездесеміз!"
  ],
  "The hiking photos came out so good! Which one are you printing?": [
    "Фотографии с похода получились отличными! Какую будешь печатать?",
    "Жорық суреттері керемет шықты! Қайсысын басып шығарасың?"
  ],
  "The one from the ridge with the fog. I can show you how I color-corrected it if you want.": [
    "Ту, где хребет в тумане. Могу показать, как исправила цвета.",
    "Тұман басқан жота суретін. Түстерін қалай түзеткенімді көрсете аламын."
  ],
  "Yes please! Also, want to co-host the next photo walk?": [
    "Да, пожалуйста! Хочешь вместе организовать следующую фотопрогулку?",
    "Иә, өтінемін! Келесі фотосеруенді бірге ұйымдастырамыз ба?"
  ],
  "Yerasyl, your Excel workshop saved my statistics grade. Thank you!": [
    "Yerasyl, твой воркшоп по Excel спас мою оценку по статистике. Спасибо!",
    "Yerasyl, Excel сабағың статистика бағамды сақтап қалды. Рақмет!"
  ],
  "Glad it helped! Next session we can cover pivot tables if you are interested.": [
    "Рад, что помогло! В следующий раз можем разобрать сводные таблицы.",
    "Көмектескеніме қуаныштымын! Келесі жолы жиынтық кестелерді қарай аламыз."
  ],
  "Welcome to the football match group! Game is on Saturday at 4pm.": [
    "Добро пожаловать в футбольную группу! Матч в субботу в 16:00.",
    "Футбол тобына қош келдің! Матч сенбіде 16:00-де."
  ],
  "Count me in. Do I need to bring anything?": [
    "Я участвую. Нужно что-то принести?",
    "Мен қатысамын. Бірдеңе алып келу керек пе?"
  ],
  "Just water and good mood. We have spare balls.": [
    "Только воду и хорошее настроение. Запасные мячи есть.",
    "Тек су және жақсы көңіл күй. Қосымша доптар бар."
  ],
  "Timur Baishev sent you a friend request": [
    "Timur Baishev отправил запрос в друзья",
    "Timur Baishev достық сұрауын жіберді"
  ],
  "Madina Abenova invited you to \"IELTS Speaking Practice Circle\"": [
    "Madina Abenova пригласила тебя в разговорный клуб IELTS",
    "Madina Abenova сені IELTS сөйлеу клубына шақырды"
  ],
  "3 new students match your skills and interests": [
    "3 новых студента подходят по интересам и навыкам",
    "3 жаңа студент қызығушылықтарың мен дағдыларыңа сәйкес келеді"
  ],
  "You earned the \"First Steps\" badge": [
    "Ты получил значок «Первые шаги»",
    "«Алғашқы қадамдар» белгісін алдың"
  ],
  "New message from Aliya Nurkas": [
    "Новое сообщение от Aliya Nurkas",
    "Aliya Nurkas жаңа хабарлама жіберді"
  ],
  "You and Yerasyl Otegen are now friends": [
    "Вы с Yerasyl Otegen теперь друзья",
    "Yerasyl Otegen екеуің енді доссыңдар"
  ],
  "You completed a Python session with Madina Abenova": [
    "Ты завершил занятие по Python с Madina Abenova",
    "Madina Abenova-мен Python сабағын аяқтадың"
  ],
  "You joined \"Hiking Trip: Big Almaty Peak\"": [
    "Ты присоединился к походу на Большой Алматинский пик",
    "Үлкен Алматы шыңына жорыққа қосылдың"
  ],
  "Your compatibility with Aisulu Karim jumped to 82%": [
    "Совместимость с Aisulu Karim выросла до 82%",
    "Aisulu Karim-мен сәйкестігің 82%-ға өсті"
  ],
  "English (B2 → C1)": [
    "Английский (B2 → C1)",
    "Ағылшын тілі (B2 → C1)"
  ],
  "Pass a mock IELTS speaking test": [
    "Пройти пробный устный экзамен IELTS",
    "IELTS сөйлеу бойынша сынақ емтиханынан өту"
  ],
  "Guitar basics": [
    "Основы игры на гитаре",
    "Гитара негіздері"
  ],
  "Play 3 full chords cleanly": [
    "Чисто сыграть 3 аккорда",
    "3 аккордты таза ойнау"
  ],
  "Present at the student club": [
    "Выступить в студенческом клубе",
    "Студенттік клубта баяндама жасау"
  ],
  "Python for beginners — 3rd session": [
    "Python для начинающих — 3-е занятие",
    "Бастаушыларға арналған Python — 3-сабақ"
  ],
  "English conversation practice": [
    "Разговорная практика английского",
    "Ағылшын тілінде сөйлесу практикасы"
  ],
  "Set a goal: reach B2 in English": [
    "Цель: достичь B2 по английскому",
    "Мақсат: ағылшын тілінен B2 деңгейіне жету"
  ],
  "First Steps": [
    "Первые шаги",
    "Алғашқы қадамдар"
  ],
  "Complete your profile and add your first skill": [
    "Заполни профиль и добавь первый навык",
    "Профиліңді толтырып, алғашқы дағдыңды қос"
  ],
  "Social Butterfly": [
    "Душа компании",
    "Ортаңның гүлі"
  ],
  "Make 5 friends on Skillo": [
    "Найди 5 друзей в Skillo",
    "Skillo-да 5 дос тап"
  ],
  "Skill Mentor": [
    "Наставник",
    "Тәлімгер"
  ],
  "Teach 5 skill sessions": [
    "Проведи 5 обучающих занятий",
    "5 оқу сабағын өткіз"
  ],
  "Curious Mind": [
    "Любознательный",
    "Білімге құштар"
  ],
  "Learn 3 new skills": [
    "Освой 3 новых навыка",
    "3 жаңа дағды үйрен"
  ],
  "Community Builder": [
    "Создатель сообщества",
    "Қауымдастық құрушы"
  ],
  "Join 10 meetups": [
    "Посети 10 встреч",
    "10 кездесуге қатыс"
  ],
  "Explorer": [
    "Исследователь",
    "Зерттеуші"
  ],
  "Attend meetups in 4 different categories": [
    "Посети встречи 4 разных категорий",
    "4 түрлі санаттағы кездесуге қатыс"
  ],
  "Streak Keeper": [
    "Постоянство",
    "Тұрақтылық"
  ],
  "Be active 7 days in a row": [
    "Будь активным 7 дней подряд",
    "7 күн қатарынан белсенді бол"
  ],
  "Rising Star": [
    "Восходящая звезда",
    "Жарқыраған жұлдыз"
  ],
  "Earn 2,000 Skillo points": [
    "Заработай 2 000 баллов Skillo",
    "2 000 Skillo ұпайын жина"
  ],
  "chess": [
    "Шахматы",
    "Шахмат"
  ],
  "hiking": [
    "Походы",
    "Жаяу серуен"
  ],
  "photography": [
    "Фотография",
    "Фотография"
  ],
  "startups": [
    "Стартапы",
    "Стартаптар"
  ],
  "football": [
    "Футбол",
    "Футбол"
  ],
  "music": [
    "Музыка",
    "Музыка"
  ],
  "board games": [
    "Настольные игры",
    "Үстел ойындары"
  ],
  "travel": [
    "Путешествия",
    "Саяхат"
  ],
  "podcasts": [
    "Подкасты",
    "Подкасттар"
  ],
  "gaming": [
    "Видеоигры",
    "Бейнеойындар"
  ],
  "anime": [
    "Аниме",
    "Аниме"
  ],
  "films": [
    "Фильмы",
    "Фильмдер"
  ],
  "cycling": [
    "Велоспорт",
    "Велоспорт"
  ],
  "books": [
    "Книги",
    "Кітаптар"
  ],
  "volunteering": [
    "Волонтёрство",
    "Волонтерлік"
  ],
  "yoga": [
    "Йога",
    "Йога"
  ],
  "basketball": [
    "Баскетбол",
    "Баскетбол"
  ],
  "art": [
    "Искусство",
    "Өнер"
  ],
  "ui design": [
    "Дизайн интерфейсов",
    "Интерфейс дизайны"
  ],
  "english": [
    "Английский",
    "Ағылшын тілі"
  ],
  "guitar": [
    "Гитара",
    "Гитара"
  ],
  "public speaking": [
    "Публичные выступления",
    "Көпшілік алдында сөйлеу"
  ],
  "calculus": [
    "Математический анализ",
    "Математикалық талдау"
  ],
  "algorithms": [
    "Алгоритмы",
    "Алгоритмдер"
  ],
  "linear algebra": [
    "Линейная алгебра",
    "Сызықтық алгебра"
  ],
  "korean": [
    "Корейский",
    "Корей тілі"
  ],
  "video editing": [
    "Видеомонтаж",
    "Бейнемонтаж"
  ],
  "physics": [
    "Физика",
    "Физика"
  ],
  "academic writing": [
    "Академическое письмо",
    "Академиялық жазу"
  ],
  "presentation skills": [
    "Навыки презентации",
    "Презентация дағдылары"
  ],
  "data visualization": [
    "Визуализация данных",
    "Деректерді визуалдау"
  ],
  "business modeling": [
    "Бизнес-моделирование",
    "Бизнес-модельдеу"
  ],
  "sketching": [
    "Рисование эскизов",
    "Нобай салу"
  ],
  "3d modeling": [
    "3D-моделирование",
    "3D-модельдеу"
  ],
  "digital marketing": [
    "Цифровой маркетинг",
    "Цифрлық маркетинг"
  ],
  "statistics": [
    "Статистика",
    "Статистика"
  ]
};

const locales: Record<Language, string> = { en: 'en-US', ru: 'ru-RU', kk: 'kk-KZ' };
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function localizeContent(value: string, language: Language): string {
  if (language === 'en') return value;
  if (Object.prototype.hasOwnProperty.call(content, value)) {
    return content[value][language === 'ru' ? 0 : 1];
  }
  // Only parse known date shapes; arbitrary descriptions and user text remain unchanged.
  const date = /^([A-Z][a-z]{2}) (?:(\d{1,2}), )?(\d{4})$/.exec(value);
  if (date) {
    const month = months.indexOf(date[1]);
    if (month !== -1) {
      const d = new Date(Date.UTC(Number(date[3]), month, Number(date[2] || 1)));
      return new Intl.DateTimeFormat(locales[language], {
        year: 'numeric', month: 'short', ...(date[2] ? { day: 'numeric' } : {}), timeZone: 'UTC',
      }).format(d);
    }
  }
  const time = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(value);
  if (time) {
    const h = Number(time[1]) % 12 + (time[3] === 'PM' ? 12 : 0);
    return String(h).padStart(2, '0') + ':' + time[2];
  }
  return value;
}

/** Convert a known translated skill/interest into its stable canonical name. */
export function canonicalLabel(value: string, choices: readonly string[], language: Language): string {
  const q = value.trim().toLocaleLowerCase();
  return choices.find((choice) => [choice, localizeContent(choice, language)].some(label => label.toLocaleLowerCase() === q)) ?? value.trim();
}
