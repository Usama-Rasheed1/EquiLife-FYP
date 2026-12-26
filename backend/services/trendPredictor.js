const axios = require('axios');
const AppError = require('../utils/AppError');
const { recentWeeks } = require('./weeklySummary');

const WEEKS = 5;
const TRENDS = ['improving', 'stable', 'worsening'];

/** Asks the Flask service for the trend over the user's last five complete weeks. */
async function predictTrend(userId) {
  const weeks = (await recentWeeks(userId, 52)).filter((w) => w.gadScore !== null && w.phqScore !== null && w.ghqScore !== null);
  if (weeks.length < WEEKS) {
    return { available: false, weeksCompleted: weeks.length, weeksNeeded: WEEKS };
  }
  const features = {};
  weeks.slice(-WEEKS).forEach((week, i) => {
    features[`gad_w${i + 1}`] = week.gadScore;
    features[`phq_w${i + 1}`] = week.phqScore;
    features[`ghq_w${i + 1}`] = week.ghqScore;
  });

  let trend;
  try {
    const base = (process.env.PREDICTOR_URL || 'http://127.0.0.1:5000').replace(/\/$/, '');
    const { data } = await axios.post(`${base}/predict`, features, { timeout: 10000 });
    trend = String(data.trend || '').toLowerCase();
  } catch (err) {
    console.error('[predictor]', err.message);
  }
  if (!TRENDS.includes(trend)) {
    throw new AppError(503, 'PREDICTOR_UNAVAILABLE', 'The trend prediction is not available right now. Please try again later.');
  }
  return { available: true, trend };
}

module.exports = { predictTrend };
