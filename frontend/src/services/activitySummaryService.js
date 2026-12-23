import { startOfWeek, today, weekdayOf } from '../lib/dates';
import assessmentService from './assessmentService';
import { getExerciseLogsByWeek } from './fitnessService';
import { getDay } from './nutritionService';

const burned = (logs) => Math.round(logs.reduce((sum, log) => sum + (log.caloriesBurned || 0), 0));

/** This week's check-ins and exercise, and today's food. Throws if anything fails to load. */
export async function getActivitySummary() {
  const [{ latestScores }, fitness, nutrition, { graphData }] = await Promise.all([
    assessmentService.getLatestScores(),
    getExerciseLogsByWeek(today()),
    getDay(today()),
    assessmentService.getGraphTrends(),
  ]);

  const monday = startOfWeek();
  const days = Object.values(fitness.activities);
  return {
    graphData,
    scores: Object.fromEntries(Object.values(latestScores).filter(Boolean).map((r) => [r.assessmentName, r.totalScore])),
    checkIns: Object.values(latestScores).filter((r) => r && new Date(r.createdAt) >= monday).length,
    activeDays: days.filter((logs) => logs.length > 0).length,
    burnedThisWeek: burned(days.flat()),
    burnedToday: burned(fitness.activities[weekdayOf()]),
    eatenToday: Math.round(nutrition.dailyLog?.totalCalories || 0),
    mainMeals: ['Breakfast', 'Lunch', 'Dinner'].filter((meal) => nutrition.meals[meal].length > 0).length,
  };
}
