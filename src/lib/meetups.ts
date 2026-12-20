import { supabase } from './supabase';
import type { MeetupDetails, MeetupDraft, MeetupNotice, MeetupSummary } from '@/types';
import { localDateTime } from '@/services/meetupLogic';

type AvatarCache = Map<string, { url: string; expires: number }>;
export type MeetupAvatarCache = AvatarCache;
export interface MeetupRow {
  id: string;
  title: string;
  description: string;
  topic: string;
  category: MeetupSummary['category'];
  starts_at: string;
  duration_minutes: number;
  meeting_format: MeetupSummary['format'];
  capacity: number;
  cancelled_at: string | null;
  revision: number;
  participant_version: number;
  organizer_id: string;
  organizer_name: string;
  organizer_avatar_path: string | null;
  participant_count: number;
  joined: boolean;
}

async function signAvatars(paths: string[], cache: AvatarCache, signal: AbortSignal) {
  const missing = [...new Set(paths)].filter(path => (cache.get(path)?.expires ?? 0) <= Date.now());
  for (let offset = 0; offset < missing.length; offset += 100) {
    if (signal.aborted) throw new Error('Cancelled');
    try {
      const { data } = await supabase.storage.from('avatars').createSignedUrls(missing.slice(offset, offset + 100), 900);
      if (signal.aborted) throw new Error('Cancelled');
      for (const item of data ?? []) {
        if (item.path && item.signedUrl && !item.error) cache.set(item.path, { url: item.signedUrl, expires: Date.now() + 12 * 60000 });
      }
    } catch {
      // Profile images have a safe initials fallback.
    }
  }
  if (signal.aborted) throw new Error('Cancelled');
}

function avatarUrl(id: string, path: string | null, cache: AvatarCache) {
  if (!path?.startsWith(id + '/')) return '';
  const cached = cache.get(path);
  return cached && cached.expires > Date.now() ? cached.url : '';
}

export async function loadMeetups(signal: AbortSignal, cache: AvatarCache): Promise<MeetupSummary[]> {
  const rows: MeetupRow[] = [];
  let after: string | null = null;
  while (!signal.aborted) {
    const { data, error } = await supabase.rpc('list_meetups', { p_after: after }).abortSignal(signal);
    if (error) throw error;
    const page = data as MeetupRow[];
    if (!page.length) break;
    rows.push(...page);
    const next = page[page.length - 1].id;
    if (next === after) throw new Error('Invalid meetup cursor');
    after = next;
  }
  return mapMeetupRows(rows, signal, cache);
}

export async function mapMeetupRows(rows: MeetupRow[], signal: AbortSignal, cache: AvatarCache): Promise<MeetupSummary[]> {
  if (signal.aborted) throw new Error('Cancelled');
  for (const [path, entry] of cache) if (entry.expires <= Date.now()) cache.delete(path);
  await signAvatars(rows.flatMap(row => row.organizer_avatar_path?.startsWith(row.organizer_id + '/') ? [row.organizer_avatar_path] : []), cache, signal);
  return rows.map(row => ({
    id: row.id, title: row.title, description: row.description, topic: row.topic, category: row.category,
    startsAt: row.starts_at, duration: row.duration_minutes, format: row.meeting_format, capacity: row.capacity,
    cancelledAt: row.cancelled_at, revision: row.revision, participantVersion: row.participant_version,
    organizer: { id: row.organizer_id, name: row.organizer_name ?? '', avatarUrl: avatarUrl(row.organizer_id, row.organizer_avatar_path, cache) },
    participantCount: row.participant_count, joined: row.joined,
  }));
}

export async function loadMeetupDetails(id: string, signal: AbortSignal, cache: AvatarCache): Promise<MeetupDetails> {
  const { data, error } = await supabase.rpc('meetup_details', { p_id: id }).abortSignal(signal);
  if (error) throw error;
  const roster = data.participants as { id: string; name: string; avatar_path: string | null }[];
  await signAvatars(roster.flatMap(person => person.avatar_path?.startsWith(person.id + '/') ? [person.avatar_path] : []), cache, signal);
  return {
    meetingLink: data.meeting_link ?? '', location: data.location ?? '',
    participants: roster.map(person => ({ id: person.id, name: person.name ?? '', avatarUrl: avatarUrl(person.id, person.avatar_path, cache) })),
  };
}

export async function loadMeetupNotices(signal: AbortSignal): Promise<MeetupNotice[]> {
  const { data, error } = await supabase.from('meetup_notifications')
    .select('id, meetup_id, kind, meetup_title, created_at, read_at')
    .order('created_at', { ascending: false }).limit(100).abortSignal(signal);
  if (error) throw error;
  return data as MeetupNotice[];
}

export async function saveMeetup(id: string, revision: number | null, draft: MeetupDraft) {
  const { error } = await supabase.rpc('save_meetup', {
    p_id: id, p_revision: revision, p_title: draft.title.trim(), p_description: draft.description.trim(),
    p_topic: draft.topic.trim(), p_category: draft.category,
    p_starts_at: localDateTime(draft.date, draft.time)?.toISOString(),
    p_duration: draft.duration, p_format: draft.format, p_link: draft.meetingLink.trim(),
    p_location: draft.location.trim(), p_capacity: draft.capacity,
  });
  if (error) throw error;
}

export async function changeMeetup(id: string, action: 'join' | 'leave' | 'cancel', revision: number) {
  const { error } = await supabase.rpc('change_meetup', { p_id: id, p_action: action, p_revision: revision });
  if (error) throw error;
}

export async function readMeetupNotice(id: string) {
  const { error } = await supabase.rpc('read_meetup_notification', { p_id: id });
  if (error) throw error;
}
