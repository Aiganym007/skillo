import type { ChatMessage, ChatSummary } from '../types/index.ts';

export function badgeText(count: number) {
  return count > 99 ? '99+' : String(count);
}

export function messageLength(text: string) {
  return Array.from(text).length;
}

export function validMessage(text: string) {
  return !!text.trim() && messageLength(text.trim()) <= 4000;
}

export function mergeMessages(previous: ChatMessage[], incoming: ChatMessage[]) {
  const byId = new Map(previous.map(message => [message.id, message]));
  for (const message of incoming) {
    const existing = byId.get(message.id);
    if (!existing || message.change_no >= existing.change_no) byId.set(message.id, message);
  }
  return [...byId.values()].sort((a, b) => a.message_no - b.message_no || a.id.localeCompare(b.id));
}

export function filterChats(chats: ChatSummary[], query: string) {
  const term = query.normalize('NFKC').trim().toLowerCase();
  return chats.filter(chat => [chat.peer.name, chat.lastBody ?? ''].some(value => value.normalize('NFKC').toLowerCase().includes(term)))
    .sort((a, b) => Date.parse(b.lastAt) - Date.parse(a.lastAt) || a.id.localeCompare(b.id));
}

export function totalUnread(chats: ChatSummary[]) {
  return chats.reduce((total, chat) => total + chat.unread, 0);
}
