import assert from 'node:assert/strict';
import test from 'node:test';
import { computeMatch, MATCH_WEIGHTS, compatibleFormats } from '../src/services/discoverMatching.ts';
import { filterMatches, DEFAULT_FILTERS } from '../src/services/discoverFilters.ts';

const me = {
  skillsToTeach: ['Python'], skillsToLearn: ['English'], interests: ['Music', 'Chess'],
  availability: ['Mon', 'Fri'], format: 'Both', university: 'Kazakh-British Technical University',
};
const candidate = {
  id: 'b', name: 'Dana', skillsToTeach: ['English'], skillsToLearn: ['Python'],
  interests: ['Music', 'Chess'], availability: ['Mon', 'Fri'], format: 'Online',
  university: 'КБТУ', major: 'Computer Science', degree: '', avatarUrl: '', bio: '', year: 2, degreeLevel: 'bachelor',
};
const empty = { ...candidate, skillsToTeach: [], skillsToLearn: [], interests: [], availability: [], format: '', university: '', major: '' };

test('perfect mutual exchange reaches 100 and both directions contribute equally', () => {
  assert.equal(Object.values(MATCH_WEIGHTS).reduce((sum, value) => sum + value, 0), 100);
  assert.equal(computeMatch(me, candidate).score, 100);
  assert.deepEqual(computeMatch(me, candidate).breakdown, MATCH_WEIGHTS);
  assert.equal(computeMatch(me, { ...empty, skillsToTeach: ['English'] }).score, 25);
  assert.equal(computeMatch(me, { ...empty, skillsToLearn: ['Python'] }).score, 25);
  assert.equal(computeMatch(me, empty).score, 0);
});

test('interests and availability use set intersection over union', () => {
  const result = computeMatch(me, { ...empty, interests: ['Chess', 'Hiking', 'chess'], availability: ['Fri', 'Fri', 'Wed'] });
  assert.equal(result.breakdown.interests, 5);
  assert.equal(result.breakdown.availability, 5);
  assert.equal(result.score, 10);
  assert.equal(computeMatch({}, empty).score, 0);
});

test('meeting formats and universities require nonempty compatible values', () => {
  for (const [a, b] of [['Online', 'Online'], ['in_person', 'In person'], ['both', 'online'], ['In person', 'Both'], ['Both', 'Both']]) {
    assert.equal(compatibleFormats(a, b), true);
    assert.equal(compatibleFormats(b, a), true);
  }
  for (const [a, b] of [['Online', 'In person'], ['', ''], ['invalid', 'both']]) {
    assert.equal(compatibleFormats(a, b), false);
  }
  assert.equal(computeMatch(me, candidate).breakdown.university, 10);
  assert.equal(computeMatch(me, { ...candidate, university: 'Nazarbayev University' }).breakdown.university, 0);
  assert.equal(computeMatch({}, empty).breakdown.university, 0);
});

test('Unicode, case and spacing normalize whole labels without substring matching', () => {
  const result = computeMatch({ skillsToLearn: ['  ＰＹＴＨＯＮ ', 'Cafe\u0301', 'Data    Science', 'Java'] }, {
    ...empty, skillsToTeach: ['Python', 'Café', 'data science', 'JavaScript', 'python'],
  });
  assert.deepEqual(result.youCanLearn, ['Python', 'Café', 'data science']);
  assert.equal(result.score, 25);
  assert.equal(computeMatch({ skillsToLearn: ['Java'] }, { ...empty, skillsToTeach: ['JavaScript'] }).score, 0);
});

test('deterministic scores and bounds with partial input', () => {
  for (const profile of [candidate, empty, { ...candidate, interests: undefined, availability: undefined }]) {
    for (const current of [me, {}, { skillsToLearn: [] }]) {
      const result = computeMatch(current, profile);
      assert.ok(Number.isInteger(result.score) && result.score >= 0 && result.score <= 100);
      assert.deepEqual(result, computeMatch(current, profile));
    }
  }
});

test('search supports all education aliases, names, skills and combined filters', () => {
  const results = [computeMatch(me, candidate), computeMatch(me, { ...empty, id: 'a', name: 'Aruzhan' })];
  for (const query of ['DANA', 'КБТУ', 'ҚБТУ', 'kbtu', 'Компьютерные науки', 'Компьютерлік ғылымдар', 'English', 'Python']) {
    assert.deepEqual(filterMatches(results, { ...DEFAULT_FILTERS, query }, 'en').map(r => r.student.id), ['b'], query);
  }
  const filters = { ...DEFAULT_FILTERS, university: 'KBTU', major: 'CS', teach: 'English', learn: 'Python', format: 'online', days: ['Mon', 'Fri'], minimum: 90 };
  assert.equal(filterMatches(results, filters, 'kk').length, 1);
  assert.equal(filterMatches(results, { ...filters, days: ['Wed'] }, 'ru').length, 0);
  assert.equal(filterMatches(results, { ...filters, format: 'in_person' }, 'en').length, 0);
  assert.equal(filterMatches(results, DEFAULT_FILTERS, 'en').length, 2);
});

test('ranking defaults to score, breaks ties by id, and supports name sorting', () => {
  const results = [computeMatch(me, candidate), computeMatch(me, { ...candidate, id: 'a', name: 'Zarina' }), computeMatch(me, { ...empty, id: 'c', name: 'Aruzhan' })];
  assert.deepEqual(filterMatches(results, DEFAULT_FILTERS, 'en').map(r => r.student.id), ['a', 'b', 'c']);
  assert.deepEqual(filterMatches(results, { ...DEFAULT_FILTERS, sort: 'name' }, 'en').map(r => r.student.id), ['c', 'b', 'a']);
  assert.deepEqual(filterMatches([], DEFAULT_FILTERS, 'en'), []);
});
