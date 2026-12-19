import { MessageButton } from '@/components/MessageButton';
import { Link } from 'react-router-dom';
import { formatMeetupDate, meetupStatus } from '@/services/meetupLogic';
import { educationDescription } from '@/services/educationDisplay';
import { FriendshipActions, FriendshipFeedback } from '@/components/FriendshipActions';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Compass, Heart, Search, Users2, RefreshCw, SlidersHorizontal } from 'lucide-react';
import type { TranslationKey } from '@/i18n/translations';
import type { DiscoverStudent } from '@/types';
import { educationLabel, universities } from '@/data/education';
import { computeMatch, MATCH_WEIGHTS, WEEKDAYS, type MatchResult } from '@/services/discoverMatching';
import { DEFAULT_FILTERS, filterMatches, type DiscoverFilters } from '@/services/discoverFilters';
import { loadDiscoverStudents } from '@/lib/discovery';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState, LoadingState } from '@/components/LoadingState';
import { Modal } from '@/components/Modal';
import { SelectionField } from '@/components/SelectionField';

function scoreColor(score: number) {
  if (score >= 80) return 'bg-success-light text-success';
  if (score >= 60) return 'bg-primary-50 text-primary-700';
  return 'bg-amber-50 text-amber-700';
}

function EducationLine({ student }: { student: DiscoverStudent }) {
  const { language } = useLanguage();
  return <>{educationDescription(student, language)}</>;
}

function Tags({ values, label, color }: { values: string[]; label: string; color: string }) {
  const { t, l } = useLanguage();
  return (
    <div className="space-y-1">
      <p className="text-xs font-semibold text-ink-muted">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {values.length ? values.map(value => (
          <span key={value} className={`chip max-w-full break-all ${color}`}>{l(value)}</span>
        )) : <span className="text-xs text-ink-subtle">{t('profile.empty')}</span>}
      </div>
    </div>
  );
}

function MatchReasons({ result }: { result: MatchResult }) {
  const { t, l } = useLanguage();
  const { sharedInterests, youCanLearn, youCanTeach, sharedDays, breakdown } = result;
  const hasReasons = Object.values(breakdown).some(points => points > 0);
  return (
    <ul className="space-y-1.5 text-xs text-ink-muted">
      {!!youCanLearn.length && <li>{t('discover.canTeachYou')} · {youCanLearn.map(l).join(', ')}</li>}
      {!!youCanTeach.length && <li>{t('discover.learnFromYou')} · {youCanTeach.map(l).join(', ')}</li>}
      {!!sharedInterests.length && <li className="flex items-start gap-1.5">
        <Heart className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
        <span>{t('discover.sharedInterests')} ({sharedInterests.length}) · {sharedInterests.map(l).join(', ')}</span>
      </li>}
      {!!sharedDays.length && <li>{t('discover.sharedDays')} · {sharedDays.map(day => t(`weekdays.${day}` as TranslationKey)).join(', ')}</li>}
      {breakdown.format > 0 && <li>{t('discover.compatibleFormat')}</li>}
      {breakdown.university > 0 && <li>{t('discover.sameUniversity')}</li>}
      {!hasReasons && <li>{t('discover.noOverlap')}</li>}
    </ul>
  );
}

function StudentSkills({ student }: { student: DiscoverStudent }) {
  const { t } = useLanguage();
  return <>
    <Tags label={t('discover.teachFilter')} values={student.skillsToTeach} color="bg-primary-50 text-primary-700" />
    <Tags label={t('discover.learnFilter')} values={student.skillsToLearn} color="bg-emerald-50 text-emerald-700" />
  </>;
}

function MatchCard({ result, onView }: { result: MatchResult; onView: () => void }) {
  const { student, score } = result;
  const { t, language } = useLanguage();
  return (
    <article className="card flex min-w-0 flex-col p-5 transition hover:shadow-lift">
      <div className="flex items-start gap-3">
        <Avatar student={student} size="lg" />
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-bold text-ink">{student.name}</h3>
          <p className="mt-0.5 break-words text-xs text-ink-muted"><EducationLine student={student} /></p>
          <p className="mt-0.5 break-words text-xs text-ink-subtle">{educationLabel(universities, student.university, language)}</p>
        </div>
        <div className={`flex shrink-0 flex-col items-center rounded-2xl px-3 py-2 ${scoreColor(score)}`}>
          <span className="text-lg font-extrabold leading-none">{score}%</span>
          <span className="mt-0.5 text-[10px] font-semibold uppercase">{t('discover.match')}</span>
        </div>
      </div>
      {student.bio && <p className="mt-3 line-clamp-2 break-words text-sm leading-relaxed text-ink-muted">{student.bio}</p>}
      <div className="mt-4 space-y-3"><StudentSkills student={student} /></div>
      <div className="mt-4 flex-1 space-y-1.5 border-t border-gray-100 pt-3">
        <h4 className="text-xs font-semibold text-ink">{t('discover.whyMatch')}</h4>
        <MatchReasons result={result} />
      </div>
      <div className="mt-4 space-y-2">
        <FriendshipActions peerId={student.id} />
        <Button variant="outline" size="sm" className="w-full" onClick={onView}>{t('discover.viewProfile')}</Button>
      </div>
    </article>
  );
}

function StudentProfile({ result, onClose }: { result: MatchResult; onClose: () => void }) {
  const { student, score, breakdown } = result;
  const { t, l, language } = useLanguage();
  const number = new Intl.NumberFormat(language, { maximumFractionDigits: 2 });
  const { meetupState } = useApp();
  const organized = meetupState.status === 'ready' ? meetupState.items.filter(meetup =>
    meetup.organizer.id === student.id && meetupStatus(meetup, meetupState.now) === 'upcoming')
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)).slice(0, 3) : [];

  return (
    <Modal open onClose={onClose} title={t('discover.viewProfile')} maxWidth="max-w-xl">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar student={student} size="xl" />
          <div className="min-w-0 flex-1">
            <h3 className="break-words text-xl font-bold text-ink">{student.name}</h3>
            <p className="break-words text-sm text-ink-muted"><EducationLine student={student} /></p>
            <p className="break-words text-sm text-ink-muted">{educationLabel(universities, student.university, language)}</p>
          </div>
        </div>
        <FriendshipFeedback />
        <FriendshipActions peerId={student.id} />
        <MessageButton peerId={student.id} onNavigate={onClose} />
        <div>
          <h4 className="label">{t('profile.about')}</h4>
          <p className="whitespace-pre-wrap break-words text-sm text-ink-muted">{student.bio || t('profile.empty')}</p>
        </div>
        <StudentSkills student={student} />
        <Tags label={t('profile.interests')} values={student.interests} color="bg-rose-50 text-rose-700" />
        <Tags label={t('profile.availability')} values={student.availability.map(day => t(`weekdays.${day}` as TranslationKey))} color="bg-primary-50 text-primary-700" />
        <p className="text-sm text-ink-muted"><strong>{t('profile.format')}</strong> · {student.format ? l(student.format) : t('profile.empty')}</p>
        {organized.length > 0 && <div className="space-y-2">
          <h4 className="label">{t('meetups.section.upcoming')}</h4>
          {organized.map(meetup => <Link className="card block p-3 text-sm hover:shadow-lift" key={meetup.id} to={`/meetups?meetup=${meetup.id}`}>
            <span className="block break-words font-semibold text-primary-700">{meetup.title}</span>
            <span className="text-xs text-ink-muted">{formatMeetupDate(meetup.startsAt, language)}</span>
          </Link>)}
        </div>}
        <div className="rounded-xl bg-primary-50 p-4">
          <h4 className="mb-2 font-bold text-primary-700">{score}% · {t('discover.breakdown')}</h4>
          <dl className="space-y-1 text-sm text-ink">
            {(Object.keys(MATCH_WEIGHTS) as (keyof typeof MATCH_WEIGHTS)[]).map(key => (
              <div className="flex justify-between gap-3" key={key}>
                <dt>{t(`discover.weight.${key}`)}</dt>
                <dd className="shrink-0 font-medium">{number.format(breakdown[key])} / {MATCH_WEIGHTS[key]}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-3 border-t border-primary-100 pt-3"><MatchReasons result={result} /></div>
        </div>
      </div>
    </Modal>
  );
}

function Filters({ filters, onChange }: { filters: DiscoverFilters; onChange: (filters: DiscoverFilters) => void }) {
  const { t, l } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  function set<K extends keyof DiscoverFilters>(key: K, value: DiscoverFilters[K]) {
    onChange({ ...filters, [key]: value });
  }
  const textFields = [
    ['university', 'setup.university'], ['major', 'education.major'],
    ['teach', 'discover.teachFilter'], ['learn', 'discover.learnFilter'],
  ] as const;
  return (
    <div className="mb-5 space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1 basis-56">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <input className="input pl-10" aria-label={t('discover.search')} placeholder={t('discover.search')} value={filters.query} onChange={e => set('query', e.target.value)} />
        </div>
        <Button variant={expanded ? 'secondary' : 'outline'} onClick={() => setExpanded(value => !value)} aria-expanded={expanded}>
          <SlidersHorizontal className="h-4 w-4" /> {t('discover.filters')}
        </Button>
        <Button variant="ghost" onClick={() => onChange({ ...DEFAULT_FILTERS })}>{t('discover.clear')}</Button>
      </div>
      {expanded && <div className="card grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
        {textFields.map(([key, label]) => <label key={key} className="min-w-0 text-sm font-semibold text-ink">
          {t(label)}
          <input className="input mt-1.5 font-normal" value={filters[key]} onChange={e => set(key, e.target.value)} />
        </label>)}
        <SelectionField label={t('profile.format')} value={filters.format} placeholder={t('discover.anyFormat')}
          choices={[{ value: '', label: t('discover.anyFormat') }, ...[['online', 'Online'], ['in_person', 'In person'], ['both', 'Both']].map(([value, label]) => ({ value, label: l(label) }))]}
          onChange={value => set('format', value)} />
        <label className="text-sm font-semibold text-ink">
          {t('discover.minimum')} · {filters.minimum}%
          <input aria-label={t('discover.minimum')} type="range" min={0} max={100} value={filters.minimum}
            className="mt-3 block w-full accent-primary-600" onChange={e => set('minimum', Number(e.target.value))} />
        </label>
        <fieldset className="min-w-0 sm:col-span-2 lg:col-span-3">
          <legend className="label">{t('profile.availability')}</legend>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map(day => (
              <button key={day} type="button" aria-pressed={filters.days.includes(day)}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold ${filters.days.includes(day) ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200 text-ink-muted'}`}
                onClick={() => set('days', filters.days.includes(day) ? filters.days.filter(value => value !== day) : [...filters.days, day])}>
                {t(`weekdays.${day}`)}
              </button>
            ))}
          </div>
        </fieldset>
      </div>}
      <div className="ml-auto w-full sm:w-60">
        <SelectionField label={t('discover.sort')} placeholder={t('discover.highestScore')} value={filters.sort}
          choices={[{ value: 'score', label: t('discover.highestScore') }, { value: 'name', label: t('discover.nameSort') }]}
          onChange={value => set('sort', value as DiscoverFilters['sort'])} />
      </div>
    </div>
  );
}

export function DiscoverPage() {
  const { user, profileFailed, friendships } = useApp();
  const { t, language } = useLanguage();
  const [students, setStudents] = useState<DiscoverStudent[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [refresh, setRefresh] = useState(0);
  const [filters, setFilters] = useState<DiscoverFilters>({ ...DEFAULT_FILTERS });
  const [selectedId, setSelectedId] = useState<string>();
  const { busyPeer, refresh: refreshFriendships } = friendships;
  const retry = useCallback(() => {
    setRefresh(value => value + 1);
    if (!busyPeer) void refreshFriendships();
  }, [busyPeer, refreshFriendships]);
  const close = useCallback(() => setSelectedId(undefined), []);

  useEffect(() => {
    if (profileFailed) return;
    const controller = new AbortController();
    setStatus('loading');
    setSelectedId(undefined);
    void loadDiscoverStudents(user.id, controller.signal).then(data => {
      if (!controller.signal.aborted) {
        setStudents(data);
        setStatus('ready');
      }
    }).catch(() => {
      if (!controller.signal.aborted) setStatus('error');
    });
    return () => controller.abort();
  }, [user.id, user.revision, refresh, profileFailed]);

  const matches = useMemo(() => students.map(student => computeMatch(user, student)), [students, user]);
  const results = useMemo(() => filterMatches(matches, filters, language), [matches, filters, language]);
  const selected = matches.find(match => match.student.id === selectedId);

  return (
    <div>
      <PageHeader icon={Compass} title={t('discover.title')} subtitle={t('discover.subtitle')}
        action={<Button variant="outline" size="sm" disabled={status === 'loading' || profileFailed} onClick={retry}>
          <RefreshCw className="h-4 w-4" /> {t('discover.refresh')}
        </Button>} />
      <FriendshipFeedback />
      <Filters filters={filters} onChange={setFilters} />
      {profileFailed ? <ErrorState message={t('auth.profileFailed')} onRetry={() => window.location.reload()} />
        : status === 'loading' ? <div role="status"><LoadingState label={t('discover.loading')} /></div>
        : status === 'error' ? <div role="alert"><ErrorState message={t('discover.loadFailed')} onRetry={retry} /></div>
        : <>
          <p className="mb-4 text-sm font-medium text-ink-muted" role="status">{t('discover.resultsCount').replace('{count}', String(results.length))}</p>
          {!results.length ? <EmptyState icon={<Users2 className="h-7 w-7" />}
            title={t(students.length ? 'discover.noResults' : 'discover.noStudents')}
            description={t(students.length ? 'discover.adjustFilters' : 'discover.noStudentsHint')}
            action={students.length ? <Button variant="outline" onClick={() => setFilters({ ...DEFAULT_FILTERS })}>{t('discover.clear')}</Button> : undefined} />
            : <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {results.map(result => <MatchCard key={result.student.id} result={result} onView={() => setSelectedId(result.student.id)} />)}
            </div>}
        </>}
      {selected && status === 'ready' && <StudentProfile result={selected} onClose={close} />}
    </div>
  );
}
