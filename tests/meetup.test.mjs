import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_MEETUP_FILTERS, filterMeetups, localDateFields, localDateTime, meetupCounts, meetupStatus, validMeetingLink, validateMeetup } from '../src/services/meetupLogic.ts';

const now = new Date('2026-12-19T12:00:00Z').getTime();
const startsAt = new Date(now + 86400000).toISOString();
const draft = { title: 'Python clinic', description: 'Learn loops', topic: 'Python', category: 'Tech',
  ...localDateFields(startsAt), duration: 60, capacity: 3, format: 'online', meetingLink: 'https://meet.example.com/abc', location: '' };
const meetup = { id: 'a', title: draft.title, description: draft.description, topic: draft.topic, category: 'Tech',
  startsAt, duration: 60, format: 'online', capacity: 3, participantCount: 2, joined: true,
  organizer: { id: 'user', name: 'Dana', avatarUrl: '' }, cancelledAt: null, revision: 0, participantVersion: 1 };
const user = { id: 'user', skillsToLearn: [' python '], skillsToTeach: [], availability: ['Sun'] };

test('date conversion uses local inputs and round-trips UTC, invalid calendar dates fail', () => {
  assert.equal(localDateTime(draft.date, draft.time).toISOString(), startsAt);
  assert.equal(localDateTime('2026-02-30', '10:00'), null);
  assert.equal(localDateTime('2026-12-20', '25:00'), null);
});

test('meetup form validates all required fields, date, duration, capacity, link and location', () => {
  assert.equal(validateMeetup(draft, now), null);
  for (const field of ['title', 'description', 'topic']) assert.equal(validateMeetup({ ...draft, [field]: ' \t ' }, now), 'meetups.invalidText');
  assert.equal(validateMeetup(draft, Date.parse(startsAt)), 'meetups.invalidDate');
  assert.equal(validateMeetup({ ...draft, duration: 14 }, now), 'meetups.invalidDuration');
  assert.equal(validateMeetup({ ...draft, duration: 60.5 }, now), 'meetups.invalidDuration');
  assert.equal(validateMeetup({ ...draft, capacity: 201 }, now), 'meetups.invalidCapacity');
  assert.equal(validateMeetup(draft, now, 4), 'meetups.invalidCapacity');
  assert.equal(validateMeetup({ ...draft, format: 'in_person' }, now), 'meetups.invalidLocation');
  assert.equal(validateMeetup({ ...draft, format: 'in_person', location: 'Room 2' }, now), null);
  for (const value of ['http://example.com', 'javascript:alert(1)', 'https://user:pass@example.com', 'https://example.com:99999', 'https://exa mple.com']) {
    assert.equal(validMeetingLink(value), false);
    assert.equal(validateMeetup({ ...draft, meetingLink: value }, now), 'meetups.invalidLink');
  }
  assert.ok(validMeetingLink(draft.meetingLink));
});

test('status is derived from start, end, and cancellation', () => {
  assert.equal(meetupStatus(meetup, now), 'upcoming');
  assert.equal(meetupStatus(meetup, Date.parse(startsAt)), 'in_progress');
  assert.equal(meetupStatus(meetup, Date.parse(startsAt) + 3600000), 'completed');
  assert.equal(meetupStatus({ ...meetup, cancelledAt: startsAt }, now), 'cancelled');
});

test('search, combined availability and relevant-skill filters, sections, sorting and counts', () => {
  const other = { ...meetup, id: 'b', title: 'English group', topic: 'English', description: 'Speaking', organizer: { id: 'other', name: 'Ali', avatarUrl: '' }, joined: true, format: 'in_person', participantCount: 3 };
  const cancelled = { ...other, id: 'c', cancelledAt: startsAt };
  const events = [meetup, other, cancelled];
  for (const query of ['PYTHON', 'loops', 'dana']) {
    assert.deepEqual(filterMeetups(events, { ...DEFAULT_MEETUP_FILTERS, query }, user, now, 'en').map(m => m.id), ['a']);
  }
  assert.deepEqual(filterMeetups(events, { ...DEFAULT_MEETUP_FILTERS, format: 'online', openSpots: true, myDays: true, relevant: true }, user, now, 'ru').map(m => m.id), ['a']);
  assert.deepEqual(filterMeetups(events, { ...DEFAULT_MEETUP_FILTERS, section: 'organized' }, user, now, 'en').map(m => m.id), ['a']);
  assert.deepEqual(filterMeetups(events, { ...DEFAULT_MEETUP_FILTERS, section: 'joined' }, user, now, 'en').map(m => m.id), ['b', 'c']);
  assert.deepEqual(filterMeetups(events, { ...DEFAULT_MEETUP_FILTERS, section: 'past' }, user, now, 'en').map(m => m.id), ['c']);
  assert.deepEqual(filterMeetups(events, { ...DEFAULT_MEETUP_FILTERS, sort: 'name' }, user, now, 'en').map(m => m.id), ['b', 'a']);
  assert.equal(filterMeetups([{ ...meetup, topic: 'Python workshop' }], { ...DEFAULT_MEETUP_FILTERS, relevant: true }, user, now, 'en').length, 1);
  assert.equal(filterMeetups([{ ...meetup, topic: 'JavaScript workshop' }], { ...DEFAULT_MEETUP_FILTERS, relevant: true }, { ...user, skillsToLearn: ['Java'] }, now, 'en').length, 0);
  assert.equal(filterMeetups([{ ...meetup, startsAt: new Date(now-60000).toISOString() }], { ...DEFAULT_MEETUP_FILTERS, upcomingOnly: true }, user, now, 'en').length, 0);
  assert.deepEqual(meetupCounts(events, user.id), { total: 2, organized: 1, joined: 1 });
});
