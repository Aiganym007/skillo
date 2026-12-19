import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, ArrowLeft } from 'lucide-react';
import { mockConversations } from '@/data/social';
import { getStudent } from '@/services/matching';
import { useLanguage } from '@/context/LanguageContext';
import { Avatar } from '@/components/Avatar';
import { EmptyState } from '@/components/EmptyState';

export function DemoMessages() {
  const { t, l } = useLanguage();
  const [conversations, setConversations] = useState(mockConversations);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [unread, setUnread] = useState<Record<string, number>>({ c1: 2, c3: 1 });
  const [mobileOpen, setMobileOpen] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const active = conversations.find((c) => c.id === activeId) ?? null;
  const partner = active ? getStudent(active.participantIds.find((p) => p !== 'me') ?? '') : undefined;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [active?.messages.length, activeId]);

  const send = () => {
    const text = draft.trim();
    if (!text || !active) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === active.id
          ? {
              ...c,
              messages: [
                ...c.messages,
                { id: `m${Date.now()}`, conversationId: c.id, senderId: 'me', text, time: 'Just now' },
              ],
            }
          : c
      )
    );
    setDraft('');
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200/70">
      <div className="grid h-[max(360px,calc(100dvh-12rem))] grid-cols-1 lg:grid-cols-[320px_1fr] lg:px-0">
        {/* Conversation list */}
        <div
          className={`overflow-y-auto border-r border-gray-200/70 bg-white px-2 py-3 lg:px-3 ${
            mobileOpen ? 'hidden' : 'block'
          } ${active ? 'hidden lg:block' : ''}`}
        >
          <div className="px-3 pb-2 lg:hidden">
            <h1 className="text-lg font-extrabold text-ink">{t('messages.title')}</h1>
          </div>
          {conversations.map((c) => {
            const other = getStudent(c.participantIds.find((p) => p !== 'me') ?? '');
            if (!other) return null;
            const last = c.messages[c.messages.length - 1];
            return (
              <button
                key={c.id}
                onClick={() => {
                  setActiveId(c.id);
                  setUnread(prev => ({ ...prev, [c.id]: 0 }));
                  setMobileOpen(true);
                }}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl p-3 text-left transition hover:bg-primary-50/70 ${
                  activeId === c.id ? 'bg-primary-50' : ''
                }`}
              >
                <Avatar student={other} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-ink">{other.name}</p>
                  <p className="truncate text-xs text-ink-muted">{last ? (last.id.startsWith("cm") ? l(last.text) : last.text) : ""}</p>
                </div>
                {!!unread[c.id] && <span className="chip bg-primary-600 text-white">{unread[c.id]}</span>}
              </button>
            );
          })}
        </div>

        {/* Chat pane */}
        <div className={`flex min-h-0 flex-col ${active ? 'flex' : 'hidden lg:flex'}`}>
          {active && partner ? (
            <>
              <div className="flex h-14 items-center gap-3 border-b border-gray-200/70 bg-white px-4">
                <button
                  onClick={() => {
                    setActiveId(null);
                    setMobileOpen(false);
                  }}
                  className="cursor-pointer rounded-lg p-1.5 text-ink-muted hover:bg-gray-100 lg:hidden"
                  aria-label={l("Back")}
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <Avatar student={partner} size="sm" />
                <div>
                  <p className="text-sm font-bold text-ink">{partner.name}</p>
                  <p className="text-xs text-ink-muted">{l(partner.degree)}</p>
                </div>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto bg-surface px-4 py-5">
                {active.messages.map((m) => {
                  const mine = m.senderId === 'me';
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-soft ${
                          mine ? 'rounded-br-md bg-primary-600 text-white' : 'rounded-bl-md bg-white text-ink'
                        }`}
                      >
                        <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.id.startsWith("cm") ? l(m.text) : m.text}</p>
                        <span className={`mt-1 block text-right text-[10px] ${mine ? 'text-primary-200' : 'text-ink-subtle'}`}>
                          {l(m.time)}
                        </span>
                      </div>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>
              <div className="border-t border-gray-200/70 bg-white p-3">
                <div className="flex gap-2">
                  <input
                    className="input min-w-0 flex-1"
                    placeholder={t('messages.placeholder')}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && send()}
                  />
                  <button
                    onClick={send}
                    disabled={!draft.trim()}
                    className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl bg-primary-600 text-white transition hover:bg-primary-700 disabled:opacity-50"
                    aria-label={t('common.send')}
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="grid flex-1 place-items-center px-6">
              <EmptyState
                icon={<MessageCircle className="h-7 w-7" />}
                title={t('messages.empty')}
                description={l("Pick a conversation from the left to continue chatting.")}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
