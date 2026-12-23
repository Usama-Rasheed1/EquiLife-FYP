const { setFields, restore } = require('./helpers');

const id = '003-assessment-severity';
// Copied, not imported: a migration must keep doing the same thing if the bands change later.
const ghqBand = (score) => (score <= 2 ? 'Low' : score <= 6 ? 'Moderate' : 'High');

/**
 * Every GHQ-12 result was saved as "Low", because the old bands expected a
 * maximum of 36 instead of 12. Also marks PHQ-9 results that mentioned self-harm.
 */
module.exports = {
  id,
  async up(db) {
    const results = await setFields(db, id, 'assessmentresults', { assessmentName: 'GHQ-12' }, (d) =>
      d.severityLabel === ghqBand(d.totalScore) ? null : { severityLabel: ghqBand(d.totalScore) });
    const attempts = await setFields(db, id, 'assessmentattempts', { assessmentType: 'GHQ-12' }, (d) =>
      d.severity === ghqBand(d.score) ? null : { severity: ghqBand(d.score) });
    const flagged = await setFields(db, id, 'assessmentresults', { assessmentName: 'PHQ-9', 'answers.8': { $gt: 0 }, needsSupport: { $ne: true } }, () => ({ needsSupport: true }));
    return `${results} results and ${attempts} attempts relabelled, ${flagged} results marked for support`;
  },
  down: async (db) => `${await restore(db, id)} documents restored`,
};
