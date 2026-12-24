const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { connect, disconnect, makeUser } = require('./helpers/setup');
const mongoose = require('mongoose');
const User = require('../models/User');
const AssessmentResult = require('../models/AssessmentResult');
const { severityFor } = require('../services/assessmentScoring');

let uri;
let person;

/** Runs a script in its own process, on this test's database only. */
const run = (script, args = [], env = {}) =>
  new Promise((resolve) => {
    execFile(
      process.execPath,
      [path.join(__dirname, '../scripts', script), ...args],
      { env: { ...process.env, MONGO_URI: uri, SEED_USER_EMAIL: person.email, SEED_USER_ID: '', ...env }, timeout: 60000 },
      (err, stdout, stderr) => resolve({ code: err ? err.code ?? 1 : 0, output: stdout + stderr })
    );
  });

const succeeds = async (script, args) => {
  const { code, output } = await run(script, args);
  assert.equal(code, 0, `${script} failed:\n${output}`);
  return output;
};

describe('seed and maintenance scripts', () => {
  before(async () => {
    await connect();
    const { host, port, name } = mongoose.connection;
    uri = `mongodb://${host}:${port}/${name}`;
    person = await makeUser({ heightCm: 180, weightKg: 80, gender: 'male', dob: new Date('1995-01-01') });
  });
  after(disconnect);

  test('every script starts and finishes', async () => {
    await succeeds('seedAssessments.js');
    await succeeds('seedPredefined.js');
    for (const script of [
      'listAssessments.js',
      'removeUseXpField.js',
      'goalSeed.js',
      'seedChallenges.js',
      'seedAssessmentResults.js',
      'seedWeeklyAssessments.js',
      'seedUserFiveWeeks.js',
      'seedFullFiveWeeksForUser.js',
      'seedNutrition.js',
      'seedMessagesForAbuse.js',
      'seedLeaderboard.js',
      'seedGamificationProfiles.js',
    ]) {
      await succeeds(script);
    }
    const results = await AssessmentResult.find({ userId: person.id });
    assert.ok(results.length >= 15);
    for (const r of results) assert.equal(r.severityLabel, severityFor(r.assessmentName, r.totalScore));
  });

  test('recalculating works on the chosen user in the chosen database', async () => {
    await User.collection.updateOne({ _id: person.user._id }, { $set: { bmr: 1 } });
    await succeeds('recalculateBMR.js', [person.id]);
    assert.ok((await User.findById(person.id)).bmr > 1000);
    assert.equal((await run('recalculateBMR.js')).code, 1);
  });

  test('demo health data needs a chosen user', async () => {
    for (const script of ['seedUserFiveWeeks.js', 'seedFullFiveWeeksForUser.js']) {
      const { code, output } = await run(script, [], { SEED_USER_EMAIL: '' });
      assert.equal(code, 1);
      assert.match(output, /Set SEED_USER_ID or SEED_USER_EMAIL/);
    }
  });

  test('demo data is refused for a database on another computer', async () => {
    const { code, output } = await run('seedGamificationProfiles.js', [], { MONGO_URI: 'mongodb://db.invalid:27017/x' });
    assert.equal(code, 1);
    assert.match(output, /only runs against a database on this computer/);
  });
});
