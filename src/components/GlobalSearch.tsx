import { matchesMeetupQuery, formatMeetupDate, meetupStatus } from '@/services/meetupLogic';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, User, Wrench, CalendarDays, MessageCircle } from 'lucide-react';
import { mockStudents } from '@/data/students';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import type { TranslationKey } from '@/i18n/translations';

type Category = 'students' | 'skills' | 'meetups' | 'messages';

interface Result {
  type: Category;
  label: string;
  sublabel: string;
  to?: string;
}

const categoryLabels: Record<Category, TranslationKey> = {
  students: 'common.students',
  skills: 'common.skills',
  meetups: 'common.meetups',
  messages: 'nav.messages',
};

const categoryIcons: Record<Category, typeof User> = {
  students: User,
  skills: Wrench,
  meetups: CalendarDays,
  messages: MessageCircle,
};

export function GlobalSearch() {
  const { t, l, language } = useLanguage();
  const { meetupState, messaging } = useApp();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const results = useMemo<Result[]>(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];

    const students: Result[] = mockStudents
      .filter((s) => s.id !== 'me' && [s.name, s.university, l(s.university), s.degree, l(s.degree), ...s.interests, ...s.interests.map(l)].some((x) => x.toLowerCase().includes(q)))
      .slice(0, 3)
      .map((s) => ({ type: 'students', label: s.name, sublabel: `${l(s.degree)} · ${l("Year")} ${s.year}`, to: '/profile' }));

    const skills: Result[] = Array.from(
      new Set(
        mockStudents
          .filter((s) => s.id !== 'me')
          .flatMap((s) => [...s.skillsToTeach, ...s.skillsToLearn])
      )
    )
      .filter((sk) => (sk.toLowerCase().includes(q) || l(sk).toLowerCase().includes(q)))
      .slice(0, 3)
      .map((sk) => ({ type: 'skills', label: l(sk), sublabel: l('Tap to see matching students'), to: '/discover' }));

    const meetupResults: Result[] = meetupState.status === 'ready' ? meetupState.items
      .filter(m => meetupStatus(m, meetupState.now) === 'upcoming' && matchesMeetupQuery(m, query))
      .slice(0, 3)
      .map(m => ({ type: 'meetups', label: m.title, sublabel: formatMeetupDate(m.startsAt, language), to: `/meetups?meetup=${m.id}` })) : [];

    const conversations: Result[] = messaging.chats
      .filter(chat => chat.peer.name.toLowerCase().includes(q))
      .slice(0, 3)
      .map(chat => ({ type: 'messages', label: chat.peer.name, sublabel: t('nav.messages'), to: '/messages?chat=' + chat.id }));
    return [...students, ...skills, ...meetupResults, ...conversations];
  }, [query, meetupState.items, meetupState.status, meetupState.now, messaging.chats, t, l, language]);

  const grouped = useMemo(() => {
    const map = new Map<Category, Result[]>();
    results.forEach((r) => {
      const list = map.get(r.type) ?? [];
      list.push(r);
      map.set(r.type, list);
    });
    return map;
  }, [results]);

  return (
    <div ref={ref} className="relative hidden md:block md:w-72 lg:w-96">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
      <input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder={t('common.searchPlaceholder')}
        className="input pl-10"
        aria-label={t('common.search')}
      />
      {open && query.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-gray-200/70 bg-white p-2 shadow-lift">
          {results.length === 0 ? (
            <p className="px-3 py-4 text-center text-sm text-ink-muted">{l("No results for")} “{query}”</p>
          ) : (
            [...grouped.entries()].map(([category, items]) => {
              const Icon = categoryIcons[category];
              return (
                <div key={category} className="mb-1 last:mb-0">
                  <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
                    {t(categoryLabels[category])}
                  </p>
                  {items.map((r, i) => (
                    <button
                      key={`${r.label}-${i}`}
                      onClick={() => {
                        setOpen(false);
                        setQuery('');
                        if (r.to) navigate(r.to);
                      }}
                      className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-primary-50"
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary-50 text-primary-600">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-ink">{r.label}</span>
                        <span className="block truncate text-xs text-ink-muted">{r.sublabel}</span>
                      </span>
                    </button>
                  ))}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
