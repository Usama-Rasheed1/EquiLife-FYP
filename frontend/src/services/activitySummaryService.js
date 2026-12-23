import { startOfWeek, today } from '../lib/dates';
import assessmentService from './assessmentService';
import { getExerciseLogsByWeek } from './fitnessService';
import { getDay } from './nutritionService';

const percent = (done, of) => Math.round((Math.min(done, of) / of) * 100);

/** How much of this week's check-ins, workouts and today's meals are done. Throws if anything fails to load. */
export async function getActivitySummary() {
  const [history, fitness, nutrition] = await Promise.all([
    assessmentService.getUserHistory(),
    getExerciseLogsByWeek(today()),
    getDay(today()),
  ]);

  const monday = startOfWeek();
  const kinds = new Set(history.results.filter((r) => new Date(r.createdAt) >= monday).map((r) => r.assessmentName));
  const days = Object.values(fitness.activities);
  const mainMeals = ['Breakfast', 'Lunch', 'Dinner'].filter((meal) => nutrition.meals[meal].length > 0);

  return {
    assessmentConsistency: percent(kinds.size, 3),
    workoutCompletion: percent(days.filter((d) => d.length > 0).length, 7),
    caloriesBurned: Math.round(days.flat().reduce((sum, log) => sum + (log.caloriesBurned || 0), 0)),
    mealLoggingAccuracy: percent(mainMeals.length, 3),
  };
}
