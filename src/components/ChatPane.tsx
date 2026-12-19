import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, CheckCheck, CornerUpLeft, Pencil, Search, Send, Trash2, X } from 'lucide-react';
import type { ChatMessage, ChatSummary } from '@/types';
import type { TranslationKey } from '@/i18n/translations';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { useChatThread } from '@/hooks/useChatThread';
import { useChatTyping } from '@/hooks/useChatTyping';
import { loadMessagePage, loadReplyTargets, markChatRead, modifyChatMessage, sendChatMessage } from '@/lib/messaging';
import { mergeMessages, messageLength, validMessage } from '@/services/chatLogic';
import { educationDescription } from '@/services/educationDisplay';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { PeerProfileModal } from './PeerProfileModal';

function errorKey(error: unknown): TranslationKey {
  const message = typeof error === 'object' && error && 'message' in error ? error.message : '';
  if (message === 'chat_rate') return 'messages.rateLimit';
  if (message === 'chat_forbidden') return 'messages.blocked';
  if (message === 'chat_changed') return 'messages.changed';
  return 'messages.sendFailed';
}

function Bubble({ message, parent, mine, ownId, read, canEdit, canReply, busy, onReply, onEdit, onDelete }: {
  message: ChatMessage; parent?: ChatMessage; mine: boolean; ownId: string; read: boolean;
  canEdit: boolean; canReply: boolean; busy: boolean; onReply: () => void; onEdit: () => void; onDelete: () => void;
}) {
  const { t, language } = useLanguage();
  const text = message.deleted_at ? t('messages.deleted') : message.body;
  return <div className={`group flex min-w-0 ${mine ? 'justify-end' : 'justify-start'}`} id={'message-' + message.id}>
    <div className={`min-w-0 max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-soft sm:max-w-[76%] ${mine ? 'rounded-br-md bg-primary-600 text-white' : 'rounded-bl-md bg-white text-ink'}`}>
      {message.reply_to && !message.deleted_at && <div className={`mb-1.5 rounded-lg border-l-2 px-2 py-1 text-xs ${mine ? 'border-white/60 bg-white/15' : 'border-primary-400 bg-primary-50 text-primary-800'}`}>
        <span className="block font-semibold">{t(parent?.sender_id === ownId ? 'messages.you' : 'messages.reply')}</span>
        <span className="line-clamp-2 break-words">{parent ? parent.deleted_at ? t('messages.deleted') : parent.body : t('messages.earlierMessage')}</span>
      </div>}
      <p className={`whitespace-pre-wrap [overflow-wrap:anywhere] ${message.deleted_at ? 'italic opacity-75' : ''}`}>{text}</p>
      <div className={`mt-1 flex flex-wrap items-center justify-end gap-1.5 text-[10px] ${mine ? 'text-primary-100' : 'text-ink-subtle'}`}>
        {message.edited_at && !message.deleted_at && <span>{t('messages.edited')}</span>}
        <span>{new Intl.DateTimeFormat(language, { timeStyle: 'short' }).format(new Date(message.created_at))}</span>
        {mine && !message.deleted_at && <span className="flex items-center gap-0.5" aria-label={t(read ? 'messages.read' : 'messages.sent')}>
          {read ? <CheckCheck className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}{t(read ? 'messages.read' : 'messages.sent')}
        </span>}
      </div>
      {!message.deleted_at && <div className={`mt-1 flex flex-wrap justify-end gap-1 ${mine ? 'text-white' : 'text-ink-muted'}`}>
        {canReply && <button type="button" disabled={busy} className="rounded p-1 hover:bg-black/10 disabled:opacity-50" aria-label={t('messages.reply')} title={t('messages.reply')} onClick={onReply}><CornerUpLeft className="h-3.5 w-3.5" /></button>}
        {mine && canEdit && <button type="button" disabled={busy} className="rounded p-1 hover:bg-black/10 disabled:opacity-50" aria-label={t('common.edit')} title={t('common.edit')} onClick={onEdit}><Pencil className="h-3.5 w-3.5" /></button>}
        {mine && <button type="button" disabled={busy} className="rounded p-1 hover:bg-black/10 disabled:opacity-50" aria-label={t('messages.delete')} title={t('messages.delete')} onClick={onDelete}><Trash2 className="h-3.5 w-3.5" /></button>}
      </div>}
    </div>
  </div>;
}

export function ChatPane({ chat, draft, onDraft, attemptId, onSent, onBack }: {
  chat: ChatSummary; draft: string; onDraft: (value: string) => void;
  attemptId: (body: string, reply?: string) => string; onSent: (body: string, id: string) => void; onBack: () => void;
}) {
  const { user, messaging, friendships } = useApp();
  const { t, l, language } = useLanguage();
  const { refresh: refreshChats, reconnect } = messaging;
  const thread = useChatThread(chat.id, chat.version, messaging.reconnect);
  const typing = useChatTyping(chat.id, user.id, chat.peer.id, chat.mode === 'friends' && messaging.connection === 'connected');
  const [peerOpen, setPeerOpen] = useState(false);
  const [reply, setReply] = useState<ChatMessage>();
  const [editing, setEditing] = useState<ChatMessage>();
  const [editText, setEditText] = useState('');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<TranslationKey>();
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState<ChatMessage[]>([]);
  const [searchBusy, setSearchBusy] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [moreSearch, setMoreSearch] = useState(false);
  const [replyTargets, setReplyTargets] = useState<ChatMessage[]>([]);
  const [newMessages, setNewMessages] = useState(0);
  const [nearBottom, setNearBottom] = useState(true);
  const [focused, setFocused] = useState(() => !document.hidden && document.hasFocus());
  const scroll = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const live = useRef(false);
  const lock = useRef(false);
  const lastRead = useRef(0);
  const latest = useRef<number>();
  const near = useRef(true);
  const prepend = useRef<{ top: number; height: number }>();
  const searchRequest = useRef<AbortController>();

  const canSend = chat.mode === 'friends' || chat.mode === 'intro';
  const searching = !!search.trim();
  const displayed = searching ? searchResults : thread.messages;

  useEffect(() => {
    live.current = true;
    const focus = () => setFocused(!document.hidden && document.hasFocus());
    window.addEventListener('focus', focus);
    window.addEventListener('blur', focus);
    document.addEventListener('visibilitychange', focus);
    return () => {
      live.current = false;
      searchRequest.current?.abort();
      window.removeEventListener('focus', focus);
      window.removeEventListener('blur', focus);
      document.removeEventListener('visibilitychange', focus);
    };
  }, []);

  const jump = useCallback(() => {
    const el = scroll.current;
    if (el) el.scrollTop = el.scrollHeight;
    near.current = true;
    setNearBottom(true);
    setNewMessages(0);
  }, []);

  useLayoutEffect(() => {
    const el = scroll.current;
    if (!el || searching || thread.status === 'loading') return;
    const newest = thread.messages[thread.messages.length - 1]?.message_no ?? 0;
    if (prepend.current) {
      el.scrollTop = prepend.current.top + el.scrollHeight - prepend.current.height;
      prepend.current = undefined;
    } else if (latest.current === undefined || (newest > latest.current && near.current)) {
      jump();
    } else if (newest > latest.current) {
      const unseen = thread.messages.filter(message => message.message_no > latest.current! && message.sender_id !== user.id).length;
      if (unseen) setNewMessages(count => count + unseen);
    }
    latest.current = newest;
  }, [thread.messages, thread.status, searching, jump, user.id]);

  useEffect(() => {
    if (!focused || !nearBottom || searching || thread.status !== 'ready') return;
    const through = thread.messages[thread.messages.length - 1]?.message_no ?? 0;
    if (through <= chat.readThrough || through <= lastRead.current) return;
    lastRead.current = through;
    void markChatRead(chat.id, through).then(() => {
      if (live.current) void refreshChats();
    }).catch(() => {
      if (live.current && lastRead.current === through) lastRead.current = 0;
    });
  }, [focused, nearBottom, searching, thread.status, thread.messages, chat.id, chat.readThrough, refreshChats, reconnect]);

  useEffect(() => {
    if (!searching) { setSearchResults([]); setSearchBusy(false); setSearchFailed(false); return; }
    const request = new AbortController();
    searchRequest.current?.abort();
    searchRequest.current = request;
    setSearchBusy(true);
    setSearchFailed(false);
    const timer = window.setTimeout(() => {
      void loadMessagePage(chat.id, request.signal, { search: search.trim() }).then(rows => {
        if (!request.signal.aborted) {
          setSearchResults(mergeMessages([], rows));
          setMoreSearch(rows.length === 50);
        }
      }).catch(() => { if (!request.signal.aborted) setSearchFailed(true); })
        .finally(() => { if (!request.signal.aborted) setSearchBusy(false); });
    }, 220);
    return () => { request.abort(); window.clearTimeout(timer); };
  }, [chat.id, chat.version, reconnect, search, searching]);

  useEffect(() => { if (!searching) jump(); }, [searching, jump]);

  async function olderSearch() {
    if (searchBusy || !searchResults.length) return;
    const request = new AbortController();
    searchRequest.current?.abort();
    searchRequest.current = request;
    setSearchBusy(true);
    try {
      const rows = await loadMessagePage(chat.id, request.signal, { search: search.trim(), before: searchResults[0].message_no });
      if (!request.signal.aborted) {
        setSearchResults(previous => mergeMessages(previous, rows));
        setMoreSearch(rows.length === 50);
      }
    } catch { if (!request.signal.aborted) setSearchFailed(true); }
    finally { if (!request.signal.aborted) setSearchBusy(false); }
  }

  const missingReplies = useMemo(() => {
    const present = new Set([...thread.messages, ...searchResults].map(message => message.id));
    return [...new Set(displayed.flatMap(message => message.reply_to && !present.has(message.reply_to) ? [message.reply_to] : []))].sort().join(',');
  }, [displayed, thread.messages, searchResults]);
  useEffect(() => {
    if (!missingReplies) { setReplyTargets([]); return; }
    const request = new AbortController();
    void loadReplyTargets(chat.id, missingReplies.split(','), request.signal).then(rows => {
      if (!request.signal.aborted) setReplyTargets(rows);
    }).catch(() => { if (!request.signal.aborted) setReplyTargets([]); });
    return () => request.abort();
  }, [chat.id, chat.version, missingReplies]);
  const byId = useMemo(() => new Map(mergeMessages(replyTargets, [...thread.messages, ...searchResults]).map(message => [message.id, message])), [replyTargets, thread.messages, searchResults]);

  async function submit() {
    const text = editing ? editText : draft;
    if (!validMessage(text) || lock.current || !canSend || (editing && chat.mode !== 'friends')) return;
    lock.current = true;
    setBusy(true);
    setFailure(undefined);
    typing.stop();
    try {
      if (editing) {
        const updated = await modifyChatMessage(editing, 'edit', text);
        if (live.current) {
          if (thread.messages.some(message => message.id === updated.id)) thread.merge([updated]);
          setEditing(undefined);
          setEditText('');
        }
      } else {
        const id = attemptId(text, reply?.id);
        const message = await sendChatMessage(chat.id, id, text, reply?.id);
        onSent(text, id);
        if (live.current) {
          setReply(undefined);
          setSearch('');
          near.current = true;
          thread.merge([message]);
          jump();
        }
      }
    } catch (error) {
      if (live.current) setFailure(errorKey(error));
    } finally {
      lock.current = false;
      if (live.current) {
        setBusy(false);
        void messaging.refresh();
      }
    }
  }

  async function remove(message: ChatMessage) {
    if (lock.current || !window.confirm(t('messages.confirmDelete'))) return;
    lock.current = true;
    setBusy(true);
    setFailure(undefined);
    try {
      const updated = await modifyChatMessage(message, 'delete');
      if (live.current) {
        if (thread.messages.some(row => row.id === updated.id)) thread.merge([updated]);
        if (editing?.id === updated.id) setEditing(undefined);
      }
    } catch (error) { if (live.current) setFailure(errorKey(error)); }
    finally {
      lock.current = false;
      if (live.current) { setBusy(false); void messaging.refresh(); }
    }
  }

  const modeText: Record<ChatSummary['mode'], TranslationKey> = {
    friends: 'messages.friendsHint', intro: 'messages.introHint', incoming: 'messages.incomingHint', waiting: 'messages.waitingHint', closed: 'messages.closedHint',
  };
  const text = editing ? editText : draft;
  function startReply(message: ChatMessage) {
    setEditing(undefined);
    setReply(message);
    composer.current?.focus();
  }
  return <div className="flex min-h-0 min-w-0 flex-col">
    <header className="flex shrink-0 items-center gap-3 border-b border-gray-200 bg-white px-3 py-2">
      <button type="button" aria-label={l('Back')} className="rounded-lg p-1.5 text-ink-muted lg:hidden" onClick={onBack}><ArrowLeft className="h-5 w-5" /></button>
      <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setPeerOpen(true)}>
        <Avatar student={chat.peer} size="sm" /><span className="min-w-0"><span className="block truncate text-sm font-bold">{chat.peer.name}</span>
          <span className="block truncate text-xs text-ink-muted">{typing.typing ? t('messages.typing') : educationDescription(chat.peer, language)}</span>
        </span>
      </button>
      <div className="relative min-w-0 max-w-36 sm:max-w-48">
        <Search className="pointer-events-none absolute left-2.5 top-3 h-3.5 w-3.5 text-ink-muted" />
        <input aria-label={t('messages.searchThread')} className="input py-2.5 pl-8 text-xs" placeholder={t('messages.searchThread')} value={search} onChange={e => setSearch(e.target.value)} />
      </div>
    </header>
    {chat.mode !== 'friends' && <div className="shrink-0 space-y-2 border-b border-primary-100 bg-primary-50 p-3 text-xs text-primary-800">
      {t(modeText[chat.mode])}
      {chat.mode === 'incoming' && friendships.actionFailed && <p role="alert" className="text-error">{t('friends.actionFailed')}</p>}
      {chat.mode === 'incoming' && chat.relationshipId && <div className="flex gap-2">
        {(['accept', 'decline'] as const).map(action => <Button key={action} size="sm" variant={action === 'accept' ? 'primary' : 'outline'} disabled={!!friendships.busyPeer}
          onClick={async () => {
            await friendships.act(action, chat.peer.id, chat.relationshipId!);
            await messaging.refresh();
          }}>{t(action === 'accept' ? 'friends.accept' : 'friends.decline')}</Button>)}
      </div>}
    </div>}
    <div ref={scroll} data-testid="chat-scroll" className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-surface px-3 py-4 sm:px-5"
      onScroll={() => {
        const el = scroll.current;
        if (!el || searching) return;
        near.current = el.scrollHeight - el.scrollTop - el.clientHeight < 100;
        setNearBottom(near.current);
        if (near.current) setNewMessages(0);
      }}>
      {(searching ? moreSearch : thread.hasOlder) && <div className="text-center"><Button variant="outline" size="sm" disabled={searchBusy || thread.loadingOlder} onClick={() => {
        if (searching) void olderSearch();
        else void thread.older(() => { if (scroll.current) prepend.current = { top: scroll.current.scrollTop, height: scroll.current.scrollHeight }; });
      }}>{t(searchBusy || thread.loadingOlder ? 'common.loading' : 'messages.older')}</Button></div>}
      {(thread.status === 'loading' || searchBusy) && <p role="status" className="text-center text-sm text-ink-muted">{t('common.loading')}</p>}
      {(thread.status === 'error' || searchFailed) && <div role="alert" className="rounded-xl bg-error-light p-3 text-sm text-error">{t('messages.loadFailed')} <Button size="sm" variant="outline" onClick={() => { thread.retry(); void messaging.refresh(); }}>{t('common.retry')}</Button></div>}
      {!displayed.length && thread.status === 'ready' && !searchBusy && <p className="py-6 text-center text-sm text-ink-muted">{t(searching ? 'messages.noMatches' : 'messages.noMessages')}</p>}
      {displayed.map((message, index) => {
        const date = new Date(message.created_at).toDateString();
        const firstOfDay = index === 0 || new Date(displayed[index - 1].created_at).toDateString() !== date;
        const mine = message.sender_id === user.id;
        return <div key={message.id} className="space-y-3">
          {firstOfDay && <div className="text-center"><span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink-muted">{new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(new Date(message.created_at))}</span></div>}
          <Bubble message={message} parent={message.reply_to ? byId.get(message.reply_to) : undefined} mine={mine} ownId={user.id}
            read={chat.peerReadThrough >= message.message_no} canEdit={chat.mode === 'friends'} canReply={canSend} busy={busy}
            onReply={() => startReply(message)} onEdit={() => { setReply(undefined); setEditing(message); setEditText(message.body ?? ''); composer.current?.focus(); }}
            onDelete={() => void remove(message)} />
        </div>;
      })}
    </div>
    {!searching && newMessages > 0 && <div className="bg-surface text-center"><Button size="sm" onClick={jump}>{t('messages.newMessages').replace('{count}', String(newMessages))}</Button></div>}
    <div className="shrink-0 border-t border-gray-200 bg-white p-3">
      {failure && <p role="alert" className="mb-2 rounded-lg bg-error-light p-2 text-xs text-error">{t(failure)}</p>}
      {typing.typing && <p role="status" className="mb-1 text-xs text-ink-muted">{t('messages.typing')}</p>}
      {(reply || editing) && <div className="mb-2 flex items-center justify-between gap-2 rounded-lg bg-primary-50 p-2 text-xs text-primary-800">
        <span className="min-w-0 truncate">{t(editing ? 'common.edit' : 'messages.reply')} · {(editing ?? reply)?.body}</span>
        <button type="button" aria-label={t('common.cancel')} onClick={() => { setReply(undefined); setEditing(undefined); }}><X className="h-4 w-4" /></button>
      </div>}
      <form className="flex items-end gap-2" onSubmit={e => { e.preventDefault(); void submit(); }}>
        <textarea ref={composer} aria-label={t('messages.placeholder')} className="input min-w-0 flex-1 resize-none" rows={2} maxLength={8000}
          placeholder={t('messages.placeholder')} disabled={!canSend || busy} value={text}
          onBlur={typing.stop}
          onChange={e => { if (editing) setEditText(e.target.value); else { onDraft(e.target.value); typing.input(e.target.value); } }}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void submit(); } }} />
        <Button type="submit" disabled={!canSend || busy || !validMessage(text)} aria-label={t(editing ? 'common.save' : 'common.send')}><Send className="h-4 w-4" /></Button>
      </form>
      <div className="mt-1 flex justify-between text-[10px] text-ink-subtle"><span>{t('messages.enterHint')}</span><span className={messageLength(text.trim()) > 4000 ? 'text-error' : ''}>{messageLength(text.trim())}/4000</span></div>
    </div>
    {peerOpen && <PeerProfileModal peerId={chat.peer.id} onClose={() => setPeerOpen(false)} />}
  </div>;
}
