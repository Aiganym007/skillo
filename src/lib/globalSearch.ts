import { supabase } from './supabase';
import { mapDiscoveryRows, type DiscoveryRow } from './discovery';
import { mapMeetupRows, type MeetupAvatarCache, type MeetupRow } from './meetups';
import { EMPTY_SEARCH_RESULTS, meetupSearchParams, type SearchCategory, type SearchFilters, type SearchResults, type SkillResult } from '@/services/globalSearch';

export async function searchSkillo(query: string, categories: SearchCategory[], filters: SearchFilters, limit: number, offset: number, signal: AbortSignal, avatarCache: MeetupAvatarCache): Promise<SearchResults> {
  const result: SearchResults = { ...EMPTY_SEARCH_RESULTS };
  await Promise.all(categories.map(async category => {
    const settings = category === 'meetups' ? meetupSearchParams(filters.meetups) : filters[category];
    const { data, error } = await supabase.rpc('search_skillo_' + category, {
      p_query: query, p_filters: settings, p_limit: limit, p_offset: offset,
    }).abortSignal(signal);
    if (error) throw error;
    if (signal.aborted) throw new Error('Search cancelled');
    if (category === 'students') {
      const rows = data.items as (DiscoveryRow & { relevance: number; compatibility: number })[];
      const students = await mapDiscoveryRows(rows, signal);
      result.students = { total: data.total, items: students.map((student, i) => ({ student, relevance: rows[i].relevance, compatibility: rows[i].compatibility })) };
    } else if (category === 'meetups') {
      const rows = data.items as (MeetupRow & { relevance: number })[];
      const meetups = await mapMeetupRows(rows, signal, avatarCache);
      result.meetups = { total: data.total, items: meetups.map((meetup, i) => ({ meetup, relevance: rows[i].relevance })) };
    } else result.skills = data as { total: number; items: SkillResult[] };
  }));
  if (signal.aborted) throw new Error('Search cancelled');
  return result;
}
