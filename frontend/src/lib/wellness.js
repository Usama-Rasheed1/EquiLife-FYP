/** Highest possible score of each check-in. For all three, lower is better. */
export const MAX_SCORE = { 'GAD-7': 21, 'PHQ-9': 27, 'GHQ-12': 12 };

const average = (list) => list.reduce((sum, n) => sum + n, 0) / list.length;
const oneDecimal = (n) => Math.round(n * 10) / 10;
const isNumber = (n) => typeof n === 'number';

/** Turns check-in scores into one value from 0 to 10, where 10 is best. Null without any score. */
export function mindScore(scores) {
  const parts = Object.entries(MAX_SCORE).filter(([name]) => isNumber(scores[name])).map(([name, max]) => 10 - (Math.min(scores[name], max) / max) * 10);
  return parts.length ? oneDecimal(average(parts)) : null;
}

/** 10 at a BMI of 22, and half a point less for each unit away from it. */
export const bodyScore = (bmi) => (bmi ? Math.max(0, 10 - Math.abs(bmi - 22) * 0.5) : null);

/** The wellness index: 60% mind and 40% body. Without a BMI it is the mind score alone. */
export function wellnessIndex(scores, bmi) {
  const mind = mindScore(scores);
  if (mind === null) return null;
  const body = bodyScore(bmi);
  return body === null ? mind : oneDecimal(mind * 0.6 + body * 0.4);
}

/** Rearranges { weeks, anxiety, depression, wellbeing } into one row for each week. */
export const weekRows = ({ weeks, anxiety, depression, wellbeing }) =>
  weeks.map((label, i) => ({ label, 'GAD-7': anxiety[i], 'PHQ-9': depression[i], 'GHQ-12': wellbeing[i] }));
