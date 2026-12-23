const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const { connect, disconnect, mongoose } = require('./helpers/setup');
const { up, down, migrations, appliedIds } = require('../migrations');
const { ADDED, REMOVED } = require('../migrations/008-indexes');
// Load every model, to compare its indexes with the migrated database.
require('../app');

const { ObjectId } = mongoose.Types;
const COLLECTIONS = ['users', 'otps', 'assessmentresults', 'assessmentattempts', 'weeklyassessmentsummaries', 'exerciselogs', 'exercisecustoms', 'goals'];
let db;

const u = new ObjectId();
const exercise = new ObjectId();
const at = (s) => new Date(`${s}T12:00:00Z`);

async function insertOldData() {
  await db.collection('users').insertMany([{ _id: u, email: 'a@example.test', role: 'user' }, { email: 'boss@example.test', role: 'superadmin' }]);
  await db.collection('assessmentresults').insertMany([
    { userId: u, assessmentName: 'GHQ-12', totalScore: 12, severityLabel: 'Low', answers: {}, createdAt: at('2026-01-05') },
    { userId: u, assessmentName: 'GHQ-12', totalScore: 1, severityLabel: 'Low', answers: {}, createdAt: at('2026-01-06') },
    { userId: u, assessmentName: 'PHQ-9', totalScore: 2, severityLabel: 'Minimal', answers: { 0: 1, 8: 1 }, createdAt: at('2026-01-06') },
    { userId: u, assessmentName: 'PHQ-9', totalScore: 2, severityLabel: 'Minimal', answers: { 0: 2, 8: 0 }, createdAt: at('2026-01-07') },
  ]);
  await db.collection('assessmentattempts').insertMany([
    { userId: u, assessmentType: 'GHQ-12', score: 12, severity: 'Low', takenAt: at('2026-01-05') },
    { userId: u, assessmentType: 'GAD-7', score: 3, severity: 'Minimal', takenAt: at('2026-01-05') },
    { userId: u, assessmentType: 'GAD-7', score: 4, severity: 'Minimal', takenAt: at('2026-01-05') },
  ]);
  await db.collection('weeklyassessmentsummaries').insertOne({ userId: u, weekNumber: 1, gadScore: 3, weekStartDate: null, lastUpdatedAt: at('2026-01-08') });
  await db.collection('exercisecustoms').insertOne({ _id: exercise, userId: u, name: 'Hops', type: 'discrete', caloriesPerRep: 1 });
  const log = { userId: u, exerciseId: exercise, exerciseModel: 'ExerciseCustom', duration: null };
  await db.collection('exerciselogs').insertMany([
    { ...log, day: 'Monday', weekStart: '2026-01-04', reps: 5, caloriesBurned: 5 },
    { ...log, day: 'Monday', weekStart: '2026-01-05', reps: 7, caloriesBurned: 7 },
    { ...log, day: 'Tuesday', weekStart: '2026-01-04', reps: 3, caloriesBurned: 3 },
  ]);
  const goal = { userId: u, goalType: 'weight', baseValue: 80, targetValue: 72, currentValue: 80 };
  await db.collection('goals').insertMany([
    { ...goal, status: 'in_progress', activatedAt: at('2026-01-01') },
    { ...goal, status: 'in_progress', activatedAt: at('2026-01-02') },
    { ...goal, status: 'completed', activatedAt: at('2025-12-01') },
  ]);
}

const snapshot = async () => {
  const all = {};
  for (const name of COLLECTIONS) all[name] = await db.collection(name).find().sort({ _id: 1 }).toArray();
  return JSON.parse(JSON.stringify(all));
};
const indexNames = async (name) => (await db.collection(name).indexes()).map((i) => i.name).sort();

before(async () => {
  await connect();
  db = mongoose.connection.db;
  // Start from the old indexes, as a real database would have.
  await db.collection('otps').dropIndexes();
  for (const [name, keys] of ADDED) await db.collection(name).dropIndex(Object.entries(keys).map(([k, v]) => `${k}_${v}`).join('_'));
  await db.collection('otps').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  for (const [name, keys] of REMOVED) await db.collection(name).createIndex(keys);
  await insertOldData();
});
after(disconnect);

describe('migrations', () => {
  let original;
  let migrated;

  test('up fixes the data', async () => {
    original = await snapshot();
    await up(db);
    assert.equal((await appliedIds(db)).size, migrations.length);
    migrated = await snapshot();

    assert.equal(migrated.users.filter((x) => x.role === 'super admin').length, 1);
    assert.deepEqual(migrated.assessmentresults.map((r) => r.severityLabel), ['High', 'Low', 'Minimal', 'Minimal']);
    assert.deepEqual(migrated.assessmentresults.map((r) => Boolean(r.needsSupport)), [false, false, true, false]);
    assert.deepEqual(migrated.assessmentattempts.map((a) => a.dayKey), ['2026-01-05', '2026-01-05', undefined]);
    assert.equal(migrated.assessmentattempts[0].severity, 'High');
    assert.equal(migrated.weeklyassessmentsummaries[0].weekStartDate, '2026-01-05T00:00:00.000Z');
    const logs = migrated.exerciselogs.map((l) => [l.day, l.weekStart, l.reps, l.caloriesBurned, l.name]);
    assert.deepEqual(logs, [['Monday', '2026-01-05', 12, 12, 'Hops'], ['Tuesday', '2026-01-05', 3, 3, 'Hops']]);
    assert.deepEqual(migrated.goals.map((g) => [g.activatedAt.slice(0, 10), g.isActive]), [['2026-01-02', true], ['2025-12-01', false]]);
  });

  test('up can run again without changing anything', async () => {
    await db.collection('_migrations').deleteMany({});
    await up(db);
    assert.deepEqual(await snapshot(), migrated);
  });

  test('the migrated indexes are exactly the ones the models declare', async () => {
    for (const model of Object.values(mongoose.models)) {
      const declared = model.schema.indexes().map(([keys]) => Object.entries(keys).map(([k, v]) => `${k}_${v}`).join('_'));
      const name = model.collection.collectionName;
      const existing = await indexNames(name).catch(() => ['_id_']);
      if (existing.length > 1) assert.deepEqual(existing, ['_id_', ...declared].sort(), name);
    }
  });

  test('down puts every document and index back', async () => {
    await down(db, migrations.length);
    assert.deepEqual(await snapshot(), original);
    assert.deepEqual(await indexNames('otps'), ['_id_', 'expiresAt_1']);
    assert.deepEqual(await indexNames('messages'), ['_id_']);
    assert.ok((await indexNames('goals')).includes('userId_1_goalType_1_status_1'));
    const left = (await db.listCollections().toArray()).filter((c) => c.name.startsWith('_backup_'));
    assert.equal(left.length, 0);
  });
});

describe('query plans', () => {
  const stages = (plan) => (plan ? [plan.stage, ...stages(plan.inputStage), ...(plan.inputStages || []).flatMap(stages)] : []);

  test('the busiest queries use an index and need no in-memory sort', async () => {
    await up(db);
    const queries = {
      chat: db.collection('messages').find({ groupName: 'Fit Focus' }).sort({ _id: -1 }).limit(51),
      reports: db.collection('messages').find({ abuseCount: { $gt: 0 } }).sort({ abuseCount: -1, _id: -1 }),
      latestScore: db.collection('assessmentresults').find({ userId: u, assessmentName: 'GAD-7' }).sort({ createdAt: -1 }).limit(1),
      history: db.collection('assessmentresults').find({ userId: u }).sort({ createdAt: -1 }),
      leaderboard: db.collection('users').find({ role: 'user', totalPoints: { $gt: 0 } }).sort({ totalPoints: -1 }).limit(10),
      userList: db.collection('users').find({ role: 'user' }).sort({ createdAt: -1 }),
      notifications: db.collection('notifications').find({ userId: u }).sort({ createdAt: -1 }),
      unread: db.collection('notifications').find({ userId: u, isRead: false }),
      goals: db.collection('goals').find({ userId: u }).sort({ activatedAt: -1 }),
      week: db.collection('exerciselogs').find({ userId: u, weekStart: '2026-01-05' }),
      customFoods: db.collection('foods').find({ isCustom: true, userId: u }),
    };
    await db.collection('exerciselogs').createIndex({ userId: 1, weekStart: 1, day: 1, exerciseId: 1 }, { unique: true });
    for (const [name, query] of Object.entries(queries)) {
      const found = stages((await query.explain('queryPlanner')).queryPlanner.winningPlan);
      assert.ok(found.includes('IXSCAN'), `${name}: ${found}`);
      assert.ok(!found.includes('SORT'), `${name}: ${found}`);
    }
  });
});
