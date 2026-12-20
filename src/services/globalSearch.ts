import { normalizeLabel } from './discoverMatching.ts';
import type { DiscoverStudent, MeetupCategory, MeetupFormat, MeetupSummary } from '../types/index.ts';

export const SEARCH_DEBOUNCE_MS = 300;
export const SEARCH_QUERY_LIMIT = 120;
export const SEARCH_PAGE_SIZE = 20;
export const SEARCH_MAX_OFFSET = 10000;
export const SEARCH_CATEGORIES = ['students', 'skills', 'meetups'] as const;
export type SearchCategory = typeof SEARCH_CATEGORIES[number];
export type SearchTab = SearchCategory | 'all';

export interface StudentSearchFilters {
  university: string; major: string; teach: string; learn: string; format: string;
  days: string[]; minimum: number; skill?: string; direction?: 'teach' | 'learn' | '';
}
export interface SkillSearchFilters { teaching: boolean; learning: boolean; upcoming: boolean }
export interface MeetupSearchFilters { category: MeetupCategory | ''; format: MeetupFormat | ''; date: string; capacity: boolean; skill?: string }
export interface SearchFilters { students: StudentSearchFilters; skills: SkillSearchFilters; meetups: MeetupSearchFilters }
export const DEFAULT_SEARCH_FILTERS: SearchFilters = {
  students: { university: '', major: '', teach: '', learn: '', format: '', days: [], minimum: 0 },
  skills: { teaching: false, learning: false, upcoming: false },
  meetups: { category: '', format: '', date: '', capacity: false },
};
export interface StudentResult { student: DiscoverStudent; relevance: number; compatibility: number }
export interface SkillResult { key: string; label: string; teaching: number; learning: number; students: number; relevance: number; upcoming: boolean; previews: { id: string; name: string }[] }
export interface MeetupResult { meetup: MeetupSummary; relevance: number }
export interface SearchPage<T> { total: number; items: T[] }
export interface SearchResults { students: SearchPage<StudentResult>; skills: SearchPage<SkillResult>; meetups: SearchPage<MeetupResult> }
export const EMPTY_SEARCH_RESULTS: SearchResults = { students: { total: 0, items: [] }, skills: { total: 0, items: [] }, meetups: { total: 0, items: [] } };
export function cleanQuery(value: string) {
  return Array.from(normalizeLabel(value)).slice(0, SEARCH_QUERY_LIMIT).join('');
}
export function parseSearchTab(value: string | null): SearchTab {
  return SEARCH_CATEGORIES.find(category => category === value) ?? 'all';
}
export function searchUrl(query: string, tab: SearchTab = 'all', skill?: string, label?: string) {
  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim().slice(0, SEARCH_QUERY_LIMIT));
  if (tab !== 'all') params.set('tab', tab);
  if (skill) params.set('skill', skill);
  if (skill && label) params.set('label', label);
  return '/search?' + params.toString();
}
export function meetupSearchParams(filters: MeetupSearchFilters) {
  const { date, ...rest } = filters;
  if (!date) return rest;
  const start = new Date(date + 'T00:00:00');
  if (!Number.isFinite(start.getTime())) return rest;
  const end = new Date(start);
  end.setDate(start.getDate() + 1);
  return { ...rest, from: start.toISOString(), until: end.toISOString() };
}

export function recentSearchKey(accountId: string) { return 'skillo.search.recent.' + accountId; }
export function readRecentSearches(storage: Pick<Storage, 'getItem'>, accountId: string): string[] {
  if (!accountId) return [];
  try {
    const value: unknown = JSON.parse(storage.getItem(recentSearchKey(accountId)) ?? '[]');
    return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string' && !!cleanQuery(entry)).slice(0, 8) : [];
  } catch { return []; }
}
export function saveRecentSearch(storage: Pick<Storage, 'getItem' | 'setItem'>, accountId: string, query: string) {
  const previous = readRecentSearches(storage, accountId);
  const term = query.trim().slice(0, SEARCH_QUERY_LIMIT);
  if (!accountId || !cleanQuery(term)) return previous;
  const next = [term, ...previous.filter(value => cleanQuery(value) !== cleanQuery(term))].slice(0, 8);
  try { storage.setItem(recentSearchKey(accountId), JSON.stringify(next)); } catch { /* Storage may be unavailable. */ }
  return next;
}
export function clearRecentSearches(storage: Pick<Storage, 'removeItem'>, accountId: string) {
  if (accountId) try { storage.removeItem(recentSearchKey(accountId)); } catch { /* Storage may be unavailable. */ }
}

// Highlight literal matches without transforming user-entered display text.
// Map normalized code points back to original UTF-16 offsets (NFKC may expand).
export function highlightParts(value: string, query: string): { text: string; match: boolean }[] {
  const term = cleanQuery(query);
  if (!term) return [{ text: value, match: false }];
  const segments = [...value.matchAll(/\P{M}\p{M}*|\p{M}+/gu)];
  const offsets: { start: number; end: number }[] = [];
  let normalized = '';
  for (const match of segments) {
    const segment = match[0];
    const index = match.index ?? 0;
    const key = segment.normalize('NFKC').toLowerCase().replace(/\s+/gu, ' ');
    if (key === ' ' && normalized.endsWith(' ')) {
      offsets[offsets.length - 1].end = index + segment.length;
      continue;
    }
    normalized += key;
    for (let i = 0; i < key.length; i++) offsets.push({ start: index, end: index + segment.length });
  }
  const ranges: { start: number; end: number }[] = [];
  for (const word of [...new Set([term, ...term.split(' ')])]) {
    let position = normalized.indexOf(word);
    while (position !== -1) {
      ranges.push({ start: offsets[position].start, end: offsets[position + word.length - 1].end });
      position = normalized.indexOf(word, position + word.length);
    }
  }
  ranges.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged: typeof ranges = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && last.end >= range.start) last.end = Math.max(last.end, range.end);
    else merged.push(range);
  }
  const parts: { text: string; match: boolean }[] = [];
  let cursor = 0;
  for (const range of merged) {
    if (range.start > cursor) parts.push({ text: value.slice(cursor, range.start), match: false });
    parts.push({ text: value.slice(range.start, range.end), match: true });
    cursor = range.end;
  }
  if (cursor < value.length) parts.push({ text: value.slice(cursor), match: false });
  return parts;
}
