/**
 * Get the Monday of the week containing the given date.
 * Used for consistent weekly bucketing across all queries.
 * @param {Date} date - The reference date
 * @returns {Date} - Monday 00:00:00 of that week (in UTC)
 */
function getWeekStartDate(date) {
  const d = new Date(date);
  const day = d.getUTCDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const diff = d.getUTCDate() - day + (day === 0 ? -6 : 1); // Adjust to Monday
  const monday = new Date(d.setUTCDate(diff));
  monday.setUTCHours(0, 0, 0, 0);
  return monday;
}

/**
 * Get day of week (1–7) where 1 = Monday, 7 = Sunday
 * @param {Date} date - The date
 * @returns {number} - Day of week (1–7)
 */
function getDayOfWeek(date) {
  const day = date.getUTCDay(); // 0–6
  return day === 0 ? 7 : day; // Convert Sunday (0) to 7
}

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** UTC day as YYYY-MM-DD. */
const toDayKey = (date) => date.toISOString().slice(0, 10);

/** Monday of the week that a YYYY-MM-DD day belongs to. Works the same in every time zone. */
const weekStartOf = (dayKey) => toDayKey(getWeekStartDate(new Date(`${dayKey}T00:00:00Z`)));

/** Calendar day of a weekday name in the week that starts on `weekStart`. */
const dayInWeek = (weekStart, dayName) =>
  toDayKey(new Date(Date.parse(`${weekStart}T00:00:00Z`) + DAY_NAMES.indexOf(dayName) * DAY_MS));

module.exports = { DAY_MS, getWeekStartDate, getDayOfWeek, toDayKey, weekStartOf, dayInWeek };
