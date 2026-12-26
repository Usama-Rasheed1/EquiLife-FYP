/** Calendar helpers. Days are YYYY-MM-DD strings in the person's own time zone. */
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const pad = (n) => String(n).padStart(2, '0');
export const toDay = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const today = () => toDay(new Date());
export const weekdayOf = (date = new Date()) => WEEKDAYS[(date.getDay() + 6) % 7];

export function startOfWeek(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7));
}

/** Moves a day by a number of days. */
export function addDays(day, count) {
  const [y, m, d] = day.split('-').map(Number);
  return toDay(new Date(y, m - 1, d + count));
}
/** For example "Mon 4 May". */
export function readable(day, options = { weekday: 'short', day: 'numeric', month: 'short' }) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', options);
}
