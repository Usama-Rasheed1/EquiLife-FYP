const migrations = [
  require('./001-otp-purpose'),
  require('./002-super-admin-role'),
  require('./003-assessment-severity'),
  require('./004-week-start-dates'),
  require('./005-attempt-day'),
  require('./006-exercise-weeks'),
  require('./007-goal-active'),
  require('./008-indexes'),
];
const LOG = '_migrations';

const appliedIds = async (db) => new Set((await db.collection(LOG).find().toArray()).map((m) => m._id));

/** Applies every migration that has not run yet. Each can safely be run again if it stopped halfway. */
async function up(db, log = () => {}) {
  const applied = await appliedIds(db);
  for (const migration of migrations.filter((m) => !applied.has(m.id))) {
    log(`up   ${migration.id}: ${await migration.up(db)}`);
    await db.collection(LOG).insertOne({ _id: migration.id, appliedAt: new Date() });
  }
}

/** Rolls back the latest `count` migrations. */
async function down(db, count = 1, log = () => {}) {
  const applied = await appliedIds(db);
  for (const migration of migrations.filter((m) => applied.has(m.id)).reverse().slice(0, count)) {
    log(`down ${migration.id}: ${await migration.down(db)}`);
    await db.collection(LOG).deleteOne({ _id: migration.id });
  }
}

module.exports = { migrations, appliedIds, up, down };
