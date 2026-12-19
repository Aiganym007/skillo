// Run with Node 22.12+ using node --experimental-strip-types --test tests/education.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { educationLabel, majors, searchEducation, universities } from '../src/data/education.ts';

test('catalog keys are unique and every locale can find each item', () => {
  for (const list of [universities, majors]) {
    assert.equal(new Set(list.map(item => item.en)).size, list.length);
    for (const item of list) {
      for (const language of ['en', 'ru', 'kk']) {
        const label = educationLabel(list, item.en, language);
        assert.ok(label);
        assert.equal(label, item[language]);
        assert.ok(searchEducation(list, label.toUpperCase()).includes(item));
      }
    }
  }
});

test('university aliases and partial names resolve to a stable value', () => {
  for (const query of ['KbTu', 'КБТУ', 'қбту', 'Kazakh British Tech', 'Қазақстан-Британ', 'Казахстанско-британский']) {
    assert.equal(searchEducation(universities, query)[0].en, 'Kazakh-British Technical University');
  }
});

test('exact and prefix matches rank above substrings', () => {
  assert.equal(searchEducation(majors, 'law')[0].en, 'Law');
  assert.equal(searchEducation(majors, 'психол')[0].en, 'Psychology');
  assert.equal(searchEducation(majors, 'жасанды интеллект')[0].en, 'Artificial Intelligence');
  assert.equal(searchEducation(majors, 'computer science')[0].en, 'Computer Science');
});

test('unknown entries remain intact in every language', () => {
  const custom = 'My custom program 2026';
  assert.deepEqual(searchEducation(majors, custom), []);
  for (const language of ['en', 'ru', 'kk']) {
    assert.equal(educationLabel(majors, custom, language), custom);
  }
});
