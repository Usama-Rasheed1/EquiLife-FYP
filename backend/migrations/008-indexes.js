const { dropIndex } = require('./helpers');

const asc = (...fields) => Object.fromEntries(fields.map((f) => [f, 1]));
const nameOf = (keys) => Object.entries(keys).map(([k, v]) => `${k}_${v}`).join('_');

/** [collection, keys, options] */
const ADDED = [
  ['messages', { groupName: 1, _id: -1 }],
  ['messages', { abuseCount: -1, _id: -1 }, { partialFilterExpression: { abuseCount: { $gt: 0 } } }],
  ['assessmentresults', { userId: 1, assessmentName: 1, createdAt: -1 }],
  ['assessmentresults', { userId: 1, createdAt: -1 }],
  ['assessmentattempts', asc('userId', 'assessmentType', 'dayKey'), { unique: true, partialFilterExpression: { dayKey: { $type: 'string' } } }],
  ['goals', { userId: 1, activatedAt: -1 }],
  ['goals', asc('userId', 'goalType'), { unique: true, partialFilterExpression: { isActive: true } }],
  ['users', { role: 1, totalPoints: -1 }],
  ['users', { role: 1, createdAt: -1 }],
  ['foods', asc('isCustom', 'userId')],
  ['exercisecustoms', asc('userId')],
  ['notifications', { userId: 1, createdAt: -1 }],
  ['notifications', asc('userId', 'isRead')],
];
/** Each is unused or already covered by the start of a longer index. */
const REMOVED = [
  ['assessmentattempts', asc('userId', 'assessmentType', 'takenAt')],
  ['assessmentattempts', asc('userId', 'weekStartDate')],
  ['assessmentattempts', asc('weekStartDate')],
  ['weeklyassessmentsummaries', asc('userId')],
  ['weeklyassessmentsummaries', asc('weekStartDate')],
  ['goals', asc('userId')],
  ['goals', asc('goalType')],
  ['goals', asc('userId', 'goalType', 'status')],
  ['dailylogs', asc('userId')],
  ['dailylogs', asc('date')],
  ['foods', asc('name')],
  ['exerciselogs', asc('userId', 'weekStart')],
  ['notifications', asc('userId')],
  ['notifications', asc('isRead')],
  ['notifications', asc('createdAt')],
];

const create = async (db, list) => {
  for (const [collection, keys, options = {}] of list) await db.collection(collection).createIndex(keys, options);
};
const drop = async (db, list) => {
  for (const [collection, keys] of list) await dropIndex(db, collection, nameOf(keys));
};

/** Adds the new indexes before dropping the old ones, so no query is left without one. */
module.exports = {
  id: '008-indexes',
  async up(db) {
    await create(db, ADDED);
    await drop(db, REMOVED);
    return `${ADDED.length} indexes added, ${REMOVED.length} removed`;
  },
  async down(db) {
    await create(db, REMOVED);
    await drop(db, ADDED);
    return `${REMOVED.length} indexes restored, ${ADDED.length} removed`;
  },
  ADDED,
  REMOVED,
};
