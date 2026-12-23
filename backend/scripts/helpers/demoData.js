const User = require('../../models/User');
const Assessment = require('../../models/Assessment');
const AssessmentResult = require('../../models/AssessmentResult');
const WeeklyAssessmentSummary = require('../../models/WeeklyAssessmentSummary');
const ExerciseLog = require('../../models/ExerciseLog');
const ExercisePredefined = require('../../models/ExercisePredefined');
const Food = require('../../models/Food');
const DailyLog = require('../../models/DailyLog');
const MealItem = require('../../models/MealItem');
const Goal = require('../../models/Goal');
const Message = require('../../models/Message');
const { severityFor } = require('../../services/assessmentScoring');
const { createInitialNotifications } = require('../../services/notificationService');
const { DAY_MS, getWeekStartDate, toDayKey, weekStartOf } = require('../../utils/dateUtils');

/** Fills an empty demo database. Only used by devServer.js. */
module.exports = async function demoData(password) {
  const make = (email, fullName, extra = {}) => User.create({ email, fullName, password, isVerified: true, ...extra });
  const body = { gender: 'female', dob: new Date('1998-05-14'), heightCm: 165, weightKg: 68 };
  const demo = await make('demo@example.test', 'Amna Demo', { ...body, totalPoints: 120 });
  await make('new@example.test', 'Nadia New');
  await make('admin@example.test', 'Adil Admin', { role: 'admin' });
  await make('super@example.test', 'Sana Super', { role: 'super admin' });
  const friends = [];
  for (const [i, name] of ['Bilal Khan', 'Hira Shah', 'Usman Ali', 'Zara Malik'].entries()) {
    friends.push(await make(`friend${i + 1}@example.test`, name, { totalPoints: 230 - i * 45, isVerified: i !== 3 }));
  }

  const assessments = new Map((await Assessment.find().lean()).map((a) => [a.name, a]));
  const weeks = [[14, 13, 7], [12, 13, 6], [9, 10, 5], [8, 8, 3], [6, 7, 2]];
  for (const [i, [gad, phq, ghq]] of weeks.entries()) {
    const date = new Date(Date.now() - (weeks.length - i) * 7 * DAY_MS);
    await WeeklyAssessmentSummary.create({
      userId: demo._id, weekNumber: i + 1, gadScore: gad, phqScore: phq, ghqScore: ghq,
      weekStartDate: getWeekStartDate(date), lastUpdatedAt: date,
    });
    for (const [name, totalScore] of [['GAD-7', gad], ['PHQ-9', phq], ['GHQ-12', ghq]]) {
      await AssessmentResult.create({
        userId: demo._id, assessmentId: assessments.get(name)._id, assessmentName: name, totalScore,
        severityLabel: severityFor(name, totalScore), createdAt: date,
      });
    }
  }

  const today = toDayKey(new Date());
  const [jog, squats] = await Promise.all(['Jogging', 'Squats'].map((name) => ExercisePredefined.findOne({ name })));
  const log = { userId: demo._id, exerciseModel: 'ExercisePredefined', weekStart: weekStartOf(today) };
  await ExerciseLog.create([
    { ...log, exerciseId: jog._id, name: jog.name, type: jog.type, day: 'Monday', duration: 30, caloriesBurned: 255 },
    { ...log, exerciseId: squats._id, name: squats.name, type: squats.type, day: 'Tuesday', reps: 60, caloriesBurned: 24 },
  ]);

  const day = await DailyLog.create({ userId: demo._id, date: today, totalCalories: 315, totalProtein: 36, totalCarbs: 27, totalFat: 6.6 });
  for (const [name, mealType] of [['Oatmeal (1 cup)', 'Breakfast'], ['Grilled Chicken Breast (100g)', 'Lunch']]) {
    const { _id: foodId, calories, protein, carbs, fat, grams } = await Food.findOne({ name }).lean();
    await MealItem.create({ dailyLogId: day._id, foodId, mealType, quantity: 1, calories, protein, carbs, fat, grams });
  }

  await Goal.create({
    userId: demo._id, goalType: 'gad7', title: 'Control Anxiety', metric: 'GAD-7', improvementDirection: 'decrease',
    description: 'Reduce anxiety levels based on GAD-7 assessment scores', baseValue: 14, targetValue: 4, currentValue: 6, progress: 80, status: 'almost_done',
  });

  const chat = [[friends[0], 'Morning everyone! Went for a walk before work today.'], [friends[1], 'Nice. I am trying the 7-day stretch routine.'], [demo, 'Day three for me. My back already feels better.']];
  for (const [sender, content] of chat) await Message.create({ sender: sender._id, content, groupName: 'The Lounge' });
  await Message.create({ sender: friends[2]._id, content: 'Buy my miracle pills, link in bio', groupName: 'Fit Focus', abuseCount: 1, reportedBy: [demo._id] });
  await createInitialNotifications(demo._id);
};
