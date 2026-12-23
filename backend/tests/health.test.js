const { test, before, after, describe, mock } = require('node:test');
const assert = require('node:assert/strict');
const { connect, disconnect, makeUser, bearer } = require('./helpers/setup');
const axios = require('axios');
const request = require('supertest');
const app = require('../app');
const Assessment = require('../models/Assessment');
const AssessmentAttempt = require('../models/AssessmentAttempt');
const AssessmentResult = require('../models/AssessmentResult');
const Weekly = require('../models/WeeklyAssessmentSummary');
const Goal = require('../models/Goal');
const Food = require('../models/Food');
const Notification = require('../models/Notification');
const ExercisePredefined = require('../models/ExercisePredefined');
const User = require('../models/User');
const seed = require('../data/assessments');
const { severityFor } = require('../services/assessmentScoring');
const { recordScore } = require('../services/weeklySummary');
const { buildMessages } = require('../services/openrouterService');
const { weekStartOf, toDayKey, DAY_MS } = require('../utils/dateUtils');
const jobs = require('../jobs');

const ids = {};
before(async () => {
  await connect();
  (await Assessment.insertMany(seed)).forEach((a) => { ids[a.name] = String(a._id); });
});
after(disconnect);

const as = (person) => {
  const call = (method) => (url, body) => request(app)[method](url).set(bearer(person.token)).send(body);
  return { get: (url) => request(app).get(url).set(bearer(person.token)), post: call('post'), put: call('put'), del: call('delete') };
};
/** Picks the same option for every question. */
const all = (name, option) => Object.fromEntries(seed.find((a) => a.name === name).questions.map((_, i) => [i, option]));
const submit = (person, name, answers) => as(person).post(`/api/assessments/${ids[name]}/submit`, { answers });

describe('assessments', () => {
  test('GHQ-12 reports high distress at the maximum score of 12', async () => {
    const res = await submit(await makeUser(), 'GHQ-12', all('GHQ-12', 3));
    assert.equal(res.status, 201);
    assert.equal(res.body.result.totalScore, 12);
    assert.equal(res.body.result.severityLabel, 'High');
    assert.deepEqual([0, 2, 3, 6, 7].map((s) => severityFor('GHQ-12', s)), ['Low', 'Low', 'Moderate', 'Moderate', 'High']);
  });

  test('any sign of self-harm on PHQ-9 is flagged, even with a low score', async () => {
    const flagged = await submit(await makeUser(), 'PHQ-9', { ...all('PHQ-9', 0), 8: 1 });
    assert.equal(flagged.body.result.severityLabel, 'Minimal');
    assert.equal(flagged.body.result.needsSupport, true);
    const clear = await submit(await makeUser(), 'PHQ-9', { ...all('PHQ-9', 1), 8: 0 });
    assert.equal(clear.body.result.needsSupport, false);
  });

  test('empty, partial and invalid answers are refused', async () => {
    const a = await makeUser();
    const full = all('GAD-7', 0);
    const partial = { ...full };
    delete partial[6];
    for (const answers of [{}, partial, { ...full, 6: 9 }, { ...full, 6: 'x' }, { ...full, 7: 0 }, { ...full, abc: 0 }, null]) {
      assert.equal((await submit(a, 'GAD-7', answers)).status, 400);
    }
    assert.equal(await AssessmentResult.countDocuments({ userId: a.id }), 0);
  });

  test('only one attempt a day counts, even when sent at the same moment', async () => {
    const a = await makeUser();
    const all5 = await Promise.all(Array.from({ length: 5 }, () => submit(a, 'GAD-7', all('GAD-7', 1))));
    assert.deepEqual(all5.map((r) => r.status).sort(), [201, 409, 409, 409, 409]);
    assert.equal(await AssessmentResult.countDocuments({ userId: a.id }), 1);
    assert.equal(await AssessmentAttempt.countDocuments({ userId: a.id }), 1);
  });

  test('different assessments taken together share one week', async () => {
    const a = await makeUser();
    await Promise.all(['GAD-7', 'PHQ-9', 'GHQ-12'].map((n) => submit(a, n, all(n, 0))));
    const weeks = await Weekly.find({ userId: a.id });
    assert.equal(weeks.length, 1);
    assert.deepEqual([weeks[0].gadScore, weeks[0].phqScore, weeks[0].ghqScore], [0, 0, 0]);
  });

  test('weeks follow the calendar, also when used every few days', async () => {
    const { id } = await makeUser();
    const day = (s) => new Date(`${s}T10:00:00Z`);
    for (const d of ['2026-03-05', '2026-03-10', '2026-03-15', '2026-03-16', '2026-03-31']) await recordScore(id, 'GAD-7', 5, day(d));
    const weeks = await Weekly.find({ userId: id }).sort('weekNumber');
    assert.deepEqual(weeks.map((w) => w.weekNumber), [1, 2, 3, 5]);
    assert.equal(toDayKey(weeks[1].weekStartDate), '2026-03-09');
  });

  test('the trend needs five complete weeks and uses stored scores', async () => {
    const a = await makeUser();
    const few = await as(a).get('/api/assessments/user/trend-prediction');
    assert.equal(few.body.available, false);
    for (let i = 0; i < 5; i += 1) {
      await Weekly.create({ userId: a.id, weekNumber: i + 1, gadScore: i, phqScore: i, ghqScore: i, weekStartDate: new Date() });
    }
    const post = mock.method(axios, 'post', async () => ({ data: { trend: 'Worsening' } }));
    const ok = await as(a).get('/api/assessments/user/trend-prediction');
    assert.deepEqual([ok.body.available, ok.body.trend], [true, 'worsening']);
    assert.equal(post.mock.calls[0].arguments[1].gad_w5, 4);
    post.mock.mockImplementation(async () => { throw new Error('down'); });
    assert.equal((await as(a).get('/api/assessments/user/trend-prediction')).status, 503);
    post.mock.restore();
  });

  test("one person's data never reaches another person's AI prompt", async () => {
    const secret = buildMessages({ assessmentType: 'PHQ-9', score: 26, severity: 'Severe', age: 41 });
    const next = buildMessages({ assessmentType: 'GAD-7', score: 1, severity: 'Minimal', age: 20 });
    assert.match(JSON.stringify(secret), /41/);
    assert.doesNotMatch(JSON.stringify(next), /PHQ-9|26|Severe|41/);
    assert.equal(secret[0].content, next[0].content);
  });
});

describe('goals', () => {
  test('a score of zero completes a goal, and cannot start one', async () => {
    const a = await makeUser();
    await AssessmentResult.create({ userId: a.id, assessmentId: ids['GAD-7'], assessmentName: 'GAD-7', totalScore: 10 });
    assert.equal((await as(a).post('/api/goals/start', { goalType: 'gad7' })).status, 201);
    await submit(a, 'GAD-7', all('GAD-7', 0));
    const goal = await Goal.findOne({ userId: a.id });
    assert.deepEqual([goal.currentValue, goal.status, goal.isActive], [0, 'completed', false]);
    const again = await as(a).post('/api/goals/start', { goalType: 'gad7' });
    assert.deepEqual([again.status, again.body.code], [400, 'NO_ROOM_TO_IMPROVE']);
  });

  test('only one active goal per type, even at the same moment', async () => {
    const a = await makeUser({ weightKg: 80 });
    const res = await Promise.all(Array.from({ length: 4 }, () => as(a).post('/api/goals/start', { goalType: 'weight' })));
    assert.deepEqual(res.map((r) => r.status).sort(), [201, 409, 409, 409]);
  });

  test("nobody can touch another person's goal", async () => {
    const a = await makeUser({ weightKg: 80 });
    const { body } = await as(a).post('/api/goals/start', { goalType: 'weight' });
    assert.equal((await as(await makeUser()).del(`/api/goals/${body.goal._id}`)).status, 404);
    assert.equal((await as(a).del('/api/goals/not-an-id')).status, 400);
    assert.equal((await as(a).del(`/api/goals/${body.goal._id}`)).status, 200);
  });

  test('a weight goal never aims below a healthy weight, and can go up', async () => {
    const a = await makeUser({ weightKg: 55, heightCm: 170 });
    const down = await as(a).post('/api/goals/start', { goalType: 'weight', improvementDirection: 'decrease' });
    assert.deepEqual([down.status, down.body.code], [400, 'TARGET_TOO_LOW']);
    const up = await as(a).post('/api/goals/start', { goalType: 'weight', improvementDirection: 'increase' });
    assert.deepEqual([up.status, up.body.goal.title], [201, 'Gain Weight']);
    assert.ok(Math.abs(up.body.goal.targetValue - 60.5) < 0.001);
  });

  test('exercise moves the calories goal', async () => {
    const a = await makeUser();
    const run = await ExercisePredefined.create({ name: 'Run', type: 'continuous', caloriesPerMinute: 10 });
    const today = toDayKey(new Date());
    const day = new Date().toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
    const log = (duration) => as(a).post('/api/fitness/log', { exerciseId: run._id, exerciseModel: 'ExercisePredefined', day, date: today, duration });
    await log(10);
    const start = await as(a).post('/api/goals/start', { goalType: 'calories_burned' });
    assert.equal(start.body.goal.baseValue, 100);
    await log(10);
    assert.equal((await Goal.findOne({ userId: a.id })).status, 'completed');
  });
});

describe('challenges', () => {
  test('points come from the server and cannot be claimed early or twice', async () => {
    const a = await makeUser();
    await as(a).post('/api/gamification/challenge/start', { challengeId: { id: 1, xp: 99999, totalDays: 1 } });
    await as(a).post('/api/gamification/challenge/start', { challengeId: 2 });
    assert.equal((await as(a).post('/api/gamification/challenge/start', { challengeId: 2 })).status, 409);
    assert.equal((await as(a).post('/api/gamification/challenge/start', { challengeId: 777 })).status, 404);
    const many = await Promise.all(Array.from({ length: 5 }, () => as(a).post('/api/gamification/challenge/update', { challengeId: 1 })));
    assert.equal(many.filter((r) => r.status === 200).length, 1);
    assert.equal((await User.findById(a.id)).totalPoints, 50);
    const week = await as(a).post('/api/gamification/challenge/update', { challengeId: 2 });
    assert.equal(week.body.isCompleted, false);
    assert.equal(week.body.profile.streak.current, 1);
  });
});

describe('fitness and food', () => {
  test('weeks start on Monday in every time zone', () => {
    assert.equal(weekStartOf('2026-12-24'), '2026-12-21');
    assert.equal(weekStartOf('2026-12-21'), '2026-12-21');
    assert.equal(weekStartOf('2026-12-27'), '2026-12-21');
  });

  test('logging an exercise twice adds up, and deleting a custom one keeps its log', async () => {
    const a = await makeUser();
    const { body } = await as(a).post('/api/fitness/custom', { name: 'Hops', type: 'discrete', caloriesPerRep: 0.5 });
    const entry = { exerciseId: body.exercise._id, exerciseModel: 'ExerciseCustom', day: 'Monday', date: '2026-12-24', reps: 10 };
    assert.equal((await as(a).post('/api/fitness/log', entry)).status, 201);
    const second = await as(a).post('/api/fitness/log', entry);
    assert.deepEqual([second.status, second.body.log.reps, second.body.log.caloriesBurned, second.body.wasIncremented], [200, 20, 10, true]);
    assert.equal((await as(await makeUser()).post('/api/fitness/log', entry)).status, 404);
    await as(a).del(`/api/fitness/custom/${body.exercise._id}`);
    const week = await as(a).get('/api/fitness/logs/week?date=2026-12-24');
    assert.equal(week.body.activities.Monday[0].name, 'Hops');
    const edited = await as(a).put(`/api/fitness/log/${second.body.log._id}`, { reps: 40 });
    assert.equal(edited.body.log.caloriesBurned, 20);
  });

  test('meal totals follow every change, and private foods stay private', async () => {
    const a = await makeUser();
    const b = await makeUser();
    const { body } = await as(a).post('/api/foods/custom', { name: 'Dal', calories: 100, protein: 0.1, carbs: 20, fat: 0, grams: 100 });
    const entry = { date: '2026-12-24', mealType: 'Snacks', foodId: body.food._id, quantity: 3 };
    assert.equal((await as(b).post('/api/meals/log', entry)).status, 404);
    const logged = await as(a).post('/api/meals/log', entry);
    assert.deepEqual([logged.body.dailyLog.totalCalories, logged.body.dailyLog.totalProtein], [300, 0.3]);
    const url = `/api/meals/${logged.body.mealItem._id}`;
    assert.equal((await as(b).put(url, { quantity: 9 })).status, 404);
    assert.equal((await as(a).put(url, { quantity: 1 })).body.dailyLog.totalCalories, 100);
    assert.equal((await as(a).get('/api/meals/daily?date=2026-12-24')).body.meals.Snacks[0].foodName, 'Dal');
    assert.equal((await as(a).del(url)).body.dailyLog.totalCalories, 0);
    assert.equal((await as(a).post('/api/foods/custom', { name: 'Bad', calories: -5, protein: 0, carbs: 0, fat: 0, grams: 1 })).status, 400);
    assert.ok(await Food.exists({ _id: body.food._id }));
  });
});

describe('reminders', () => {
  test('people who took an assessment last week are not reminded', async () => {
    const active = await makeUser();
    const quiet = await makeUser();
    await submit(active, 'GAD-7', all('GAD-7', 0));
    await jobs.weeklyAssessmentReminder(new Date(Date.now() + DAY_MS));
    assert.equal(await Notification.countDocuments({ userId: active.id, templateId: 'WEEKLY_ASSESSMENT' }), 0);
    assert.equal(await Notification.countDocuments({ userId: quiet.id, templateId: 'WEEKLY_ASSESSMENT' }), 1);
    const list = await as(quiet).get('/api/notifications');
    assert.equal(list.body.notifications[0].action.target, '/dashboard/assessment');
    assert.equal(list.body.pagination.total, 1);
  });
});
