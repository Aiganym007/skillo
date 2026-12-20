import { supabase } from './supabase';
import type { DiscoverStudent } from '@/types';

const formats = { online: 'Online', in_person: 'In person', both: 'Both' } as const;
const avatars = supabase.storage.from('avatars');

export interface DiscoveryRow {
  id: string;
  full_name: string | null;
  avatar_path: string | null;
  university: string | null;
  degree: string | null;
  degree_level: DiscoverStudent['degreeLevel'] | null;
  academic_major: string | null;
  study_year: number | null;
  bio: string | null;
  interests: string[] | null;
  skills_to_teach: string[] | null;
  skills_to_learn: string[] | null;
  available_days: string[] | null;
  meeting_format: keyof typeof formats | null;
}

export async function loadDiscoverStudents(accountId: string, signal: AbortSignal): Promise<DiscoverStudent[]> {
  const rows = new Map<string, DiscoveryRow>();
  let after: string | null = null;
  // Cursor pagination avoids the API's maximum-row limit.
  while (!signal.aborted) {
    const response = await supabase.rpc('discover_students', { p_after: after }).abortSignal(signal);
    if (response.error) throw response.error;
    const page = response.data as DiscoveryRow[];
    if (!page.length) break;
    for (const row of page) {
      if (row.id !== accountId) rows.set(row.id, row);
    }
    const cursor = page[page.length - 1].id;
    if (cursor === after) throw new Error('Invalid discovery cursor');
    after = cursor;
  }
  if (signal.aborted) throw new Error('Discovery cancelled');

  return mapDiscoveryRows([...rows.values()], signal);
}

export async function mapDiscoveryRows(rows: DiscoveryRow[], signal: AbortSignal): Promise<DiscoverStudent[]> {
  const paths = rows.flatMap(row => row.avatar_path?.startsWith(row.id + '/') ? [row.avatar_path] : []);
  const urls = new Map<string, string>();
  // Request signed URLs in batches. Missing or replaced photos use the fallback.
  for (let offset = 0; offset < paths.length; offset += 100) {
    if (signal.aborted) throw new Error('Discovery cancelled');
    try {
      const { data } = await avatars.createSignedUrls(paths.slice(offset, offset + 100), 900);
      for (const item of data ?? []) {
        if (item.path && item.signedUrl && !item.error) urls.set(item.path, item.signedUrl);
      }
    } catch {
      // Profile discovery still succeeds when Storage is temporarily unavailable.
    }
  }
  return rows.map(row => ({
    id: row.id, name: row.full_name ?? '', avatarUrl: urls.get(row.avatar_path ?? '') ?? '',
    university: row.university ?? '', degree: row.degree ?? '', degreeLevel: row.degree_level ?? '',
    major: row.academic_major ?? '', year: row.study_year ?? 0, bio: row.bio ?? '',
    interests: row.interests ?? [], skillsToTeach: row.skills_to_teach ?? [],
    skillsToLearn: row.skills_to_learn ?? [], availability: row.available_days ?? [],
    format: row.meeting_format ? formats[row.meeting_format] ?? '' : '',
  }));
}
