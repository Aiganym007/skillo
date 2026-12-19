import type { AccountProfile, Language, MeetupCategory, MeetupDraft, MeetupFormat, MeetupStatus, MeetupSummary } from '../types/index.ts';
import { normalizeLabel } from './discoverMatching.ts';
import { localizeContent } from '../i18n/content.ts';

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function meetupStatus(meetup: MeetupSummary, now: number): MeetupStatus {
  if (meetup.cancelledAt) return 'cancelled';
  const start = Date.parse(meetup.startsAt);
  if (start > now) return 'upcoming';
  return start + meetup.duration * 60000 > now ? 'in_progress' : 'completed';
}

export function formatMeetupDate(value: string, language: Language) {
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export function localDateTime(date: string, time: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const value = new Date(date + 'T' + time + ':00');
  if (!Number.isFinite(value.getTime())) return null;
  const parts = localDateFields(value.toISOString());
  return parts.date === date && parts.time === time ? value : null;
}

export function localDateFields(value: string) {
  const date = new Date(value);
  const pad = (part: number) => String(part).padStart(2, '0');
  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
}

export function validMeetingLink(value: string) {
  if (value.length > 2048 || !/^https:\/\/[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?(:[0-9]{1,5})?([/?#][^\s]*)?$/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password && (!url.port || Number(url.port) > 0);
  } catch {
    return false;
  }
}

export function validateMeetup(draft: MeetupDraft, now = Date.now(), minimumCapacity = 2) {
  if (!draft.title.trim() || !draft.description.trim() || !draft.topic.trim()
      || draft.title.trim().length > 120 || draft.description.trim().length > 2000 || draft.topic.trim().length > 80) {
    return 'meetups.invalidText';
  }
  const date = localDateTime(draft.date, draft.time);
  if (!date || date.getTime() <= now) return 'meetups.invalidDate';
  if (!Number.isInteger(draft.duration) || draft.duration < 15 || draft.duration > 480) return 'meetups.invalidDuration';
  if (!Number.isInteger(draft.capacity) || draft.capacity < Math.max(2, minimumCapacity) || draft.capacity > 200) return 'meetups.invalidCapacity';
  if (draft.format === 'online' && !validMeetingLink(draft.meetingLink.trim())) return 'meetups.invalidLink';
  if (draft.format === 'in_person' && (!draft.location.trim() || draft.location.trim().length > 300)) return 'meetups.invalidLocation';
  return null;
}

export type MeetupSection = 'upcoming' | 'organized' | 'joined' | 'past';

export interface MeetupFilters {
  query: string;
  category: MeetupCategory | 'All';
  format: MeetupFormat | '';
  openSpots: boolean;
  upcomingOnly: boolean;
  myDays: boolean;
  relevant: boolean;
  section: MeetupSection;
  sort: 'soonest' | 'latest' | 'name';
}

export const DEFAULT_MEETUP_FILTERS: MeetupFilters = {
  query: '', category: 'All', format: '', openSpots: false, upcomingOnly: false, myDays: false, relevant: false, section: 'upcoming', sort: 'soonest',
};

export function matchesMeetupQuery(meetup: MeetupSummary, query: string) {
  const term = normalizeLabel(query);
  const values = [meetup.title, meetup.topic, meetup.description, meetup.organizer.name];
  const labels = [meetup.topic, meetup.category].flatMap(label => (['en', 'ru', 'kk'] as const).map(language => localizeContent(label, language)));
  return !term || [...values, ...labels].some(value => normalizeLabel(value).includes(term));
}

export function filterMeetups(meetups: MeetupSummary[], filters: MeetupFilters, user: Pick<AccountProfile, 'id' | 'availability' | 'skillsToLearn' | 'skillsToTeach'>, now: number, language: Language) {
  const skills = [...new Set([...user.skillsToLearn, ...user.skillsToTeach]
    .flatMap(skill => (['en', 'ru', 'kk'] as const).map(lang => normalizeLabel(localizeContent(skill, lang)))).filter(Boolean))]
    .map(skill => {
      const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(^|[^\\p{L}\\p{N}+#])${escaped}($|[^\\p{L}\\p{N}+#])`, 'u');
    });
  const collator = new Intl.Collator(language, { sensitivity: 'base' });
  return meetups.filter(meetup => {
    const status = meetupStatus(meetup, now);
    const organizer = meetup.organizer.id === user.id;
    const relevantSection = filters.section === 'upcoming' ? status === 'upcoming' || status === 'in_progress'
      : filters.section === 'organized' ? organizer
      : filters.section === 'joined' ? meetup.joined && !organizer
      : meetup.joined && (status === 'completed' || status === 'cancelled');
    return relevantSection && matchesMeetupQuery(meetup, filters.query)
      && (filters.category === 'All' || meetup.category === filters.category)
      && (!filters.format || meetup.format === filters.format)
      && (!filters.upcomingOnly || status === 'upcoming')
      && (!filters.openSpots || (status === 'upcoming' && meetup.participantCount < meetup.capacity))
      && (!filters.myDays || user.availability.includes(weekdays[new Date(meetup.startsAt).getDay()]))
      && (!filters.relevant || skills.some(skill => skill.test(normalizeLabel(meetup.topic))));
  }).sort((a, b) => {
    const difference = Date.parse(a.startsAt) - Date.parse(b.startsAt);
    const order = filters.sort === 'name' ? collator.compare(a.title, b.title) : filters.sort === 'latest' ? -difference : difference;
    return order || a.id.localeCompare(b.id);
  });
}

export function meetupCounts(meetups: MeetupSummary[], userId: string) {
  const active = meetups.filter(meetup => meetup.joined && !meetup.cancelledAt);
  const organized = active.filter(meetup => meetup.organizer.id === userId).length;
  return { total: active.length, organized, joined: active.length - organized };
}
