import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, ChevronLeft, ChevronRight, Wrench, ArrowRight, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { educationLabel, universities, majors } from '@/data/education';
import { meetupCategories } from '@/data/meetups';
import { computeMatch, WEEKDAYS } from '@/services/discoverMatching';
import { DEFAULT_SEARCH_FILTERS, SEARCH_CATEGORIES, SEARCH_MAX_OFFSET, SEARCH_PAGE_SIZE, SEARCH_QUERY_LIMIT, cleanQuery, parseSearchTab, saveRecentSearch, searchUrl, type SearchCategory, type SearchFilters, type SearchTab, type SkillResult, type StudentResult } from '@/services/globalSearch';
import { useGlobalSearch } from '@/hooks/useGlobalSearch';
import type { MeetupSummary } from '@/types';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { SearchHighlight } from '@/components/SearchHighlight';
import { FriendshipActions, FriendshipFeedback } from '@/components/FriendshipActions';
import { MessageButton } from '@/components/MessageButton';
import { PeerProfileModal } from '@/components/PeerProfileModal';
import { MeetupFeedback } from '@/components/MeetupFeedback';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState, LoadingState } from '@/components/LoadingState';
import { MeetupCard, MeetupDetailsModal } from './MeetupsPage';

function currentMeetup(candidate: MeetupSummary, items: MeetupSummary[]) {
  const shared = items.find(item => item.id === candidate.id);
  return shared && shared.revision >= candidate.revision && shared.participantVersion >= candidate.participantVersion ? shared : candidate;
}

function StudentCard({ result, query, onView }: { result: StudentResult; query: string; onView: () => void }) {
  const { student } = result;
  const { user } = useApp();
  const { t, language } = useLanguage();
  const match = computeMatch(user, student);
  return <article className="card flex min-w-0 flex-col gap-3 p-5">
    <button onClick={onView} className="flex items-start gap-3 text-left hover:text-primary-600">
      <Avatar student={student} size="lg" />
      <span className="min-w-0 flex-1"><span className="block break-words font-bold"><SearchHighlight value={student.name} query={query} /></span>
        <span className="block break-words text-sm text-ink-muted"><SearchHighlight value={educationLabel(universities, student.university, language)} query={query} /></span>
        <span className="block break-words text-xs text-ink-muted"><SearchHighlight value={educationLabel(majors, student.major || student.degree, language)} query={query} /></span>
      </span>
      <span className="chip shrink-0 bg-primary-50 text-primary-700">{result.compatibility}% {t('discover.match')}</span>
    </button>
    {student.bio && <p className="line-clamp-2 break-words text-sm text-ink-muted"><SearchHighlight value={student.bio} query={query} /></p>}
    {([['profile.teaches', student.skillsToTeach], ['profile.learns', student.skillsToLearn]] as const).map(([label, values]) => <div key={label}>
      <p className="label">{t(label)}</p>
      <div className="flex flex-wrap gap-1.5">{values.length ? values.map(value => <span key={value} className="chip block max-w-full break-all bg-primary-50 text-primary-700"><SearchHighlight value={value} query={query} /></span>) : <span className="text-xs text-ink-muted">{t('profile.empty')}</span>}</div>
    </div>)}
    {!!match.youCanLearn.length && <p className="text-xs font-semibold text-primary-700">{t('discover.canTeachYou')} · {match.youCanLearn.join(', ')}</p>}
    {!!match.youCanTeach.length && <p className="text-xs font-semibold text-primary-700">{t('discover.learnFromYou')} · {match.youCanTeach.join(', ')}</p>}
    <div className="mt-auto space-y-2 border-t border-gray-100 pt-3">
      <FriendshipActions peerId={student.id} />
      <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={onView}>{t('discover.viewProfile')}</Button><MessageButton peerId={student.id} /></div>
    </div>
  </article>;
}

function SkillCard({ skill, query, onOpen }: { skill: SkillResult; query: string; onOpen: () => void }) {
  const { t } = useLanguage();
  return <article className="card flex min-w-0 flex-col gap-3 p-5">
    <button type="button" onClick={onOpen} className="flex items-center gap-3 text-left hover:text-primary-600">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-600"><Wrench className="h-5 w-5" /></span>
      <h3 className="min-w-0 break-words font-bold"><SearchHighlight value={skill.label} query={query} /></h3>
    </button>
    <div className="flex flex-wrap gap-2"><span className="chip bg-primary-50 text-primary-700">{t('search.teaching').replace('{count}', String(skill.teaching))}</span><span className="chip bg-success-light text-success">{t('search.learning').replace('{count}', String(skill.learning))}</span></div>
    {!!skill.previews.length && <p className="break-words text-xs text-ink-muted">{skill.previews.map(person => person.name).join(' · ')}</p>}
    <p className="text-xs text-ink-muted">{t(skill.upcoming ? 'search.available' : 'search.noAvailable')}</p>
    <Button variant="outline" size="sm" className="mt-auto" onClick={onOpen}>{t('search.skillDetails')}<ArrowRight className="h-4 w-4" /></Button>
  </article>;
}

function Filters({ category, filters, update, clear, skill }: { category: SearchCategory; filters: SearchFilters; update: (value: SearchFilters) => void; clear: () => void; skill: string }) {
  const { t, l } = useLanguage();
  const students = filters.students;
  const meetups = filters.meetups;
  const skills = filters.skills;
  const setStudent = <K extends keyof SearchFilters['students']>(key: K, value: SearchFilters['students'][K]) => update({ ...filters, students: { ...students, [key]: value } });
  const setMeetup = <K extends keyof SearchFilters['meetups']>(key: K, value: SearchFilters['meetups'][K]) => update({ ...filters, meetups: { ...meetups, [key]: value } });
  return <details className="card p-4" open={skill && category === 'students' ? true : undefined}>
    <summary className="cursor-pointer text-sm font-semibold text-ink"><SlidersHorizontal className="mr-2 inline h-4 w-4 text-primary-600" />{t('discover.filters')} · {t(`common.${category}`)}</summary>
    <div className="mt-4 space-y-3">
      {category === 'students' && <>
        {skill && <div className="grid gap-3 sm:grid-cols-2"><label className="label">{t('search.skillDirection')}<select className="input mt-1" value={students.direction ?? ''} onChange={e => setStudent('direction', e.target.value as SearchFilters['students']['direction'])}><option value="">{t('search.any')}</option><option value="teach">{t('search.teachers')}</option><option value="learn">{t('search.learners')}</option></select></label>
          <label className="flex items-center gap-2 self-end py-2 text-sm"><input type="checkbox" className="accent-primary-600" checked={students.minimum >= 50} onChange={e => setStudent('minimum', e.target.checked ? 50 : 0)} />{t('search.compatible')}</label></div>}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {([['university', 'setup.university'], ['major', 'education.major'], ['teach', 'discover.teachFilter'], ['learn', 'discover.learnFilter']] as const).map(([key, label]) => <label key={key} className="label">{t(label)}<input className="input mt-1" value={students[key]} maxLength={120} onChange={e => setStudent(key, e.target.value)} placeholder={t('search.any')} /></label>)}
          <label className="label">{t('profile.format')}<select className="input mt-1" value={students.format} onChange={e => setStudent('format', e.target.value)}><option value="">{t('discover.anyFormat')}</option><option value="online">{l('Online')}</option><option value="in_person">{l('In person')}</option><option value="both">{l('Both')}</option></select></label>
          <label className="label">{t('discover.minimum')} · {students.minimum}%<input className="mt-3 w-full accent-primary-600" type="range" min={0} max={100} step={5} value={students.minimum} onChange={e => setStudent('minimum', Number(e.target.value))} /></label>
        </div>
        <fieldset><legend className="label">{t('profile.availability')}</legend><div className="flex flex-wrap gap-2">{WEEKDAYS.map(day => <label key={day} className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-2 py-1 text-xs"><input type="checkbox" className="accent-primary-600" checked={students.days.includes(day)} onChange={e => setStudent('days', e.target.checked ? [...students.days, day] : students.days.filter(value => value !== day))} />{t(`weekdays.${day}`)}</label>)}</div></fieldset>
      </>}
      {category === 'skills' && <div className="flex flex-wrap gap-4">{([['teaching', 'search.teachers'], ['learning', 'search.learners'], ['upcoming', 'search.skillMeetups']] as const).map(([key, label]) => <label key={key} className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-primary-600" checked={skills[key]} onChange={e => update({ ...filters, skills: { ...skills, [key]: e.target.checked } })} />{t(label)}</label>)}</div>}
      {category === 'meetups' && <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="label">{t('meetups.category')}<select className="input mt-1" value={meetups.category} onChange={e => setMeetup('category', e.target.value as SearchFilters['meetups']['category'])}><option value="">{t('search.any')}</option>{meetupCategories.map(value => <option key={value} value={value}>{l(value)}</option>)}</select></label>
        <label className="label">{t('profile.format')}<select className="input mt-1" value={meetups.format} onChange={e => setMeetup('format', e.target.value as SearchFilters['meetups']['format'])}><option value="">{t('discover.anyFormat')}</option><option value="online">{l('Online')}</option><option value="in_person">{l('In person')}</option></select></label>
        <label className="label">{t('search.filterDate')}<input type="date" className="input mt-1 min-w-0" value={meetups.date} onChange={e => setMeetup('date', e.target.value)} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-primary-600" checked={meetups.capacity} onChange={e => setMeetup('capacity', e.target.checked)} />{t('meetups.openSpots')}</label>
      </div>}
      <Button size="sm" variant="ghost" onClick={clear}>{t('discover.clear')}</Button>
    </div>
  </details>;
}

export function SearchPage() {
  const [params] = useSearchParams();
  const query = (params.get('q') ?? '').slice(0, SEARCH_QUERY_LIMIT);
  const skill = cleanQuery(params.get('skill') ?? '');
  return <SearchContent key={JSON.stringify([query, skill])} query={query} skill={skill} />;
}

function SearchContent({ query, skill }: { query: string; skill: string }) {
  const { t, language } = useLanguage();
  const { user, meetupState } = useApp();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const skillLabel = (params.get('label') ?? skill).slice(0, SEARCH_QUERY_LIMIT);
  const categories = skill ? SEARCH_CATEGORIES.filter(category => category !== 'skills') : [...SEARCH_CATEGORIES];
  const rawTab = parseSearchTab(params.get('tab'));
  const tab = rawTab === 'skills' && skill ? 'all' : rawTab;
  const visible = tab === 'all' ? categories : [tab];
  const tabs: SearchTab[] = ['all', ...categories];
  const [draft, setDraft] = useState(query);
  const baseFilters = (): SearchFilters => ({ ...DEFAULT_SEARCH_FILTERS, students: { ...DEFAULT_SEARCH_FILTERS.students, skill }, meetups: { ...DEFAULT_SEARCH_FILTERS.meetups, skill } });
  const [filters, setFilters] = useState(baseFilters);
  const [pagination, setPagination] = useState<{ tab: SearchTab; offset: number }>({ tab, offset: 0 });
  const offset = tab === pagination.tab ? pagination.offset : 0;
  const [selectedMeetup, setSelectedMeetup] = useState<{ meetup: MeetupSummary; edit: boolean }>();
  const peer = params.get('peer');
  const { results, status, retry } = useGlobalSearch(query, visible, filters, tab === 'all' ? 4 : SEARCH_PAGE_SIZE, tab === 'all' ? 0 : offset);
  const changeTab = (value: SearchTab) => { setPagination({ tab: value, offset: 0 }); navigate(searchUrl(query, value, skill, skillLabel)); };
  const update = (value: SearchFilters) => { setFilters(value); setPagination({ tab, offset: 0 }); };
  const selectPeer = (id: string | null) => { const next = new URLSearchParams(params); if (id) next.set('peer', id); else next.delete('peer'); setParams(next); };
  const submit = (event: FormEvent) => { event.preventDefault(); saveRecentSearch(localStorage, user.id, draft); navigate(searchUrl(draft)); };
  const total = visible.reduce((sum, category) => sum + results[category].total, 0);
  const count = (value: number) => new Intl.NumberFormat(language).format(value);
  const activeMeetup = selectedMeetup && currentMeetup(selectedMeetup.meetup, meetupState.items);
  return <div className="min-w-0 space-y-4">
    <PageHeader icon={Search} title={t('search.title')} subtitle={skill ? t('search.skillResults').replace('{skill}', skillLabel) : query ? t('search.resultsFor').replace('{query}', query) : t('search.start')} />
    <form onSubmit={submit} className="flex min-w-0 gap-2">
      <input className="input min-w-0 flex-1" aria-label={t('common.searchPlaceholder')} placeholder={t('common.searchPlaceholder')} maxLength={SEARCH_QUERY_LIMIT} value={draft} onChange={e => setDraft(e.target.value)} />
      {(draft || skill) && <Button variant="outline" aria-label={t('search.clear')} onClick={() => { setDraft(''); navigate(searchUrl('')); }}><X className="h-4 w-4" /></Button>}
      <Button type="submit" disabled={!draft.trim()}><Search className="h-4 w-4" />{t('common.search')}</Button>
    </form>
    <div role="tablist" aria-label={t('search.title')} className="flex flex-wrap gap-2">
      {tabs.map((value, index) => <button type="button" role="tab" key={value} id={`search-tab-${value}`} aria-controls="search-results-panel" tabIndex={tab === value ? 0 : -1} aria-selected={tab === value} onClick={() => changeTab(value)} onKeyDown={event => {
        const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1;
        if (next !== -1) { event.preventDefault(); changeTab(tabs[next]); requestAnimationFrame(() => document.getElementById(`search-tab-${tabs[next]}`)?.focus()); }
      }} className={`rounded-xl px-4 py-2 text-sm font-semibold ${tab === value ? 'bg-primary-600 text-white shadow-soft' : 'bg-white text-ink-muted hover:bg-primary-50'}`}>
        {value === 'all' ? t('search.all') : t(`common.${value}`)}{status === 'ready' && (tab === 'all' || tab === value) && ` (${count(value === 'all' ? total : results[value].total)})`}
      </button>)}
    </div>
    <div id="search-results-panel" role="tabpanel" aria-labelledby={`search-tab-${tab}`} className="space-y-4">
    {(query || skill) && visible.map(category => <Filters key={category} category={category} filters={filters} skill={skill} update={update} clear={() => update({ ...filters, [category]: baseFilters()[category] })} />)}
    {status === 'idle' && <EmptyState icon={<Search className="h-7 w-7" />} title={t('search.start')} />}
    {status === 'loading' && <div role="status"><LoadingState label={t('search.loading')} /></div>}
    {status === 'error' && <ErrorState message={t('search.failed')} onRetry={retry} />}
    {status === 'ready' && <>
      <p role="status" className="text-sm text-ink-muted">{t('search.count').replace('{count}', count(total))}</p>
      {visible.includes('students') && <FriendshipFeedback />}
      {visible.includes('meetups') && <MeetupFeedback messages />}
      {total === 0 ? <EmptyState icon={<Search className="h-7 w-7" />} title={t('search.empty')} description={t('discover.adjustFilters')} /> : visible.map(category => <section key={category} className="space-y-3" aria-label={t(`common.${category}`)}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold text-ink">{t(`common.${category}`)} · {count(results[category].total)}</h2>
          {tab === 'all' && results[category].total > 4 && <Button size="sm" variant="ghost" onClick={() => changeTab(category)}>{t('common.viewAll')}<ArrowRight className="h-4 w-4" /></Button>}</div>
        {!results[category].items.length ? <p className="rounded-xl bg-white p-4 text-sm text-ink-muted">{t('search.empty')}</p> : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {category === 'students' && results.students.items.map(result => <StudentCard key={result.student.id} result={result} query={query || skillLabel} onView={() => selectPeer(result.student.id)} />)}
          {category === 'skills' && results.skills.items.map(item => <SkillCard key={item.key} skill={item} query={query} onOpen={() => navigate(searchUrl('', 'all', item.key, item.label))} />)}
          {category === 'meetups' && results.meetups.items.map(({ meetup }) => {
            const latest = currentMeetup(meetup, meetupState.items);
            return <MeetupCard key={latest.id} meetup={latest} title={<SearchHighlight value={latest.title} query={query || skillLabel} />} topic={<SearchHighlight value={latest.topic} query={query || skillLabel} />} onOpen={edit => setSelectedMeetup({ meetup: latest, edit: !!edit })} />;
          })}
        </div>}
      </section>)}
      {tab !== 'all' && (offset > 0 || total > SEARCH_PAGE_SIZE) && <div className="flex flex-wrap items-center justify-center gap-3">
        <Button variant="outline" disabled={offset === 0} onClick={() => setPagination({ tab, offset: Math.max(0, offset - SEARCH_PAGE_SIZE) })}><ChevronLeft className="h-4 w-4" />{t('search.previous')}</Button>
        <span className="text-sm font-semibold text-ink-muted">{t('search.page').replace('{page}', count(offset / SEARCH_PAGE_SIZE + 1))}</span>
        <Button variant="outline" disabled={offset + SEARCH_PAGE_SIZE >= total || offset + SEARCH_PAGE_SIZE > SEARCH_MAX_OFFSET} onClick={() => setPagination({ tab, offset: offset + SEARCH_PAGE_SIZE })}>{t('search.next')}<ChevronRight className="h-4 w-4" /></Button>
        {offset + SEARCH_PAGE_SIZE > SEARCH_MAX_OFFSET && total > offset + SEARCH_PAGE_SIZE && <p className="text-xs text-ink-muted">{t('search.limit')}</p>}
      </div>}
    </>}
    </div>
    {peer && <PeerProfileModal key={peer} peerId={peer} onClose={() => selectPeer(null)} />}
    {selectedMeetup && activeMeetup && <MeetupDetailsModal key={activeMeetup.id} meetup={activeMeetup} editInitially={selectedMeetup.edit} onClose={() => setSelectedMeetup(undefined)} />}
    {skill && <Button size="sm" variant="ghost" onClick={() => navigate(searchUrl(''))}>{t('search.changeQuery')}<ArrowRight className="h-4 w-4" /></Button>}
  </div>;
}
