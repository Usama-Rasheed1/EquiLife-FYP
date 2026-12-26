/** Units and ideas for each kind of goal. */
export const UNIT = { weight: 'kg', gad7: 'points', phq9: 'points', ghq12: 'points', protein: 'g a day', calories_burned: 'kcal a week' };
export const NEEDS = {
  weight: ['Add your weight first', '/fitness/calculations'],
  gad7: ['Take the GAD-7 first', '/dashboard/assessment'],
  phq9: ['Take the PHQ-9 first', '/dashboard/assessment'],
  ghq12: ['Take the GHQ-12 first', '/dashboard/assessment'],
  protein: ['Log a meal first', '/dashboard/nutrition'],
  calories_burned: ['Log an exercise first', '/dashboard/fitness'],
};
const TIPS = {
  gad7: ['Breathe slowly for 5 to 10 minutes a day.', 'Skip caffeine in the evening.', 'Go to bed and get up at the same time each day.'],
  phq9: ['Move for 30 minutes, even if it is only a walk.', 'Call or meet a friend this week.', 'Write down one good thing each evening.', 'Talk to a professional if it does not get better.'],
  ghq12: ['Aim for 7 to 9 hours of sleep.', 'Put screens away an hour before bed.', 'Plan one thing you enjoy each week.'],
  decrease: ['Change portions a little, not a lot.', 'Walk 2,000 more steps a day.', 'Log every meal and drink for a week to see patterns.'],
  increase: ['Eat an extra snack with protein each day.', 'Do strength exercises two or three times a week.', 'Sleep 7 to 9 hours, so your body can build muscle.'],
  protein: ['Include some protein in every meal.', 'Eggs, lentils, yogurt, fish and chicken all count.', 'Pair it with strength exercise.'],
  calories_burned: ['Aim for 150 minutes of moderate activity a week.', 'Start with a 10-minute walk every day.', 'Pick something you like doing.'],
};
export const tipsFor = (goal) => TIPS[goal.goalType === 'weight' ? goal.improvementDirection : goal.goalType] || [];
export const amount = (n) => (Math.round(n * 10) / 10).toLocaleString('en');
