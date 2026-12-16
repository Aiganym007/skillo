import { useMemo, useState } from 'react';
import { Compass, Heart, MessageCircle, Search, Users2 } from 'lucide-react';
import type { TranslationKey } from '@/i18n/translations';
import type { MatchResult } from '@/types';
import { mockStudents } from '@/data/students';
import { computeMatch } from '@/services/matching';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/EmptyState';

function scoreColor(score: number) {
  if (score >= 80) return 'bg-success-light text-success';
  if (score >= 60) return 'bg-primary-50 text-primary-700';
  return 'bg-amber-50 text-amber-700';
}

function MatchCard({ result }: { result: MatchResult }) {
  const { student: s, score, sharedInterests, youCanLearn, youCanTeach, sharedDays } = result;
  const { connectedIds, connect, disconnect } = useApp();
  const { t, l } = useLanguage();
  const connected = connectedIds.includes(s.id);

  return (
    <article className="card flex flex-col p-5 transition hover:shadow-lift">
      <div className="flex items-start gap-4">
        <Avatar student={s} size="lg" to="/profile" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-bold text-ink">{s.name}</h3>
          <p className="mt-0.5 truncate text-xs text-ink-muted">
            {l(s.degree)} · {l("Year")} {s.year}
          </p>
          <p className="mt-0.5 truncate text-xs text-ink-subtle">{l(s.university)}</p>
        </div>
        <div className={`flex flex-col items-center rounded-2xl px-3 py-2 ${scoreColor(score)}`}>
          <span className="text-lg font-extrabold leading-none">{score}%</span>
          <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide">{t('discover.match')}</span>
        </div>
      </div>

      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-ink-muted">{l(s.bio)}</p>

      <div className="mt-4 space-y-2.5 text-sm">
        {sharedInterests.length > 0 && (
          <p className="flex flex-wrap items-center gap-1.5">
            <Heart className="h-3.5 w-3.5 text-rose-500" />
            <span className="text-ink-muted">{t('discover.sharedInterests')}:</span>
            {sharedInterests.map((x) => (
              <span key={x} className="chip bg-rose-50 capitalize text-rose-700">{l(x)}</span>
            ))}
          </p>
        )}
        {youCanLearn.length > 0 && (
          <p className="flex flex-wrap items-center gap-1.5">
            <span className="text-ink-muted">{t('discover.canTeachYou')}:</span>
            {youCanLearn.map((x) => (
              <span key={x} className="chip bg-primary-50 capitalize text-primary-700">{l(x)}</span>
            ))}
          </p>
        )}
        {youCanTeach.length > 0 && (
          <p className="flex flex-wrap items-center gap-1.5">
            <span className="text-ink-muted">{t('discover.wantsToLearn')}:</span>
            {youCanTeach.map((x) => (
              <span key={x} className="chip bg-emerald-50 capitalize text-emerald-700">{l(x)}</span>
            ))}
          </p>
        )}
        {sharedDays.length > 0 && (
          <p className="text-xs text-ink-subtle">{l("Free together")}: {sharedDays.map((d) => t(`weekdays.${d}` as TranslationKey)).join(', ')}</p>
        )}
      </div>

      <div className="mt-5 flex gap-2 border-t border-gray-100 pt-4">
        {connected ? (
          <Button variant="secondary" size="sm" className="flex-1" onClick={() => disconnect(s.id)}>
            <Heart className="h-4 w-4 fill-current" />
            {t('discover.connected')}
          </Button>
        ) : (
          <Button size="sm" className="flex-1" onClick={() => connect(s.id)}>
            <Heart className="h-4 w-4" />
            {t('common.connect')}
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          className="flex-1"
          onClick={() => {
            connect(s.id);
          }}
        >
          <MessageCircle className="h-4 w-4" />
          {t('friends.message')}
        </Button>
      </div>
    </article>
  );
}

export function DiscoverPage() {
  const { user } = useApp();
  const { t, l } = useLanguage();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'friends' | 'skills'>('all');

  const results = useMemo(() => {
    let list = mockStudents
      .filter((s) => s.id !== 'me')
      .map((s) => computeMatch(user, s))
      .sort((a, b) => b.score - a.score);

    if (filter === 'friends') list = list.filter((r) => r.sharedInterests.length > 0);
    if (filter === 'skills') list = list.filter((r) => r.youCanLearn.length > 0);
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (r) =>
          r.student.name.toLowerCase().includes(q) ||
          [r.student.degree, l(r.student.degree)].some((x) => x.toLowerCase().includes(q) || l(x).toLowerCase().includes(q)) ||
          [...r.student.interests, ...r.student.skillsToTeach].some((x) => x.toLowerCase().includes(q) || l(x).toLowerCase().includes(q))
      );
    }
    return list;
  }, [user, query, filter, l]);

  const filters: { key: typeof filter; label: string }[] = [
    { key: 'all', label: l("All students") },
    { key: 'friends', label: l("Shared interests") },
    { key: 'skills', label: l("Skill match") },
  ];

  return (
    <div>
      <PageHeader icon={Compass} title={t('discover.title')} subtitle={t('discover.subtitle')} />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <input
            className="input pl-10"
            placeholder={l("Search by name, skill or interest...")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="flex gap-1.5">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                filter === f.key ? 'bg-primary-600 text-white shadow-soft' : 'bg-white text-ink-muted hover:bg-primary-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {results.length === 0 ? (
        <EmptyState
          icon={<Users2 className="h-7 w-7" />}
          title={t('discover.empty')}
          description={l("Try a different search or add more interests to your profile.")}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {results.map((r) => (
            <MatchCard key={r.student.id} result={r} />
          ))}
        </div>
      )}
    </div>
  );
}
