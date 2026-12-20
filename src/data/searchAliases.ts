import { localizeContent } from '../i18n/content.ts';

// Only known equivalents are grouped. Technical languages remain distinct.
export const skillAliasGroups = [
  ['Programming', 'Программирование', 'Бағдарламалау'],
  ['Mathematics', 'Math', 'Математика'],
  ['English', 'English language', 'Английский', 'Английский язык', 'Ағылшын', 'Ағылшын тілі'],
  ['Russian', 'Russian language', 'Русский', 'Русский язык', 'Орыс тілі'],
  ['Kazakh', 'Kazakh language', 'Казахский', 'Казахский язык', 'Қазақ тілі'],
  ['Python', 'Питон'],
  ['JavaScript', 'JS', 'Джаваскрипт'],
  ['Java', 'Джава'],
  ['TypeScript', 'TS'],
  ['Computer Science', 'Информатика', 'Компьютерные науки', 'Информатика пәні'],
  ['Graphic Design', 'Графический дизайн', 'Графикалық дизайн'],
  ['Web Development', 'Веб-разработка', 'Веб-әзірлеу'],
  ['Physics', 'Физика'], ['Chemistry', 'Химия'], ['Biology', 'Биология'],
  ['Photography', 'Фотография', 'Фотосурет'], ['Chess', 'Шахматы', 'Шахмат'],
  ['Drawing', 'Рисование', 'Сурет салу'], ['Design', 'Дизайн'],
  ['Data Analysis', 'Анализ данных', 'Деректерді талдау'],
  ['Public Speaking', 'Ораторское искусство', 'Шешендік өнер'],
  ['Guitar', 'Гитара'], ['Music', 'Музыка'], ['Football', 'Футбол'],
] as const;

export const meetupAliasGroups = ['Study', 'Sports', 'Arts', 'Tech', 'Culture', 'Social', 'Online', 'In person']
  .map(label => [label, localizeContent(label, 'ru'), localizeContent(label, 'kk')]);
