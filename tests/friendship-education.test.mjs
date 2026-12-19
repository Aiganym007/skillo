import assert from 'node:assert/strict';
import test from 'node:test';
import { displayLegacyDegree, educationDescription } from '../src/services/educationDisplay.ts';

test('legacy standalone degree labels are translated for display without guessing ambiguous values', () => {
  assert.equal(displayLegacyDegree(' bachelors ', 'en'), 'Bachelor’s degree');
  assert.equal(displayLegacyDegree("Bachelor’s degree", 'ru'), 'Бакалавриат');
  assert.equal(displayLegacyDegree('bachelors', 'kk'), 'Бакалавриат');
  assert.equal(displayLegacyDegree('Bachelor of Computer Science', 'en'), 'Bachelor of Computer Science');
  assert.equal(displayLegacyDegree('Custom degree program', 'ru'), 'Custom degree program');
  assert.equal(displayLegacyDegree('masters', 'en'), 'Master’s degree');
  assert.equal(displayLegacyDegree('PhD', 'en'), 'PhD');
});

test('structured education takes precedence and legacy values remain unchanged', () => {
  const profile = { degree: 'bachelors', degreeLevel: 'master', major: 'Computer Science', year: 0 };
  assert.equal(educationDescription(profile, 'en'), 'Master’s degree · Computer Science');
  assert.equal(profile.degree, 'bachelors');
  assert.equal(educationDescription({ ...profile, degreeLevel: '', major: '' }, 'en'), 'Bachelor’s degree');
});
