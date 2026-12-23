import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, startOfWeek, toDay, weekdayOf } from '../src/lib/dates.js';
import { bodyScore, mindScore, wellnessIndex } from '../src/lib/wellness.js';
import { ageOn, bmiCategory, bodyFat } from '../src/lib/body.js';
import { generalAdvice, meaningOf } from '../src/lib/assessments.js';
import { afterSignIn, homeFor } from '../src/lib/roles.js';

test('weeks start on Monday, also across a month or a year', () => {
  assert.equal(toDay(startOfWeek(new Date(2026, 1, 1))), '2026-01-26');
  assert.equal(toDay(startOfWeek(new Date(2026, 0, 5))), '2026-01-05');
  assert.equal(weekdayOf(new Date(2026, 1, 1)), 'Sunday');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-03-01', -1), '2028-02-29');
});

test('late at night is still today', () => assert.equal(toDay(new Date(2026, 4, 4, 23, 59)), '2026-05-04'));

test('mind score: 10 is best, 0 is a real score, and nothing is made up', () => {
  assert.equal(mindScore({ 'GAD-7': 0, 'PHQ-9': 0, 'GHQ-12': 0 }), 10);
  assert.equal(mindScore({ 'GAD-7': 21, 'PHQ-9': 27, 'GHQ-12': 12 }), 0);
  assert.equal(mindScore({ 'GAD-7': 21, 'PHQ-9': null }), 0);
  assert.equal(mindScore({}), null);
});

test('wellness index uses BMI only when there is one', () => {
  assert.equal(bodyScore(22), 10);
  assert.equal(bodyScore(60), 0);
  assert.equal(wellnessIndex({ 'GAD-7': 0 }, 22), 10);
  assert.equal(wellnessIndex({ 'GAD-7': 21 }, 22), 4);
  assert.equal(wellnessIndex({ 'GAD-7': 21 }, null), 0);
  assert.equal(wellnessIndex({}, 22), null);
});

test('age changes on the birthday', () => {
  assert.equal(ageOn('2000-05-04T00:00:00.000Z', new Date(2026, 4, 3)), 25);
  assert.equal(ageOn('2000-05-04', new Date(2026, 4, 4)), 26);
  assert.equal(ageOn(null), null);
});

test('BMI ranges have the right edges', () => {
  assert.deepEqual([18.4, 18.5, 24.9, 25, 30].map((b) => bmiCategory(b).name), ['Underweight', 'Healthy weight', 'Healthy weight', 'Overweight', 'Obesity']);
  assert.equal(bodyFat({ bmi: 100, dob: '1950-01-01', gender: 'female' }), 50);
});

test('after signing in, only pages of this site and of this role open', () => {
  assert.equal(afterSignIn('user', '/dashboard/goals'), '/dashboard/goals');
  for (const bad of ['//evil.test', '/\\evil.test', 'https://evil.test', 'javascript:alert(1)', '/admin/users', undefined]) assert.equal(afterSignIn('user', bad), '/dashboard');
  assert.equal(afterSignIn('admin', '/dashboard'), '/admin/users');
  assert.equal(homeFor('super admin'), '/admin/users');
});

test('every level has its own explanation, and strong ones never get the light advice', () => {
  const levels = { 'GAD-7': ['Minimal', 'Mild', 'Moderate', 'Severe'], 'PHQ-9': ['Minimal', 'Mild', 'Moderate', 'Moderately Severe', 'Severe'], 'GHQ-12': ['Low', 'Moderate', 'High'] };
  for (const [name, list] of Object.entries(levels)) assert.equal(new Set(list.map((l) => meaningOf(name, l)).filter(Boolean)).size, list.length);
  assert.equal(generalAdvice('Moderately Severe'), generalAdvice('Severe'));
  assert.notEqual(generalAdvice('Moderately Severe'), generalAdvice('Moderate'));
  assert.notEqual(generalAdvice('High'), generalAdvice('Low'));
});
