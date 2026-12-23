/** Built-in foods and exercises. */
const foods = [
  { name: 'Oatmeal (1 cup)', calories: 150, protein: 5, carbs: 27, fat: 3, grams: 100, isCustom: false },
  { name: 'Grilled Chicken Breast (100g)', calories: 165, protein: 31, carbs: 0, fat: 3.6, grams: 100, isCustom: false },
  { name: 'Brown Rice (1 cup)', calories: 216, protein: 5, carbs: 45, fat: 1.8, grams: 195, isCustom: false },
  { name: 'Apple (1 medium)', calories: 95, protein: 0.5, carbs: 25, fat: 0.3, grams: 182, isCustom: false },
  { name: 'Greek Yogurt (1 cup)', calories: 130, protein: 11, carbs: 9, fat: 4, grams: 245, isCustom: false },
  { name: 'Pancakes (2 medium)', calories: 350, protein: 6, carbs: 60, fat: 8, grams: 160, isCustom: false },
];

const exercises = [
  // Continuous exercises
  { name: 'Walking', type: 'continuous', caloriesPerMinute: 4.5, intensity: 'low', tags: ['cardio'] },
  { name: 'Running', type: 'continuous', caloriesPerMinute: 11.5, intensity: 'high', tags: ['cardio'] },
  { name: 'Jogging', type: 'continuous', caloriesPerMinute: 8.5, intensity: 'moderate', tags: ['cardio'] },
  { name: 'Swimming', type: 'continuous', caloriesPerMinute: 10, intensity: 'high', tags: ['cardio', 'full-body'] },
  { name: 'Cycling', type: 'continuous', caloriesPerMinute: 8, intensity: 'moderate', tags: ['cardio'] },
  { name: 'Yoga', type: 'continuous', caloriesPerMinute: 3, intensity: 'low', tags: ['flexibility', 'mindfulness'] },
  // Discrete exercises
  { name: 'Pushups', type: 'discrete', caloriesPerRep: 0.5, intensity: 'moderate', tags: ['strength', 'upper-body'] },
  { name: 'Squats', type: 'discrete', caloriesPerRep: 0.4, intensity: 'moderate', tags: ['strength', 'lower-body'] },
  { name: 'Lunges', type: 'discrete', caloriesPerRep: 0.5, intensity: 'moderate', tags: ['strength', 'lower-body'] },
  { name: 'Crunches', type: 'discrete', caloriesPerRep: 0.3, intensity: 'low', tags: ['strength', 'core'] },
  { name: 'Bench Press', type: 'discrete', caloriesPerRep: 1.2, intensity: 'high', tags: ['strength', 'upper-body'] },
  { name: 'Deadlift', type: 'discrete', caloriesPerRep: 1.5, intensity: 'high', tags: ['strength', 'full-body'] },
  { name: 'Pull-ups', type: 'discrete', caloriesPerRep: 0.8, intensity: 'high', tags: ['strength', 'upper-body'] },
  { name: 'Burpees', type: 'discrete', caloriesPerRep: 1.0, intensity: 'high', tags: ['cardio', 'strength', 'full-body'] },
];

module.exports = { foods, exercises };
