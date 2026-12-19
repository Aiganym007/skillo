import { supabase } from './supabase';
import type { ChatMessage, ChatSummary, DiscoverStudent, FriendshipPeer } from '@/types';

interface ChatRow {
  id: string;
  peer_id: string;
  full_name: string | null;
  university: string | null;
  degree: string | null;
  degree_level: FriendshipPeer['degreeLevel'] | null;
  academic_major: string | null;
  study_year: number | null;
  avatar_path: string | null;
  last_body: string | null;
  last_at: string;
  last_sender: string | null;
  last_deleted: boolean;
  unread_count: number;
  read_through: number;
  peer_read_through: number;
  version: number;
  mode: ChatSummary['mode'];
  relationship_id: string | null;
  has_messages: boolean;
}
export type ChatAvatarCache = Map<string, { url: string; expires: number }>;

async function avatarUrls(paths: string[], cache: ChatAvatarCache, signal: AbortSignal) {
  const missing = [...new Set(paths)].filter(path => (cache.get(path)?.expires ?? 0) < Date.now());
  for (let offset = 0; offset < missing.length; offset += 100) {
    if (signal.aborted) throw new Error('Cancelled');
    try {
      const { data } = await supabase.storage.from('avatars').createSignedUrls(missing.slice(offset, offset + 100), 900);
      if (signal.aborted) throw new Error('Cancelled');
      for (const item of data ?? []) {
        if (item.path && item.signedUrl && !item.error) cache.set(item.path, { url: item.signedUrl, expires: Date.now() + 12 * 60000 });
      }
    } catch {
      // The existing Avatar component displays initials if Storage fails.
    }
  }
  if (signal.aborted) throw new Error('Cancelled');
}
function pathFor(id: string, path: string | null) {
  return path?.startsWith(id + '/') ? path : '';
}

export async function loadChats(signal: AbortSignal, cache: ChatAvatarCache): Promise<ChatSummary[]> {
  const rows: ChatRow[] = [];
  let after: string | null = null;
  while (!signal.aborted) {
    const { data, error } = await supabase.rpc('list_chats', { p_after: after }).abortSignal(signal);
    if (error) throw error;
    const page = data as ChatRow[];
    if (!page.length) break;
    rows.push(...page);
    const next = page[page.length - 1].id;
    if (next === after) throw new Error('Invalid chat cursor');
    after = next;
  }
  if (signal.aborted) throw new Error('Cancelled');
  const paths = rows.flatMap(row => pathFor(row.peer_id, row.avatar_path) ? [row.avatar_path!] : []);
  for (const [path, entry] of cache) if (entry.expires <= Date.now()) cache.delete(path);
  await avatarUrls(paths, cache, signal);
  return rows.map(row => ({
    id: row.id,
    peer: {
      id: row.peer_id, name: row.full_name ?? '', university: row.university ?? '',
      degree: row.degree ?? '', degreeLevel: row.degree_level ?? '', major: row.academic_major ?? '',
      year: row.study_year ?? 0, avatarUrl: cache.get(pathFor(row.peer_id, row.avatar_path))?.url ?? '',
    },
    lastBody: row.last_body, lastAt: row.last_at, lastSender: row.last_sender, lastDeleted: row.last_deleted,
    unread: Number(row.unread_count), readThrough: Number(row.read_through), peerReadThrough: Number(row.peer_read_through),
    version: Number(row.version), mode: row.mode, relationshipId: row.relationship_id, hasMessages: row.has_messages,
  }));
}

export async function openChat(peerId: string): Promise<string> {
  const { data, error } = await supabase.rpc('open_chat', { p_peer: peerId });
  if (error) throw error;
  if (typeof data !== 'string') throw new Error('Invalid conversation');
  return data;
}

export async function loadMessagePage(conversationId: string, signal: AbortSignal, options: { before?: number; changedAfter?: number; search?: string } = {}) {
  const { data, error } = await supabase.rpc('chat_message_page', {
    p_conversation: conversationId, p_before: options.before ?? null,
    p_changed_after: options.changedAfter ?? null, p_search: options.search ?? null,
  }).abortSignal(signal);
  if (error) throw error;
  return data as ChatMessage[];
}

export async function sendChatMessage(conversationId: string, id: string, body: string, reply?: string) {
  const { data, error } = await supabase.rpc('send_chat_message', {
    p_conversation: conversationId, p_id: id, p_body: body.trim(), p_reply: reply ?? null,
  });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.id) throw new Error('Invalid message response');
  return row as ChatMessage;
}

export async function modifyChatMessage(message: ChatMessage, action: 'edit' | 'delete', body?: string) {
  const { data, error } = await supabase.rpc('modify_chat_message', {
    p_id: message.id, p_action: action, p_body: body?.trim() ?? null, p_expected_change: message.change_no,
  });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.id) throw new Error('Invalid message response');
  return row as ChatMessage;
}

export async function markChatRead(conversationId: string, through: number) {
  const { error } = await supabase.rpc('read_chat', { p_conversation: conversationId, p_through: through });
  if (error) throw error;
}

export async function loadChatPeer(peerId: string, signal: AbortSignal, cache: ChatAvatarCache) {
  const { data, error } = await supabase.rpc('chat_peer_profile', { p_peer: peerId }).abortSignal(signal);
  if (error) throw error;
  const path = pathFor(peerId, data.avatar_path);
  if (path) await avatarUrls([path], cache, signal);
  return {
    id: data.id, name: data.name ?? '', university: data.university ?? '', degree: data.degree ?? '',
    degreeLevel: data.degreeLevel ?? '', major: data.major ?? '', year: data.year ?? 0, bio: data.bio ?? '',
    interests: data.interests ?? [], skillsToTeach: data.skillsToTeach ?? [], skillsToLearn: data.skillsToLearn ?? [],
    avatarUrl: cache.get(path)?.url ?? '',
  } as Pick<DiscoverStudent, 'id' | 'name' | 'university' | 'degree' | 'degreeLevel' | 'major' | 'year' | 'bio' | 'avatarUrl' | 'interests' | 'skillsToTeach' | 'skillsToLearn'>;
}

export async function loadReplyTargets(conversationId: string, ids: string[], signal: AbortSignal) {
  const { data, error } = await supabase.from('chat_messages').select('*')
    .eq('conversation_id', conversationId).in('id', ids.slice(0, 100)).abortSignal(signal);
  if (error) throw error;
  return data as ChatMessage[];
}
