import { supabase } from './supabase';
import type { Friendship, FriendshipAction, FriendshipPeer } from '@/types';

interface FriendshipRow {
  relationship_id: string;
  status: Friendship['status'];
  direction: Friendship['direction'];
  created_at: string;
  peer_id: string;
  full_name: string | null;
  university: string | null;
  degree: string | null;
  degree_level: FriendshipPeer['degreeLevel'] | null;
  academic_major: string | null;
  study_year: number | null;
  avatar_path: string | null;
}

interface CachedAvatar {
  url: string;
  expiresAt: number;
}

export type FriendshipAvatarCache = Map<string, CachedAvatar>;

export async function loadFriendships(signal: AbortSignal, cache: FriendshipAvatarCache): Promise<Friendship[]> {
  const rows: FriendshipRow[] = [];
  let after: string | null = null;
  while (!signal.aborted) {
    const response = await supabase.rpc('list_friendships', { p_after: after }).abortSignal(signal);
    if (response.error) throw response.error;
    const page = response.data as FriendshipRow[];
    if (!page.length) break;
    rows.push(...page);
    const cursor = page[page.length - 1].relationship_id;
    if (cursor === after) throw new Error('Invalid relationship cursor');
    after = cursor;
  }
  if (signal.aborted) throw new Error('Cancelled');
  const paths = new Set(rows.flatMap(row => row.avatar_path?.startsWith(row.peer_id + '/') ? [row.avatar_path] : []));
  for (const path of cache.keys()) {
    if (!paths.has(path) || cache.get(path)!.expiresAt <= Date.now()) cache.delete(path);
  }
  const missing = [...paths].filter(path => !cache.has(path));
  for (let offset = 0; offset < missing.length; offset += 100) {
    if (signal.aborted) throw new Error('Cancelled');
    try {
      const { data } = await supabase.storage.from('avatars').createSignedUrls(missing.slice(offset, offset + 100), 900);
      if (signal.aborted) throw new Error('Cancelled');
      for (const avatar of data ?? []) {
        if (avatar.path && avatar.signedUrl && !avatar.error) {
          cache.set(avatar.path, { url: avatar.signedUrl, expiresAt: Date.now() + 12 * 60 * 1000 });
        }
      }
    } catch {
      // Storage errors should not prevent the relationship from being displayed.
    }
  }
  if (signal.aborted) throw new Error('Cancelled');
  return rows.map(row => ({
    id: row.relationship_id, status: row.status, direction: row.direction, createdAt: row.created_at,
    peer: {
      id: row.peer_id, name: row.full_name ?? '', university: row.university ?? '',
      degree: row.degree ?? '', degreeLevel: row.degree_level ?? '', major: row.academic_major ?? '',
      year: row.study_year ?? 0, avatarUrl: cache.get(row.avatar_path ?? '')?.url ?? '',
    },
  }));
}

export async function changeFriendship(action: FriendshipAction, peerId: string, relationshipId?: string) {
  const { error } = await supabase.rpc('change_friendship', {
    p_action: action,
    p_target: action === 'send' ? peerId : null,
    p_relationship_id: action === 'send' ? null : relationshipId,
  });
  if (error) throw error;
}
