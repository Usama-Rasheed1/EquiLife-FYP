/** Calendar helpers. Days are YYYY-MM-DD strings in the person's own time zone. */
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const pad = (n) => String(n).padStart(2, '0');
export const toDay = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const today = () => toDay(new Date());
export const weekdayOf = (date = new Date()) => WEEKDAYS[(date.getDay() + 6) % 7];

export function startOfWeek(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7));
}
