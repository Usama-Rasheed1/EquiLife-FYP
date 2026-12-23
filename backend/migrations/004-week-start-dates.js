const { setFields, restore } = require('./helpers');

const id = '004-week-start-dates';
const monday = (date) => {
  const d = new Date(date);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() + 6) % 7)));
};

/** Fills in the missing week start of weekly summaries, which now decides the week number. */
module.exports = {
  id,
  up: async (db) => `${await setFields(db, id, 'weeklyassessmentsummaries', { weekStartDate: null }, (d) => ({ weekStartDate: monday(d.lastUpdatedAt || d.createdAt || d._id.getTimestamp()) }))} weeks updated`,
  down: async (db) => `${await restore(db, id)} documents restored`,
};
