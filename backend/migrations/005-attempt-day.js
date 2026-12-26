const { eachBatch } = require('./helpers');

/** Adds the day used by the "one attempt a day" index. Extra attempts on a day keep no day, so nothing is lost. */
module.exports = {
  id: '005-attempt-day',
  async up(db) {
    const attempts = db.collection('assessmentattempts');
    const taken = new Set((await attempts.find({ dayKey: { $type: 'string' } }).project({ userId: 1, assessmentType: 1, dayKey: 1 }).toArray()).map((d) => `${d.userId}|${d.assessmentType}|${d.dayKey}`));
    let updated = 0;
    let extra = 0;
    await eachBatch(db, 'assessmentattempts', { dayKey: { $exists: false } }, async (docs) => {
      const ops = [];
      for (const doc of docs) {
        const dayKey = new Date(doc.takenAt).toISOString().slice(0, 10);
        const key = `${doc.userId}|${doc.assessmentType}|${dayKey}`;
        if (taken.has(key)) { extra += 1; continue; }
        taken.add(key);
        ops.push({ updateOne: { filter: { _id: doc._id }, update: { $set: { dayKey } } } });
      }
      if (ops.length) await attempts.bulkWrite(ops);
      updated += ops.length;
    });
    return `${updated} attempts updated, ${extra} extra attempts left as they are`;
  },
  async down(db) {
    const { modifiedCount } = await db.collection('assessmentattempts').updateMany({}, { $unset: { dayKey: '' } });
    return `${modifiedCount} attempts restored`;
  },
};
