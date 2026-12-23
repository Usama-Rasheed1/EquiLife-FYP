/** World Health Organization BMI ranges for adults. */
export const CATEGORIES = [
  { below: 18.5, name: 'Underweight', range: 'Below 18.5', advice: 'Your BMI is below the usual range. A doctor or dietitian can help you gain weight safely.' },
  { below: 25, name: 'Healthy weight', range: '18.5 to 24.9', advice: 'Your BMI is in the usual range. Regular movement and balanced meals help to keep it there.' },
  { below: 30, name: 'Overweight', range: '25 to 29.9', advice: 'Your BMI is above the usual range. Small, steady changes work best: slightly smaller portions and a bit more movement.' },
  { below: Infinity, name: 'Obesity', range: '30 or more', advice: 'Your BMI is well above the usual range. A doctor can help you make a plan that is safe for you.' },
];
export const bmiCategory = (bmi) => CATEGORIES.find((c) => bmi < c.below);

/** Age in whole years on a given day, or null without a date of birth. */
export function ageOn(dob, now = new Date()) {
  if (!dob) return null;
  const [year, month, day] = dob.slice(0, 10).split('-').map(Number);
  const hadBirthday = now.getMonth() + 1 > month || (now.getMonth() + 1 === month && now.getDate() >= day);
  return now.getFullYear() - year - (hadBirthday ? 0 : 1);
}

/** Deurenberg formula (1991), for adults. Returns a percentage from 5 to 50. */
export const bodyFat = ({ bmi, dob, gender }) =>
  Math.max(5, Math.min(50, Math.round(1.2 * bmi + 0.23 * ageOn(dob) - (gender === 'male' ? 10.8 : 0) - 5.4)));
