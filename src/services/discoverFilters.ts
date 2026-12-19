import { majors, universities, searchEducation, type EducationOption } from '../data/education.ts';
import { localizeContent } from '../i18n/content.ts';
import type { Language } from '../types/index.ts';
import { catalogKey, formatKey, normalizeLabel, type MatchResult } from './discoverMatching.ts';

export interface DiscoverFilters {
  query: string;
  university: string;
  major: string;
  teach: string;
  learn: string;
  format: string;
  days: string[];
  minimum: number;
  sort: 'score' | 'name';
}

export const DEFAULT_FILTERS: DiscoverFilters = {
  query: '', university: '', major: '', teach: '', learn: '', format: '',
  days: [], minimum: 0, sort: 'score',
};

const languages: Language[] = ['en', 'ru', 'kk'];

function matchesText(query: string, values: string[]) {
  const term = normalizeLabel(query);
  return !term || values.some(value => normalizeLabel(value).includes(term));
}

function educationPredicate(options: EducationOption[], query: string) {
  if (!normalizeLabel(query)) return () => true;
  const matchedKeys = new Set(searchEducation(options, query).map(item => normalizeLabel(item.en)));
  return (value: string) => matchesText(query, [value]) || matchedKeys.has(catalogKey(options, value));
}

function localizedSkills(values: string[]) {
  return values.flatMap(value => languages.map(language => localizeContent(value, language)));
}

export function filterMatches(results: MatchResult[], filters: DiscoverFilters, language: Language) {
  const collator = new Intl.Collator(language, { sensitivity: 'base' });
  const tieBreak = (a: MatchResult, b: MatchResult) =>
    a.student.id < b.student.id ? -1 : a.student.id > b.student.id ? 1 : 0;

  const universityFilter = educationPredicate(universities, filters.university);
  const majorFilter = educationPredicate(majors, filters.major);
  const universitySearch = educationPredicate(universities, filters.query);
  const majorSearch = educationPredicate(majors, filters.query);

  return results.filter(({ student, score }) => {
    const teach = localizedSkills(student.skillsToTeach);
    const learn = localizedSkills(student.skillsToLearn);
    const major = student.major || student.degree;
    const search = filters.query;
    return (
      score >= filters.minimum &&
      (!filters.format || formatKey(student.format) === filters.format || formatKey(student.format) === 'both') &&
      filters.days.every(day => student.availability.includes(day)) &&
      universityFilter(student.university) &&
      majorFilter(major) &&
      matchesText(filters.teach, teach) && matchesText(filters.learn, learn) &&
      (matchesText(search, [student.name, ...teach, ...learn, ...localizedSkills(student.interests)]) ||
       universitySearch(student.university) ||
       majorSearch(major))
    );
  }).sort((a, b) => filters.sort === 'name'
    ? collator.compare(a.student.name, b.student.name) || tieBreak(a, b)
    : b.score - a.score || tieBreak(a, b));
}
