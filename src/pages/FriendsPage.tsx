import { useMemo, useState } from 'react';
import { HeartHandshake, Check, X, MessageCircle, UserMinus, Clock, Send } from 'lucide-react';
import { mockFriendRequests } from '@/data/social';
import { getStudent } from '@/services/matching';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/EmptyState';

function FriendRow({ id, action }: { id: string; action?: React.ReactNode }) {
  const { l } = useLanguage();
  const student = getStudent(id);
  if (!student) return null;
  return (
    <div className="flex items-center gap-3 rounded-xl border border-gray-100 p-3 transition hover:border-primary-200">
      <Avatar student={student} size="md" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-ink">{student.name}</p>
        <p className="truncate text-xs text-ink-muted">{l(student.degree)} · {l("Year")} {student.year}</p>
      </div>
      <div className="flex shrink-0 gap-2">{action}</div>
    </div>
  );
}

export function FriendsPage() {
  const { connect, disconnect, connectedIds } = useApp();
  const { t, l } = useLanguage();
  const [requests, setRequests] = useState(mockFriendRequests);
  const [tab, setTab] = useState<'all' | 'incoming' | 'outgoing'>('all');

  const friends = connectedIds;

  const respond = (id: string, accept: boolean) => {
    setRequests((prev) => {
      const req = prev.find((r) => r.id === id);
      if (accept && req) connect(req.studentId);
      return prev.filter((r) => r.id !== id);
    });
  };

  const visibleRequests = useMemo(
    () => (tab === 'all' ? requests : requests.filter((r) => r.direction === tab)),
    [requests, tab]
  );

  return (
    <div>
      <PageHeader icon={HeartHandshake} title={t('friends.title')} subtitle={t('friends.subtitle')} />

      {/* Friend requests */}
      <section className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold text-ink">{t('friends.requests')}</h2>
          <div className="flex gap-1.5">
            {(['all', 'incoming', 'outgoing'] as const).map((k) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  tab === k ? 'bg-primary-600 text-white' : 'bg-white text-ink-muted hover:bg-primary-50'
                }`}
              >
                {k === 'all' ? t('friends.all') : k === 'incoming' ? t('friends.incoming') : t('friends.outgoing')}
              </button>
            ))}
          </div>
        </div>
        {visibleRequests.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-gray-200 bg-white/60 px-4 py-6 text-center text-sm text-ink-muted">
            {t('friends.noRequests')}
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {visibleRequests.map((r) => {
              const s = getStudent(r.studentId);
              return (
                <div key={r.id} className="card p-4">
                  <div className="flex items-start gap-3">
                    <Avatar student={s} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">{s?.name}</p>
                      <p className="line-clamp-2 text-xs leading-relaxed text-ink-muted">{l(r.message)}</p>
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-ink-subtle">
                        <Clock className="h-3 w-3" /> {l(r.date)} · {r.direction === 'incoming' ? t('friends.incoming') : t('friends.outgoing')}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    {r.direction === 'incoming' ? (
                      <>
                        <Button size="sm" className="flex-1" onClick={() => respond(r.id, true)}>
                          <Check className="h-4 w-4" /> {t('friends.accept')}
                        </Button>
                        <Button size="sm" variant="outline" className="flex-1" onClick={() => respond(r.id, false)}>
                          <X className="h-4 w-4" /> {t('friends.decline')}
                        </Button>
                      </>
                    ) : (
                      <span className="chip bg-surface text-ink-muted">
                        <Send className="h-3 w-3" /> {l("Awaiting reply")}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Friends list */}
      <section>
        <h2 className="mb-3 font-bold text-ink">
          {t('friends.all')} <span className="text-ink-muted">({friends.length})</span>
        </h2>
        {friends.length === 0 ? (
          <EmptyState
            icon={<HeartHandshake className="h-7 w-7" />}
            title={t('friends.empty')}
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {friends.map((id) => (
              <FriendRow
                key={id}
                id={id}
                action={
                  <>
                    <Button size="sm" variant="secondary">
                      <MessageCircle className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => disconnect(id)} aria-label={l("Remove friend")}>
                      <UserMinus className="h-4 w-4" />
                    </Button>
                  </>
                }
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
