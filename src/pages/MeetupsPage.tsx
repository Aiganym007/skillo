import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarDays, MapPin, Users, Plus, BookOpen, Trophy, Palette, Laptop, Globe, Coffee, Clock, Search, RefreshCw } from 'lucide-react';
import type { MeetupSummary, MeetupCategory, MeetupDraft, MeetupDetails } from '@/types';
import { meetupCategories, categoryColors } from '@/data/meetups';
import { DEFAULT_MEETUP_FILTERS, filterMeetups, formatMeetupDate, localDateFields, meetupStatus, validMeetingLink, validateMeetup, type MeetupFilters } from '@/services/meetupLogic';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import type { TranslationKey } from '@/i18n/translations';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/EmptyState';
import { Modal } from '@/components/Modal';
import { MeetupFeedback } from '@/components/MeetupFeedback';

const categoryIcon: Record<MeetupCategory, typeof BookOpen> = {
  Study: BookOpen, Sports: Trophy, Arts: Palette, Tech: Laptop, Culture: Globe, Social: Coffee,
};

function MeetupActions({ meetup, onEdit }: { meetup: MeetupSummary; onEdit: () => void }) {
  const { user, meetupState, profileFailed } = useApp();
  const { t } = useLanguage();
  const status = meetupStatus(meetup, meetupState.now);
  const organizer = meetup.organizer.id === user.id;
  const disabled = !!meetupState.busyId || meetupState.status !== 'ready';
  const act = (action: 'join' | 'leave' | 'cancel') => {
    if (action === 'cancel' && !window.confirm(t('meetups.confirmCancel'))) return;
    if (action === 'leave' && !window.confirm(t('meetups.confirmLeave'))) return;
    void meetupState.act(meetup.id, action, meetup.revision);
  };
  if (status !== 'upcoming') return <span className="chip bg-surface text-ink-muted">{t(`meetups.status.${status}`)}</span>;
  if (meetupState.busyId === meetup.id) return <span role="status" className="text-sm text-ink-muted">{t('common.loading')}</span>;
  if (organizer) return <div className="flex flex-wrap gap-2">
    <Button size="sm" variant="secondary" disabled={disabled} onClick={onEdit}>{t('meetups.edit')}</Button>
    <Button size="sm" variant="outline" disabled={disabled} onClick={() => act('cancel')}>{t('meetups.cancel')}</Button>
  </div>;
  if (meetup.joined) return <div className="flex flex-wrap items-center gap-2">
    <span className="chip bg-success-light text-success">{t('meetups.joined')}</span>
    <Button size="sm" variant="outline" disabled={disabled} onClick={() => act('leave')}>{t('meetups.leave')}</Button>
  </div>;
  const full = meetup.participantCount >= meetup.capacity;
  return <div>
    <Button size="sm" disabled={disabled || full || profileFailed || !user.setupComplete} onClick={() => act('join')}>
      {t(full ? 'meetups.full' : 'meetups.join')}
    </Button>
    {!user.setupComplete && <p className="mt-1 text-xs text-ink-muted">{t('meetups.completeProfile')}</p>}
  </div>;
}

function MeetupFacts({ meetup }: { meetup: MeetupSummary }) {
  const { t, l, language } = useLanguage();
  return <div className="space-y-1.5 text-sm text-ink-muted">
    <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 shrink-0 text-primary-500" />{formatMeetupDate(meetup.startsAt, language)}</p>
    <p className="flex items-center gap-2"><Clock className="h-4 w-4 shrink-0 text-primary-500" />{t('meetups.durationValue').replace('{minutes}', String(meetup.duration))}</p>
    <p className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0 text-primary-500" />{l(meetup.format === 'online' ? 'Online' : 'In person')}</p>
    <p className="flex items-center gap-2"><Users className="h-4 w-4 shrink-0 text-primary-500" />{meetup.participantCount}/{meetup.capacity} {t('meetups.attending')}</p>
  </div>;
}

export function MeetupCard({ meetup, onOpen, title, topic }: { meetup: MeetupSummary; onOpen: (edit?: boolean) => void; title?: React.ReactNode; topic?: React.ReactNode }) {
  const { t, l } = useLanguage();
  const { user, meetupState } = useApp();
  const Icon = categoryIcon[meetup.category];
  const status = meetupStatus(meetup, meetupState.now);
  return <article className="card flex min-w-0 flex-col p-5 transition hover:shadow-lift">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <span className={`chip ${categoryColors[meetup.category]}`}><Icon className="h-3.5 w-3.5" />{l(meetup.category)}</span>
      <span className={`chip ${status === 'upcoming' ? 'bg-primary-50 text-primary-700' : 'bg-surface text-ink-muted'}`}>{t(`meetups.status.${status}`)}</span>
    </div>
    <h3 className="mt-3 break-words font-bold leading-snug text-ink">
      <button type="button" className="text-left hover:text-primary-600 hover:underline" onClick={() => onOpen()}>{title ?? meetup.title}</button>
    </h3>
    <p className="mt-1 break-words text-xs font-semibold text-primary-600">{topic ?? l(meetup.topic)}</p>
    <p className="mt-1.5 line-clamp-2 break-words text-sm leading-relaxed text-ink-muted">{meetup.description}</p>
    <div className="mt-4"><MeetupFacts meetup={meetup} /></div>
    <div className="mt-4 flex items-center gap-3">
      <Avatar student={meetup.organizer} size="sm" />
      <div className="min-w-0">
        <p className="break-words text-xs font-semibold text-ink">{meetup.organizer.name}</p>
        <p className="text-xs text-ink-subtle">{t(meetup.organizer.id === user.id ? 'meetups.youOrganize' : 'meetups.hostedBy')}</p>
      </div>
    </div>
    <div className="mt-auto space-y-2 pt-4">
      <div className="border-t border-gray-100 pt-4"><MeetupActions meetup={meetup} onEdit={() => onOpen(true)} /></div>
      <Button size="sm" variant="outline" className="w-full" onClick={() => onOpen()}>{t('meetups.details')}</Button>
    </div>
  </article>;
}

function emptyDraft(): MeetupDraft {
  return { title: '', description: '', topic: '', category: 'Study', date: '', time: '', duration: 60, format: 'in_person', meetingLink: '', location: '', capacity: 10 };
}

function MeetupForm({ meetup, privateDetails, onSaved, onCancel }: {
  meetup?: MeetupSummary; privateDetails?: MeetupDetails; onSaved: (id: string) => void; onCancel: () => void;
}) {
  const { t, l } = useLanguage();
  const { user, meetupState } = useApp();
  const [id] = useState(() => meetup?.id ?? crypto.randomUUID());
  const [revision] = useState(meetup?.revision ?? null);
  const [draft, setDraft] = useState<MeetupDraft>(() => meetup ? {
    title: meetup.title, description: meetup.description, topic: meetup.topic, category: meetup.category,
    ...localDateFields(meetup.startsAt), duration: meetup.duration, format: meetup.format,
    meetingLink: privateDetails?.meetingLink ?? '', location: privateDetails?.location ?? '', capacity: meetup.capacity,
  } : emptyDraft());
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const [validation, setValidation] = useState<TranslationKey>();
  const busy = !!meetupState.busyId;
  const set = <K extends keyof MeetupDraft>(key: K, value: MeetupDraft[K]) => setDraft(prev => ({ ...prev, [key]: value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const error = validateMeetup(draft, Date.now(), meetup?.participantCount ?? 2);
    if (error) { setValidation(error); return; }
    setValidation(undefined);
    if (await meetupState.save(id, revision, draft) && mounted.current) onSaved(id);
  }

  return <form onSubmit={submit} className="space-y-4">
    <fieldset disabled={busy} className="min-w-0 space-y-4">
      <label className="label">{t('meetups.name')}<input className="input mt-1" required maxLength={120} value={draft.title} onChange={e => set('title', e.target.value)} /></label>
      <label className="label">{t('meetups.topic')}<input className="input mt-1" required maxLength={80} value={draft.topic} onChange={e => set('topic', e.target.value)} /></label>
      <label className="label">{t('meetups.description')}<textarea className="input mt-1 resize-none" rows={3} required maxLength={2000} value={draft.description} onChange={e => set('description', e.target.value)} /></label>
      <p className="text-xs text-ink-muted">{t('meetups.publicHint')}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="meetup-form-category">{t('meetups.category')}</label><select id="meetup-form-category" className="input" value={draft.category} onChange={e => set('category', e.target.value as MeetupCategory)}>
          {meetupCategories.map(category => <option key={category} value={category}>{l(category)}</option>)}
        </select></div>
        <label className="label">{t('meetups.capacity')}<input className="input mt-1" type="number" required min={Math.max(2, meetup?.participantCount ?? 2)} max={200} value={Number.isNaN(draft.capacity) ? '' : draft.capacity} onChange={e => set('capacity', e.target.valueAsNumber)} /></label>
        <label className="label">{t('meetups.date')}<input className="input mt-1 min-w-0" type="date" required value={draft.date} onChange={e => set('date', e.target.value)} /></label>
        <label className="label">{t('meetups.time')}<input className="input mt-1 min-w-0" type="time" required value={draft.time} onChange={e => set('time', e.target.value)} /></label>
        <label className="label">{t('meetups.duration')}<input className="input mt-1" type="number" required min={15} max={480} value={Number.isNaN(draft.duration) ? '' : draft.duration} onChange={e => set('duration', e.target.valueAsNumber)} /></label>
        <div><label className="label" htmlFor="meetup-form-format">{t('profile.format')}</label><select id="meetup-form-format" className="input" value={draft.format} onChange={e => set('format', e.target.value as MeetupDraft['format'])}>
          <option value="online">{l('Online')}</option><option value="in_person">{l('In person')}</option>
        </select></div>
      </div>
      <p className="text-xs text-ink-muted">{t('meetups.localTime')} · {Intl.DateTimeFormat().resolvedOptions().timeZone}</p>
      {draft.format === 'online'
        ? <label className="label">{t('meetups.link')}<input className="input mt-1" type="url" required maxLength={2048} placeholder="https://" value={draft.meetingLink} onChange={e => set('meetingLink', e.target.value)} /></label>
        : <label className="label">{t('meetups.location')}<input className="input mt-1" required maxLength={300} value={draft.location} onChange={e => set('location', e.target.value)} /></label>}
      <p className="text-xs text-ink-muted">{t('meetups.privateHint')} {t('meetups.organizerIncluded')}</p>
    </fieldset>
    {meetupState.status !== 'ready' && <MeetupFeedback />}
    {validation && <p role="alert" className="rounded-xl bg-error-light p-3 text-sm text-error">{t(validation)}</p>}
    {meetupState.error && <p role="alert" className="rounded-xl bg-error-light p-3 text-sm text-error">{t(meetupState.error)}</p>}
    <p className="text-xs text-ink-muted">{t('meetups.hostedBy')} {user.name}</p>
    <div className="flex flex-wrap gap-2">
      <Button type="submit" disabled={busy || meetupState.status !== 'ready'} className="flex-1">{t(busy ? 'common.loading' : meetup ? 'common.save' : 'common.create')}</Button>
      <Button variant="outline" disabled={busy} onClick={onCancel}>{t('common.cancel')}</Button>
    </div>
  </form>;
}

export function MeetupDetailsModal({ meetup, editInitially, onClose }: { meetup: MeetupSummary; editInitially: boolean; onClose: () => void }) {
  const { t, l } = useLanguage();
  const { meetupState, user } = useApp();
  const [editing, setEditing] = useState(editInitially);
  const [privateDetails, setPrivateDetails] = useState<MeetupDetails>();
  const [editDetails, setEditDetails] = useState<MeetupDetails>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const status = meetupStatus(meetup, meetupState.now);
  const { details } = meetupState;
  useEffect(() => {
    setPrivateDetails(undefined);
    setFailed(false);
    if (!meetup.joined) return;
    const controller = new AbortController();
    void details(meetup.id, controller.signal).then(data => {
      if (!controller.signal.aborted) setPrivateDetails(data);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [meetup.id, meetup.joined, meetup.revision, meetup.participantVersion, meetup.participantCount, details, retry]);
  useEffect(() => {
    if (editing && privateDetails && !editDetails) setEditDetails(privateDetails);
  }, [editing, privateDetails, editDetails]);
  const canEdit = status === 'upcoming' && meetup.organizer.id === user.id;
  return (
    <Modal open title={editing && canEdit ? t('meetups.edit') : meetup.title} maxWidth="max-w-xl"
      onClose={() => { if (!meetupState.busyId) onClose(); }}>
      {editing && canEdit && editDetails ? <MeetupForm meetup={meetup} privateDetails={editDetails}
        onSaved={() => { setEditing(false); setEditDetails(undefined); }} onCancel={() => { setEditing(false); setEditDetails(undefined); }} />
        : <div className="space-y-4">
          <MeetupFeedback messages />
          <div className="flex flex-wrap gap-2"><span className={`chip ${categoryColors[meetup.category]}`}>{l(meetup.category)}</span>
            <span className="chip bg-primary-50 text-primary-700">{t(`meetups.status.${status}`)}</span></div>
          <p className="break-words text-sm font-semibold text-primary-600">{l(meetup.topic)}</p>
          <p className="whitespace-pre-wrap break-words text-sm text-ink-muted">{meetup.description}</p>
          <div className="rounded-xl bg-surface p-4"><MeetupFacts meetup={meetup} /></div>
          <div className="flex items-center gap-3"><Avatar student={meetup.organizer} size="md" />
            <p className="break-words text-sm font-semibold text-ink">{t('meetups.hostedBy')} · {meetup.organizer.name}</p></div>
          {meetup.joined ? failed ? <div role="alert" className="text-sm text-error">
            {t('meetups.detailsFailed')} <Button size="sm" variant="outline" onClick={() => setRetry(v => v + 1)}>{t('common.retry')}</Button>
          </div> : !privateDetails ? <p role="status" className="text-sm text-ink-muted">{t('common.loading')}</p> : <>
            {(status === 'upcoming' || status === 'in_progress') && <div className="rounded-xl border border-gray-100 p-3">
              <p className="label">{t(meetup.format === 'online' ? 'meetups.link' : 'meetups.location')}</p>
              {meetup.format === 'online' && validMeetingLink(privateDetails.meetingLink)
                ? <a href={privateDetails.meetingLink} target="_blank" rel="noopener noreferrer" className="break-all text-sm font-semibold text-primary-600 underline">{privateDetails.meetingLink}</a>
                : <p className="break-words text-sm">{privateDetails.location || t('profile.empty')}</p>}
            </div>}
            <p className="label">{t('meetups.participants')}</p>
            <div className="flex flex-wrap gap-2">
              {privateDetails.participants.map(person => <span key={person.id} className="chip max-w-full bg-primary-50 text-primary-700">
                <Avatar student={person} size="sm" /><span className="break-all">{person.name}</span>
              </span>)}
            </div>
          </> : <p className="rounded-xl bg-primary-50 p-3 text-sm text-primary-700">{t('meetups.privateHint')}</p>}
          <MeetupActions meetup={meetup} onEdit={() => setEditing(true)} />
        </div>}
    </Modal>
  );
}

export function MeetupsPage() {
  const { user, meetupState, profileFailed } = useApp();
  const { t, l, language } = useLanguage();
  const [filters, setFilters] = useState<MeetupFilters>({ ...DEFAULT_MEETUP_FILTERS });
  const [showCreate, setShowCreate] = useState(false);
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('meetup');
  const selected = meetupState.items.find(meetup => meetup.id === selectedId);
  const filtered = useMemo(() => filterMeetups(meetupState.items, filters, user, meetupState.now, language),
    [meetupState.items, filters, user, meetupState.now, language]);
  const set = <K extends keyof MeetupFilters>(key: K, value: MeetupFilters[K]) => setFilters(prev => ({ ...prev, [key]: value }));
  const open = (id: string, edit = false) => setParams(edit ? { meetup: id, edit: '1' } : { meetup: id });
  const close = () => setParams({});
  const canCreate = user.setupComplete && !profileFailed && meetupState.status === 'ready' && !meetupState.busyId;
  return <div>
    <PageHeader icon={CalendarDays} title={t('meetups.title')} subtitle={t('meetups.subtitle')} action={
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" disabled={!!meetupState.busyId} onClick={() => void meetupState.refresh()}><RefreshCw className="h-4 w-4" />{t('discover.refresh')}</Button>
        <Button disabled={!canCreate} onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" />{t('meetups.create')}</Button>
      </div>
    } />
    {!user.setupComplete && <p className="mb-3 text-sm text-ink-muted">{t('meetups.completeProfile')}</p>}
    <MeetupFeedback messages />
    <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
      {(['upcoming', 'organized', 'joined', 'past'] as const).map(section => (
        <button key={section} type="button" aria-pressed={filters.section === section} onClick={() => set('section', section)}
          className={`shrink-0 rounded-xl px-4 py-2 text-sm font-semibold ${filters.section === section ? 'bg-primary-600 text-white shadow-soft' : 'bg-white text-ink-muted hover:bg-primary-50'}`}>
          {t(`meetups.section.${section}`)}
        </button>
      ))}
    </div>
    <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
      {(['All', ...meetupCategories] as const).map(category => <button key={category} type="button" aria-pressed={filters.category === category}
        onClick={() => set('category', category)} className={`shrink-0 rounded-xl px-3 py-2 text-xs font-semibold ${filters.category === category ? 'bg-primary-50 text-primary-700' : 'bg-white text-ink-muted'}`}>{l(category)}</button>)}
    </div>
    <div className="card mb-5 space-y-3 p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="label">{t('common.search')}<div className="relative mt-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted" />
          <input className="input pl-9" aria-label={t('meetups.search')} placeholder={t('meetups.search')} value={filters.query} onChange={e => set('query', e.target.value)} />
        </div></label>
        <div><label className="label" htmlFor="meetup-filter-format">{t('profile.format')}</label><select id="meetup-filter-format" className="input" value={filters.format} onChange={e => set('format', e.target.value as MeetupFilters['format'])}>
          <option value="">{t('discover.anyFormat')}</option><option value="online">{l('Online')}</option><option value="in_person">{l('In person')}</option>
        </select></div>
        <div><label className="label" htmlFor="meetup-filter-sort">{t('discover.sort')}</label><select id="meetup-filter-sort" className="input" value={filters.sort} onChange={e => set('sort', e.target.value as MeetupFilters['sort'])}>
          <option value="soonest">{t('meetups.soonest')}</option><option value="latest">{t('meetups.latest')}</option><option value="name">{t('discover.nameSort')}</option>
        </select></div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {([['openSpots','meetups.openSpots'], ['upcomingOnly','meetups.upcomingOnly'], ['myDays','meetups.myDays'], ['relevant','meetups.relevant']] as const).map(([key, label]) => (
          <label key={key} className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" checked={filters[key]} onChange={e => set(key, e.target.checked)} className="accent-primary-600" />{t(label)}</label>
        ))}
        <Button size="sm" variant="ghost" onClick={() => setFilters({ ...DEFAULT_MEETUP_FILTERS, section: filters.section })}>{t('discover.clear')}</Button>
      </div>
    </div>
    {meetupState.status === 'ready' && <>
      <p className="mb-3 text-sm text-ink-muted" role="status">{t('meetups.count').replace('{count}', String(filtered.length))}</p>
      {filtered.length === 0 ? <EmptyState icon={<BookOpen className="h-7 w-7" />} title={t('meetups.noResults')} description={t('meetups.tryFilters')} />
        : <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map(meetup => <MeetupCard key={meetup.id} meetup={meetup} onOpen={edit => open(meetup.id, edit)} />)}
        </div>}
    </>}
    {selected && meetupState.status === 'ready' && <MeetupDetailsModal key={selected.id} meetup={selected} editInitially={params.get('edit') === '1'} onClose={close} />}
    {selectedId && !selected && meetupState.status === 'ready' && <Modal open title={t('meetups.details')} onClose={close}><p role="status">{t('meetups.closed')}</p></Modal>}
    {showCreate && <Modal open title={t('meetups.createTitle')} onClose={() => { if (!meetupState.busyId) setShowCreate(false); }}>
      <MeetupForm onSaved={id => { setShowCreate(false); setFilters({ ...DEFAULT_MEETUP_FILTERS, section: 'organized' }); open(id); }} onCancel={() => setShowCreate(false)} />
    </Modal>}
  </div>;
}
