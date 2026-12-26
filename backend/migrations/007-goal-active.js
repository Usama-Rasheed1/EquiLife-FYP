const { backup, restore } = require('./helpers');

const id = '007-goal-active';
/** Adds isActive, and removes older duplicates of an active goal so the unique index can be built. */
module.exports = {
  id,
  async up(db) {
    const goals = db.collection('goals');
    const seen = new Set();
    let removed = 0;
    let updated = 0;
    for await (const goal of goals.find().sort({ activatedAt: -1, _id: -1 })) {
      const isActive = goal.status !== 'completed';
      const key = `${goal.userId}|${goal.goalType}`;
      if (isActive && seen.has(key)) {
        await backup(db, id, 'goals', [goal]);
        await goals.deleteOne({ _id: goal._id });
        removed += 1;
        continue;
      }
      if (isActive) seen.add(key);
      if (goal.isActive !== isActive) {
        await backup(db, id, 'goals', [goal]);
        await goals.updateOne({ _id: goal._id }, { $set: { isActive } });
        updated += 1;
      }
    }
    return `${updated} goals updated, ${removed} duplicates removed`;
  },
  async down(db) {
    // The unique index would refuse the duplicates.
    await db.collection('goals').dropIndex('userId_1_goalType_1').catch(() => {});
    return `${await restore(db, id)} goals restored`;
  },
};
