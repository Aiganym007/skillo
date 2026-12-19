import { useMemo, useState, type FormEvent } from 'react';
import {
  CalendarDays, MapPin, Users, Plus, BookOpen, Trophy, Palette, Laptop, Globe, Coffee,
} from 'lucide-react';
import type { Meetup, MeetupCategory } from '@/types';
import { meetupCategories, categoryColors } from '@/data/meetups';
import { getStudent } from '@/services/matching';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/EmptyState';
import { Modal } from '@/components/Modal';

const categoryIcon: Record<MeetupCategory, typeof BookOpen> = {
  Study: BookOpen,
  Sports: Trophy,
  Arts: Palette,
  Tech: Laptop,
  Culture: Globe,
  Social: Coffee,
};

function MeetupCard({ meetup, onOpen }: { meetup: Meetup; onOpen: (m: Meetup) => void }) {
  const { user, joinedMeetupIds, toggleMeetup } = useApp();
  const { t, l } = useLanguage();
  const host = meetup.hostId === user.id ? user : getStudent(meetup.hostId);
  const Icon = categoryIcon[meetup.category];
  const joined = joinedMeetupIds.includes(meetup.id);
  const full = meetup.attendees.length >= meetup.capacity;

  return (
    <article className="card flex flex-col p-5 transition hover:shadow-lift">
      <div className="flex items-start justify-between gap-3">
        <span className={`chip ${categoryColors[meetup.category]}`}>
          <Icon className="h-3.5 w-3.5" />
          {l(meetup.category)}
        </span>
        <span className="text-xs font-medium text-ink-subtle">
          {meetup.attendees.length}/{meetup.capacity} {t('meetups.attending')}
        </span>
      </div>
      <h3 className="mt-3 font-bold leading-snug text-ink"><button type="button" className="text-left hover:text-primary-600 hover:underline" onClick={() => onOpen(meetup)}>{l(meetup.title)}</button></h3>
      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-muted">{l(meetup.description)}</p>
      <div className="mt-4 space-y-1.5 text-sm text-ink-muted">
        <p className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-primary-500" />
          {l(meetup.date)} · {l(meetup.time)}
        </p>
        <p className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-primary-500" />
          {l(meetup.location)}
        </p>
        <p className="flex items-center gap-2">
          <Users className="h-4 w-4 text-primary-500" />
          {t('meetups.hostedBy')} {host?.name ?? l("Student")}
        </p>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
        <div className="flex -space-x-2">
          {meetup.attendees.slice(0, 4).map((id) => {
            const s = id === 'me' ? user : getStudent(id);
            return s ? <Avatar key={id} student={s} size="sm" /> : null;
          })}
          {meetup.attendees.length > 4 && (
            <span className="grid h-8 w-8 place-items-center rounded-full bg-gray-100 text-[10px] font-bold text-ink-muted ring-2 ring-white">
              +{meetup.attendees.length - 4}
            </span>
          )}
        </div>
        <Button
          size="sm"
          variant={joined ? 'secondary' : 'primary'}
          disabled={!joined && full}
          onClick={() => toggleMeetup(meetup.id)}
        >
          {joined ? t('meetups.joined') : full ? l("Full") : t('common.join')}
        </Button>
      </div>
    </article>
  );
}

function MeetupDetailsModal({ meetup, onClose }: { meetup: Meetup; onClose: () => void }) {
  const { user, joinedMeetupIds, toggleMeetup } = useApp();
  const { t, l } = useLanguage();
  const host = meetup.hostId === user.id ? user : getStudent(meetup.hostId);
  const joined = joinedMeetupIds.includes(meetup.id);

  return (
    <Modal open onClose={onClose} title={l(meetup.title)}>
      <div className="space-y-4">
        <span className={`chip ${categoryColors[meetup.category]}`}>{l(meetup.category)}</span>
        <p className="text-sm leading-relaxed text-ink-muted">{l(meetup.description)}</p>
        <div className="space-y-2 rounded-xl bg-surface p-4 text-sm text-ink">
          <p className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-primary-500" /> {l(meetup.date)} · {l(meetup.time)}
          </p>
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary-500" /> {l(meetup.location)}
          </p>
          <p className="flex items-center gap-2">
            <Users className="h-4 w-4 text-primary-500" /> {meetup.attendees.length}/{meetup.capacity}{' '}
            {t('meetups.attending')}
          </p>
        </div>
        <div>
          <p className="label">{l("Attendees")}</p>
          <div className="flex flex-wrap gap-2">
            {meetup.attendees.map((id) => {
              const s = id === 'me' ? user : getStudent(id);
              if (!s) return null;
              return (
                <span key={id} className="chip bg-primary-50 text-primary-700">
                  <Avatar student={s} size="sm" /> {s.name}
                </span>
              );
            })}
          </div>
        </div>
        {host && (
          <div className="flex items-center gap-3 rounded-xl border border-gray-100 p-3">
            <Avatar student={host} size="md" />
            <div>
              <p className="text-sm font-bold text-ink">{host.name}</p>
              <p className="text-xs text-ink-muted">{l(host.degree)}</p>
            </div>
          </div>
        )}
        <div className="flex gap-2 pt-2">
          <Button
            className="flex-1"
            variant={joined ? 'secondary' : 'primary'}
            onClick={() => {
              toggleMeetup(meetup.id);
            }}
          >
            {joined ? t('common.leave') : t('common.join')}
          </Button>
          <Button variant="outline" onClick={onClose}>
            {t('common.cancel')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function CreateMeetupModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { createMeetup, user } = useApp();
  const { t, l } = useLanguage();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<MeetupCategory>('Study');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
  const [capacity, setCapacity] = useState(10);
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date.trim() || !time.trim() || !location.trim()) {
      setError('Please fill in the name, date, time and location.');
      return;
    }
    createMeetup({
      title,
      description,
      category,
      date,
      time,
      location,
      capacity,
    });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={t('meetups.createTitle')}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label" htmlFor="mu-title">{t('meetups.name')}</label>
          <input id="mu-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={l("Weekly study jam")} />
        </div>
        <div>
          <label className="label" htmlFor="mu-desc">{t('meetups.description')}</label>
          <textarea id="mu-desc" rows={3} className="input resize-none" value={description} onChange={(e) => setDescription(e.target.value)} placeholder={l("What will happen at your meetup?")} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="mu-cat">{t('meetups.category')}</label>
            <select id="mu-cat" className="input" value={category} onChange={(e) => setCategory(e.target.value as MeetupCategory)}>
              {meetupCategories.map((c) => (
                <option key={c} value={c}>{l(c)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="mu-cap">{t('meetups.capacity')}</label>
            <input id="mu-cap" type="number" min={2} max={200} className="input" value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} />
          </div>
          <div>
            <label className="label" htmlFor="mu-date">{t('meetups.date')}</label>
            <input id="mu-date" className="input" value={date} onChange={(e) => setDate(e.target.value)} placeholder={l("Dec 30, 2026")} />
          </div>
          <div>
            <label className="label" htmlFor="mu-time">{t('meetups.time')}</label>
            <input id="mu-time" className="input" value={time} onChange={(e) => setTime(e.target.value)} placeholder={l("6:00 PM")} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="mu-loc">{t('meetups.location')}</label>
          <input id="mu-loc" className="input" value={location} onChange={(e) => setLocation(e.target.value)} placeholder={l("Library, Room 204")} />
        </div>
        {error && <p className="rounded-xl bg-error-light px-4 py-2.5 text-sm font-medium text-error">{l(error)}</p>}
        <p className="text-xs text-ink-subtle">
          {l("Creating as")} {user.name}. {l("Demo data only — meetups are not persisted yet.")}
        </p>
        <div className="flex gap-2 pt-1">
          <Button type="submit" className="flex-1">{t('common.create')}</Button>
          <Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button>
        </div>
      </form>
    </Modal>
  );
}

export function MeetupsPage() {
  const { meetups } = useApp();
  const { t, l } = useLanguage();
  const [category, setCategory] = useState<MeetupCategory | 'All'>('All');
  const [showCreate, setShowCreate] = useState(false);
  const [details, setDetails] = useState<Meetup | null>(null);

  const filtered = useMemo(
    () => (category === 'All' ? meetups : meetups.filter((m) => m.category === category)),
    [meetups, category]
  );

  return (
    <div>
      <PageHeader
        icon={CalendarDays}
        title={t('meetups.title')}
        subtitle={t('meetups.subtitle')}
        action={
          <Button onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4" />
            {t('meetups.create')}
          </Button>
        }
      />

      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {(['All', ...meetupCategories] as const).map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`shrink-0 cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition ${
              category === c ? 'bg-primary-600 text-white shadow-soft' : 'bg-white text-ink-muted hover:bg-primary-50'
            }`}
          >
            {l(c)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-7 w-7" />}
          title={t('meetups.empty')}
          action={
            <Button onClick={() => setShowCreate(true)}>
              <Plus className="h-4 w-4" />
              {t('meetups.create')}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((m) => (
            <div key={m.id} className="cursor-pointer" onClick={() => setDetails(m)}>
              <MeetupCard meetup={m} onOpen={setDetails} />
            </div>
          ))}
        </div>
      )}

      {details && <MeetupDetailsModal meetup={details} onClose={() => setDetails(null)} />}
      {showCreate && <CreateMeetupModal open={showCreate} onClose={() => setShowCreate(false)} />}
    </div>
  );
}
