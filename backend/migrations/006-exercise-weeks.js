const { backup, eachBatch, restore } = require('./helpers');

const id = '006-exercise-weeks';
const logsName = 'exerciselogs';
const nextDay = (day) => new Date(Date.parse(`${day}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
const isSunday = (day) => new Date(`${day}T00:00:00Z`).getUTCDay() === 0;

/**
 * Weeks saved in time zones ahead of UTC started on Sunday instead of Monday.
 * Moves them to Monday. If the same exercise was logged under both dates, the two are added up.
 * Also copies each exercise's name and type into its logs.
 */
module.exports = {
  id,
  async up(db) {
    const logs = db.collection(logsName);
    let moved = 0;
    let merged = 0;
    await eachBatch(db, logsName, {}, async (docs) => {
      const sundays = docs.filter((d) => isSunday(d.weekStart));
      for (const doc of sundays) {
        const weekStart = nextDay(doc.weekStart);
        const twin = await logs.findOne({ userId: doc.userId, exerciseId: doc.exerciseId, day: doc.day, weekStart });
        await backup(db, id, logsName, twin ? [doc, twin] : [doc]);
        if (!twin) {
          await logs.updateOne({ _id: doc._id }, { $set: { weekStart } });
          moved += 1;
          continue;
        }
        const add = (field) => (doc[field] == null && twin[field] == null ? null : (doc[field] || 0) + (twin[field] || 0));
        // Delete first: if this stops halfway, the copy still allows a full restore.
        await logs.deleteOne({ _id: doc._id });
        await logs.updateOne({ _id: twin._id }, { $set: { duration: add('duration'), reps: add('reps'), caloriesBurned: add('caloriesBurned') } });
        merged += 1;
      }
    });

    let named = 0;
    for (const collection of ['exercisepredefineds', 'exercisecustoms']) {
      const exerciseModel = collection === 'exercisecustoms' ? 'ExerciseCustom' : 'ExercisePredefined';
      for await (const exercise of db.collection(collection).find()) {
        const filter = { exerciseId: exercise._id, exerciseModel, name: { $exists: false } };
        await eachBatch(db, logsName, filter, (docs) => backup(db, id, logsName, docs));
        named += (await logs.updateMany(filter, { $set: { name: exercise.name, type: exercise.type } })).modifiedCount;
      }
    }
    return `${moved} logs moved, ${merged} merged, ${named} named`;
  },
  down: async (db) => `${await restore(db, id)} logs restored`,
};
