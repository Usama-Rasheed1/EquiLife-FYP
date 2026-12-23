const cron = require('node-cron');
const AssessmentAttempt = require('./models/AssessmentAttempt');
const User = require('./models/User');
const notificationService = require('./services/notificationService');
const { DAY_MS, getWeekStartDate } = require('./utils/dateUtils');

async function remind(users, template, preventDuplicateDays) {
  let sent = 0;
  for await (const { _id } of users) {
    try {
      if (await notificationService.createFromTemplate(_id, template, { preventDuplicateDays })) sent += 1;
    } catch (err) {
      console.error(`[jobs] ${template}:`, err.message);
    }
  }
  return sent;
}

/** Reminds everyone who has not taken an assessment in the last seven days. */
async function weeklyAssessmentReminder(now = new Date()) {
  // It runs early on Monday, so "this week" has barely begun. Look at the week before.
  const since = new Date(now - 7 * DAY_MS);
  const active = await AssessmentAttempt.distinct('userId', { takenAt: { $gte: since } });
  // Six, not seven: last Monday's reminder is a few seconds less than seven days old.
  return remind(User.find({ role: 'user', isVerified: true, _id: { $nin: active } }).select('_id').cursor(), 'WEEKLY_ASSESSMENT', 6);
}

/** Every second week, reminds people whose profile has not changed for 14 days. */
async function biweeklyFitnessReminder(now = new Date()) {
  const weeksSinceEpoch = Math.round(getWeekStartDate(now) / (7 * DAY_MS));
  if (weeksSinceEpoch % 2 !== 0) return 0;
  const cutoff = new Date(now - 14 * DAY_MS);
  return remind(User.find({ role: 'user', isVerified: true, updatedAt: { $lte: cutoff } }).select('_id').cursor(), 'BIWEEKLY_FITNESS', 13);
}

function startJobs() {
  const run = (name, job) => async () => {
    try {
      console.log(`[jobs] ${name}: ${await job()} reminders created`);
    } catch (err) {
      console.error(`[jobs] ${name} failed:`, err.message);
    }
  };
  return [
    cron.schedule('0 3 * * 1', run('weekly assessment reminder', weeklyAssessmentReminder)),
    cron.schedule('0 4 * * 1', run('bi-weekly fitness reminder', biweeklyFitnessReminder)),
  ];
}

module.exports = { startJobs, weeklyAssessmentReminder, biweeklyFitnessReminder };
