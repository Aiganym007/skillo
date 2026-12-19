import { educationLabel, majors } from '../data/education.ts';
import { translations } from '../i18n/translations.ts';
import { localizeContent } from '../i18n/content.ts';
import type { DegreeLevel, FriendshipPeer, Language } from '../types/index.ts';

// Interpret only explicit standalone degree labels for display. Keep the original
// stored value and leave ambiguous or combined degree/major text untouched.
const legacyLevels: Record<string, DegreeLevel> = {
  bachelor: 'bachelor', bachelors: 'bachelor', "bachelor's": 'bachelor',
  "bachelor's degree": 'bachelor', 'bachelors degree': 'bachelor',
  бакалавр: 'bachelor', бакалавриат: 'bachelor',
  master: 'master', masters: 'master', "master's": 'master',
  "master's degree": 'master', 'masters degree': 'master',
  магистр: 'master', магистратура: 'master',
  phd: 'phd', 'ph.d.': 'phd', докторантура: 'phd',
};

export function displayLegacyDegree(value: string, language: Language) {
  const key = value.normalize('NFKC').trim().toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ');
  const level = Object.prototype.hasOwnProperty.call(legacyLevels, key) ? legacyLevels[key] : undefined;
  return level ? translations[language][`education.${level}`] : educationLabel(majors, value, language);
}

export function educationDescription(student: Pick<FriendshipPeer, 'degree' | 'degreeLevel' | 'major' | 'year'>, language: Language) {
  const dictionary = translations[language];
  const degree = student.degreeLevel
    ? dictionary[`education.${student.degreeLevel}`]
    : displayLegacyDegree(student.degree, language);
  const major = educationLabel(majors, student.major, language);
  const year = student.year ? `${localizeContent('Year', language)} ${student.year}` : '';
  return [degree, major, year].filter(Boolean).join(' · ') || dictionary['profile.empty'];
}
