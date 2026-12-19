import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageCircle, Search, RefreshCw } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useApp } from '@/context/AppContext';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { DemoMessages } from '@/components/DemoMessages';
import { ChatPane } from '@/components/ChatPane';
import { badgeText, filterChats } from '@/services/chatLogic';
import type { ChatSummary } from '@/types';

function ConversationItem({ chat, selected, onOpen }: { chat: ChatSummary; selected: boolean; onOpen: () => void }) {
  const { t, language } = useLanguage();
  return <button type="button" onClick={onOpen} className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-primary-50 ${selected ? 'bg-primary-50' : ''}`}>
    <Avatar student={chat.peer} size="md" />
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-bold text-ink">{chat.peer.name}</p>
      <p className="truncate text-xs text-ink-muted">{chat.lastDeleted ? t('messages.deleted') : chat.lastBody ?? t('messages.noMessages')}</p>
    </div>
    <div className="flex shrink-0 flex-col items-end gap-1">
      <span className="text-[10px] text-ink-subtle">{new Intl.DateTimeFormat(language, { month: 'short', day: 'numeric' }).format(new Date(chat.lastAt))}</span>
      {chat.unread > 0 && <span className="rounded-full bg-primary-600 px-2 py-0.5 text-xs font-bold text-white" aria-label={t('messages.unreadCount').replace('{count}', String(chat.unread))}>{badgeText(chat.unread)}</span>}
    </div>
  </button>;
}

export function MessagesPage() {
  const { t } = useLanguage();
  const { messaging } = useApp();
  const [params, setParams] = useSearchParams();
  const [demo, setDemo] = useState(false);
  const [query, setQuery] = useState('');
  const attempts = useRef(new Map<string, { id: string; body: string; reply?: string }>());
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [openFailed, setOpenFailed] = useState(false);
  const [openRetry, setOpenRetry] = useState(0);
  const peerId = params.get('peer');
  const chatId = params.get('chat');
  const active = messaging.chats.find(chat => chat.id === chatId);
  const { begin } = messaging;
  useEffect(() => {
    if (!peerId) return;
    setDemo(false);
    setOpenFailed(false);
    let valid = true;
    void begin(peerId).then(id => {
      if (valid) setParams({ chat: id }, { replace: true });
    }).catch(() => { if (valid) setOpenFailed(true); });
    return () => { valid = false; };
  }, [peerId, begin, setParams, openRetry]);
  useEffect(() => { if (chatId) setDemo(false); }, [chatId]);

  const chats = useMemo(() => filterChats(messaging.chats, query), [messaging.chats, query]);
  const requests = chats.filter(chat => chat.mode === 'incoming');
  const regular = chats.filter(chat => chat.mode !== 'incoming');

  return <div className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h1 className="text-xl font-extrabold text-ink">{t('messages.title')}</h1>
        <p className="text-xs text-ink-muted" role="status">{t(demo ? 'messages.demoHint' : messaging.connection === 'connected' ? 'messages.connected' : messaging.connection === 'connecting' ? 'messages.connecting' : 'messages.offline')}</p>
      </div>
      <div className="flex gap-2">
        {!demo && <Button size="sm" variant="outline" onClick={() => void messaging.refresh()}><RefreshCw className="h-4 w-4" />{t('discover.refresh')}</Button>}
        <Button size="sm" variant="outline" onClick={() => {
          setDemo(value => !value);
          setParams({});
        }}>{t(demo ? 'messages.realMode' : 'messages.demoMode')}</Button>
      </div>
    </div>
    {demo ? <DemoMessages /> : <>
      {messaging.status === 'error' && <p role="alert" className="rounded-xl bg-error-light p-3 text-sm text-error">{t('messages.loadFailed')} <Button size="sm" variant="outline" onClick={() => void messaging.refresh()}>{t('common.retry')}</Button></p>}
      {openFailed && <p role="alert" className="rounded-xl bg-error-light p-3 text-sm text-error">{t('messages.blocked')} <Button size="sm" variant="outline" onClick={() => setOpenRetry(value => value + 1)}>{t('common.retry')}</Button></p>}
      <div className="grid h-[max(360px,calc(100dvh-13rem))] min-w-0 grid-cols-1 overflow-hidden rounded-2xl border border-gray-200 bg-white lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className={`min-h-0 overflow-y-auto border-r border-gray-100 p-2 ${active ? 'hidden lg:block' : 'block'}`}>
          <div className="relative m-1"><Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted" />
            <input className="input pl-9" aria-label={t('messages.searchChats')} placeholder={t('messages.searchChats')} value={query} onChange={e => setQuery(e.target.value)} />
          </div>
          {messaging.status === 'loading' && <p className="p-3 text-sm text-ink-muted" role="status">{t('common.loading')}</p>}
          {requests.length > 0 && <section>
            <h2 className="px-3 py-2 text-xs font-bold uppercase text-primary-600">{t('messages.requests')}</h2>
            {requests.map(chat => <ConversationItem key={chat.id} chat={chat} selected={chat.id === chatId} onOpen={() => setParams({ chat: chat.id })} />)}
          </section>}
          <h2 className="px-3 py-2 text-xs font-bold uppercase text-ink-muted">{t('messages.conversations')}</h2>
          {regular.map(chat => <ConversationItem key={chat.id} chat={chat} selected={chat.id === chatId} onOpen={() => setParams({ chat: chat.id })} />)}
          {messaging.status === 'ready' && !chats.length && <p className="p-3 text-sm text-ink-muted">{t(query.trim() ? 'messages.noMatches' : 'messages.noChats')}</p>}
        </aside>
        {active ? <ChatPane key={active.id} chat={active} draft={drafts[active.id] ?? ''} onDraft={value => setDrafts(previous => ({ ...previous, [active.id]: value }))}
          attemptId={(body, reply) => {
            const previous = attempts.current.get(active.id);
            if (previous && previous.body === body && previous.reply === reply) return previous.id;
            const id = crypto.randomUUID();
            attempts.current.set(active.id, { id, body, reply });
            return id;
          }}
          onSent={(body, id) => {
            if (attempts.current.get(active.id)?.id === id) attempts.current.delete(active.id);
            setDrafts(previous => previous[active.id] === body ? { ...previous, [active.id]: '' } : previous);
          }} onBack={() => setParams({})} />
          : <div className="hidden min-h-0 place-items-center p-4 lg:grid">
            <EmptyState icon={<MessageCircle className="h-7 w-7" />} title={t(peerId && !openFailed ? 'common.loading' : 'messages.empty')} />
          </div>}
      </div>
    </>}
  </div>;
}
