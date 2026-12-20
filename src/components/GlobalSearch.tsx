import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Search, Wrench, CalendarDays, X, Clock, ArrowRight } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { educationLabel, universities, majors } from '@/data/education';
import { formatMeetupDate } from '@/services/meetupLogic';
import { useGlobalSearch } from '@/hooks/useGlobalSearch';
import { DEFAULT_SEARCH_FILTERS, SEARCH_CATEGORIES, SEARCH_QUERY_LIMIT, clearRecentSearches, readRecentSearches, saveRecentSearch, searchUrl, type SearchCategory } from '@/services/globalSearch';
import { Avatar } from './Avatar';
import { SearchHighlight } from './SearchHighlight';

interface Suggestion { id: string; group: SearchCategory | 'recent' | 'suggested' | 'all'; label: string; sublabel?: string; icon: ReactNode; to: string; history: string }

export function GlobalSearch() {
  const { t, language } = useLanguage();
  const { user } = useApp();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const id = useId();
  const [query, setQuery] = useState(() => pathname === '/search' ? new URLSearchParams(search).get('q') ?? '' : '');
  const [open, setOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selected, setSelected] = useState(-1);
  const [recent, setRecent] = useState(() => readRecentSearches(localStorage, user.id));
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const mobileButton = useRef<HTMLButtonElement>(null);
  const { results, status, retry } = useGlobalSearch(query, [...SEARCH_CATEGORIES], DEFAULT_SEARCH_FILTERS, 3, 0, open);

  useEffect(() => {
    setQuery(pathname === '/search' ? new URLSearchParams(search).get('q') ?? '' : '');
    setOpen(false); setMobileOpen(false); setSelected(-1);
    setRecent(readRecentSearches(localStorage, user.id));
  }, [pathname, search, user.id]);
  useEffect(() => {
    const onClick = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) { setOpen(false); setMobileOpen(false); }
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); setMobileOpen(true); setOpen(true);
        requestAnimationFrame(() => input.current?.focus());
      }
    };
    document.addEventListener('pointerdown', onClick);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onClick); document.removeEventListener('keydown', onKey); };
  }, []);

  useEffect(() => setSelected(-1), [results]);

  const choices: Suggestion[] = query.trim() ? [
    ...results.students.items.map(({ student }) => ({ id: 'student-' + student.id, group: 'students' as const, label: student.name,
      sublabel: [educationLabel(universities, student.university, language), educationLabel(majors, student.major, language)].filter(Boolean).join(' · '),
      icon: <Avatar student={student} size="sm" />, to: searchUrl(query, 'students') + '&peer=' + encodeURIComponent(student.id), history: query })),
    ...results.skills.items.map(skill => ({ id: 'skill-' + skill.key, group: 'skills' as const, label: skill.label,
      sublabel: `${t('search.teaching').replace('{count}', String(skill.teaching))} · ${t('search.learning').replace('{count}', String(skill.learning))}`,
      icon: <Wrench className="h-4 w-4" />, to: searchUrl('', 'all', skill.key, skill.label), history: query })),
    ...results.meetups.items.map(({ meetup }) => ({ id: 'meetup-' + meetup.id, group: 'meetups' as const, label: meetup.title,
      sublabel: formatMeetupDate(meetup.startsAt, language), icon: <CalendarDays className="h-4 w-4" />, to: '/meetups?meetup=' + encodeURIComponent(meetup.id), history: query })),
    { id: 'all', group: 'all', label: t('search.viewResults'), icon: <ArrowRight className="h-4 w-4" />, to: searchUrl(query), history: query },
  ] : [
    ...recent.map((value, index) => ({ id: 'recent-' + index, group: 'recent' as const, label: value, icon: <Clock className="h-4 w-4" />, to: searchUrl(value), history: value })),
    ...[...new Set([...user.skillsToLearn, ...user.skillsToTeach, user.university].filter(Boolean))].slice(0, 4).map((value, index) => ({
      id: 'suggested-' + index, group: 'suggested' as const, label: value, icon: <Search className="h-4 w-4" />, to: searchUrl(value), history: value })),
  ];
  const active = selected >= 0 && selected < choices.length ? choices[selected] : undefined;
  const select = (choice: Suggestion) => {
    setRecent(saveRecentSearch(localStorage, user.id, choice.history));
    setOpen(false); setMobileOpen(false); setSelected(-1); input.current?.blur();
    navigate(choice.to);
  };
  const submit = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault(); setOpen(false); setSelected(-1); setMobileOpen(false);
      if (mobileButton.current?.getClientRects().length) mobileButton.current.focus();
    }
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault(); setOpen(true);
      if (!choices.length) return;
      const next = event.key === 'ArrowDown' ? (selected + 1) % choices.length : (selected <= 0 ? choices.length - 1 : selected - 1);
      setSelected(next);
      requestAnimationFrame(() => document.getElementById(id + '-' + choices[next].id)?.scrollIntoView({ block: 'nearest' }));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (open && active) select(active);
      else if (query.trim()) select(choices[choices.length - 1]);
    }
  };
  const groupLabel = (group: Suggestion['group']) => group === 'recent' ? t('search.recent') : group === 'suggested' ? t('search.suggestions') : group === 'all' ? '' : `${t(`common.${group}`)} (${results[group].total})`;

  return <div ref={root} className="min-w-0 md:relative md:w-72 lg:w-96" onBlur={event => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) { setOpen(false); setMobileOpen(false); }
  }}>
    <button ref={mobileButton} type="button" className="grid h-10 w-10 place-items-center rounded-xl text-ink-muted hover:bg-primary-50 md:hidden" aria-label={t('search.open')} onClick={() => {
      setMobileOpen(true); setOpen(true); requestAnimationFrame(() => input.current?.focus());
    }}><Search className="h-5 w-5" /></button>
    <div className={`${mobileOpen ? 'absolute inset-x-3 top-2 z-30 rounded-xl bg-white shadow-soft md:relative md:inset-auto md:shadow-none' : 'relative hidden md:block'}`}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
      <input ref={input} value={query} maxLength={SEARCH_QUERY_LIMIT} role="combobox" aria-label={t('common.search')} aria-autocomplete="list"
        aria-expanded={open} aria-controls={id + '-results'} aria-activedescendant={open && active ? id + '-' + active.id : undefined}
        onChange={event => { setQuery(event.target.value); setOpen(true); setSelected(-1); }} onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onKeyDown={submit}
        placeholder={t('common.searchPlaceholder')} className="input pl-10 pr-11" />
      {(query || mobileOpen) && <button type="button" aria-label={query ? t('search.clear') : t('common.cancel')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink-muted hover:bg-primary-50" onClick={() => {
        if (query) { setQuery(''); setSelected(-1); input.current?.focus(); } else { setMobileOpen(false); setOpen(false); }
      }}><X className="h-4 w-4" /></button>}
      {open && <div className="absolute left-0 right-0 top-full z-40 mt-2 max-h-[min(60vh,26rem)] overflow-y-auto rounded-2xl border border-gray-200/70 bg-white p-2 shadow-lift">
        {!query.trim() && recent.length > 0 && <button type="button" className="ml-auto block rounded-lg px-3 py-1 text-xs font-semibold text-primary-600 hover:bg-primary-50" onClick={() => { clearRecentSearches(localStorage, user.id); setRecent([]); setSelected(-1); }}>{t('search.clearHistory')}</button>}
        {status === 'loading' && <p role="status" className="px-3 py-3 text-sm text-ink-muted">{t('search.loading')}</p>}
        {status === 'error' && <p role="alert" className="px-3 py-3 text-sm text-error">{t('search.failed')} <button type="button" className="font-semibold underline" onClick={retry}>{t('common.retry')}</button></p>}
        {status === 'ready' && choices.length === 1 && <p role="status" className="px-3 py-3 text-sm text-ink-muted">{t('search.empty')}</p>}
        {!query.trim() && !choices.length && <p className="px-3 py-3 text-sm text-ink-muted">{t('search.start')}</p>}
        <div id={id + '-results'} role="listbox" aria-label={t('search.suggestions')}>
          {choices.map((choice, index) => <div key={choice.id} role="presentation">
            {index === 0 || choices[index - 1].group !== choice.group ? <p aria-hidden="true" className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-ink-subtle">{groupLabel(choice.group)}</p> : null}
            <button type="button" role="option" id={id + '-' + choice.id} aria-selected={selected === index} onMouseDown={e => e.preventDefault()} onClick={() => select(choice)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left ${selected === index ? 'bg-primary-100' : 'hover:bg-primary-50'}`}>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary-50 text-primary-600">{choice.icon}</span>
              <span className="min-w-0"><span className="block break-words text-sm font-semibold text-ink"><SearchHighlight value={choice.label} query={choice.group === 'all' ? '' : query} /></span>
                {choice.sublabel && <span className="block break-words text-xs text-ink-muted"><SearchHighlight value={choice.sublabel} query={query} /></span>}</span>
            </button>
          </div>)}
        </div>
      </div>}
    </div>
  </div>;
}
