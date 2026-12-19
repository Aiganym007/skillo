import { universities, type EducationOption } from '../data/education.ts';
import type { DiscoverStudent } from '../types/index.ts';

export const MATCH_WEIGHTS = {
  skills: 50,
  interests: 15,
  availability: 15,
  format: 10,
  university: 10,
} as const;

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

type MatchProfile = Partial<Pick<DiscoverStudent,
  'skillsToTeach' | 'skillsToLearn' | 'interests' | 'availability' | 'format' | 'university'>>;

export interface MatchResult {
  student: DiscoverStudent;
  score: number;
  breakdown: Record<keyof typeof MATCH_WEIGHTS, number>;
  youCanLearn: string[];
  youCanTeach: string[];
  sharedInterests: string[];
  sharedDays: string[];
}

export function normalizeLabel(value: string) {
  return value.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase();
}

// Catalogs are static. Index their normalized aliases once, discarding ambiguity.
const catalogIndexes = new WeakMap<EducationOption[], Map<string, string>>();

export function catalogKey(options: EducationOption[], value: string) {
  let index = catalogIndexes.get(options);
  if (!index) {
    const aliases = new Map<string, Set<string>>();
    for (const item of options) {
      const key = normalizeLabel(item.en);
      for (const label of [item.en, item.ru, item.kk, ...item.aliases]) {
        const alias = normalizeLabel(label);
        const candidates = aliases.get(alias) ?? new Set<string>();
        candidates.add(key);
        aliases.set(alias, candidates);
      }
    }
    index = new Map<string, string>();
    for (const [alias, candidates] of aliases) {
      if (candidates.size === 1) index.set(alias, [...candidates][0]);
    }
    // An exact canonical name takes priority over aliases.
    for (const item of options) {
      const key = normalizeLabel(item.en);
      index.set(key, key);
    }
    catalogIndexes.set(options, index);
  }
  const normalized = normalizeLabel(value);
  return index.get(normalized) ?? normalized;
}

function labels(values?: string[]) {
  const map = new Map<string, string>();
  for (const value of values ?? []) {
    const key = normalizeLabel(value);
    if (key && !map.has(key)) map.set(key, value.trim());
  }
  return map;
}

function common(a: Map<string, string>, b: Map<string, string>) {
  return [...a].filter(([key]) => b.has(key)).map(([, value]) => value);
}

function similarity(a: Map<string, string>, b: Map<string, string>) {
  const union = new Set([...a.keys(), ...b.keys()]).size;
  return union ? common(a, b).length / union : 0;
}

function availableDays(values?: string[]) {
  const normalized = labels(values);
  return labels(WEEKDAYS.filter(day => normalized.has(normalizeLabel(day))));
}

export function formatKey(value?: string) {
  const key = normalizeLabel(value ?? '').replace(/ /g, '_');
  return ['online', 'in_person', 'both'].includes(key) ? key : '';
}

export function compatibleFormats(a?: string, b?: string) {
  const first = formatKey(a);
  const second = formatKey(b);
  return Boolean(first && second && (first === second || first === 'both' || second === 'both'));
}

export function computeMatch(me: MatchProfile, student: DiscoverStudent): MatchResult {
  const youCanLearn = common(labels(student.skillsToTeach), labels(me.skillsToLearn));
  const youCanTeach = common(labels(student.skillsToLearn), labels(me.skillsToTeach));
  const myInterests = labels(me.interests);
  const theirInterests = labels(student.interests);
  const myDays = availableDays(me.availability);
  const theirDays = availableDays(student.availability);
  const myUniversity = catalogKey(universities, me.university ?? '');
  const theirUniversity = catalogKey(universities, student.university ?? '');

  const breakdown = {
    skills: MATCH_WEIGHTS.skills * (Number(youCanLearn.length > 0) + Number(youCanTeach.length > 0)) / 2,
    interests: MATCH_WEIGHTS.interests * similarity(myInterests, theirInterests),
    availability: MATCH_WEIGHTS.availability * similarity(myDays, theirDays),
    format: compatibleFormats(me.format, student.format) ? MATCH_WEIGHTS.format : 0,
    university: myUniversity && myUniversity === theirUniversity ? MATCH_WEIGHTS.university : 0,
  };
  const score = Math.max(0, Math.min(100, Math.round(Object.values(breakdown).reduce((sum, points) => sum + points, 0))));
  return {
    student, score, breakdown, youCanLearn, youCanTeach,
    sharedInterests: common(theirInterests, myInterests),
    sharedDays: common(theirDays, myDays),
  };
}
