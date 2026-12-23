const WeeklyAssessmentSummary = require('../models/WeeklyAssessmentSummary');
const { getWeekStartDate } = require('../utils/dateUtils');
const { SCORE_FIELD } = require('./assessmentScoring');

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const latestWeek = (userId) => WeeklyAssessmentSummary.findOne({ userId }).sort({ weekNumber: -1 }).lean();

/** Records from before the migration have no weekStartDate, so work it out. */
const startOf = (record) => getWeekStartDate(record.weekStartDate || record.lastUpdatedAt);

/** Saves a score in the user's current calendar week (Monday to Sunday, UTC). */
async function recordScore(userId, assessmentName, score, now = new Date()) {
  const weekStartDate = getWeekStartDate(now);
  const latest = await latestWeek(userId);
  const weeksSince = latest ? Math.max(0, Math.round((weekStartDate - startOf(latest)) / WEEK_MS)) : 0;
  const weekNumber = latest ? latest.weekNumber + weeksSince : 1;

  const save = () =>
    WeeklyAssessmentSummary.updateOne(
      { userId, weekNumber },
      { $set: { [SCORE_FIELD[assessmentName]]: score, weekStartDate, lastUpdatedAt: now } },
      { upsert: true }
    );
  try {
    await save();
  } catch (err) {
    // Two assessments finished at the same moment and both tried to create the week.
    if (err.code !== 11000) throw err;
    await save();
  }
}

/** The last `count` weeks up to the user's latest, oldest first. Skipped weeks have null scores. */
async function recentWeeks(userId, count) {
  const latest = await latestWeek(userId);
  if (!latest) return [];
  const last = latest.weekNumber;
  const first = Math.max(1, last - count + 1);
  const rows = await WeeklyAssessmentSummary.find({ userId, weekNumber: { $gte: first } }).lean();
  const byWeek = new Map(rows.map((r) => [r.weekNumber, r]));
  return Array.from({ length: last - first + 1 }, (_, i) => {
    const row = byWeek.get(first + i);
    return {
      weekNumber: first + i,
      gadScore: row?.gadScore ?? null,
      phqScore: row?.phqScore ?? null,
      ghqScore: row?.ghqScore ?? null,
    };
  });
}

module.exports = { recordScore, recentWeeks };
