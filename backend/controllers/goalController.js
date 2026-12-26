const Goal = require('../models/Goal');
const User = require('../models/User');
const AssessmentResult = require('../models/AssessmentResult');
const DailyLog = require('../models/DailyLog');
const ExerciseLog = require('../models/ExerciseLog');
const predefinedGoals = require('../data/predefinedGoals');
const AppError = require('../utils/AppError');
const { DAY_MS, toDayKey, weekStartOf, dayInWeek } = require('../utils/dateUtils');

// Helper function to calculate target value based on goal type and base value
function calculateTargetValue(goalType, baseValue, improvementDirection) {
  if (goalType === 'weight') {
    // 10% increase or decrease
    if (improvementDirection === 'increase') {
      return baseValue * 1.1;
    } else {
      return baseValue * 0.9;
    }
  } else if (['gad7', 'phq9', 'ghq12'].includes(goalType)) {
    // 30% improvement (decrease for mental health)
    return Math.max(0, baseValue * 0.7);
  } else if (goalType === 'protein') {
    // For protein, target is typically 20% increase
    return baseValue * 1.2;
  } else if (goalType === 'calories_burned') {
    // For calories burned, target is typically 20% increase
    return baseValue * 1.2;
  }
  return baseValue;
}

const MENTAL = { gad7: 'GAD-7', phq9: 'PHQ-9', ghq12: 'GHQ-12' };

const latestResult = (userId, assessmentName) =>
  AssessmentResult.findOne({ userId, assessmentName }).sort({ createdAt: -1 }).select('totalScore severityLabel createdAt').lean();

/** Calories burned over the last seven days, today included. */
async function caloriesBurnedLastWeek(userId) {
  const today = toDayKey(new Date());
  const from = toDayKey(new Date(Date.now() - 6 * DAY_MS));
  // Seven days touch at most two Monday-to-Sunday weeks.
  const logs = await ExerciseLog.find({ userId, weekStart: { $in: [weekStartOf(from), weekStartOf(today)] } })
    .select('weekStart day caloriesBurned')
    .lean();
  if (!logs.length) return null;
  const total = logs.reduce((sum, log) => {
    const day = dayInWeek(log.weekStart, log.day);
    return day >= from && day <= today ? sum + log.caloriesBurned : sum;
  }, 0);
  return Math.round(total * 10) / 10;
}

/** The user's current value for a goal type, or null if there is no data. 0 is a real value. */
async function getCurrentValue(userId, goalType) {
  if (goalType === 'weight') {
    const user = await User.findById(userId).select('weightKg').lean();
    return user?.weightKg ?? null;
  }
  if (MENTAL[goalType]) return (await latestResult(userId, MENTAL[goalType]))?.totalScore ?? null;
  if (goalType === 'protein') {
    const days = await DailyLog.find({ userId }).sort({ date: -1 }).limit(7).select('totalProtein').lean();
    if (!days.length) return null;
    return days.reduce((sum, day) => sum + (day.totalProtein || 0), 0) / days.length;
  }
  if (goalType === 'calories_burned') return caloriesBurnedLastWeek(userId);
  return null;
}

const NEEDS_DATA = 'Please add or update your weight, assessments, nutrition, or activity values to accurately start and track your goals.';

/** The value a goal starts from. A target is a percentage of it, so it must be above zero. */
async function getBaseValue(userId, goalType) {
  const value = await getCurrentValue(userId, goalType);
  if (value === null) throw new AppError(400, 'NEEDS_DATA', NEEDS_DATA);
  if (value <= 0) {
    throw new AppError(400, 'NO_ROOM_TO_IMPROVE', MENTAL[goalType]
      ? 'Your latest score is already the best possible, so there is nothing to improve.'
      : NEEDS_DATA);
  }
  return value;
}

const HEALTHY_BMI = 18.5;

/** Never sets a target that would take someone below a healthy weight. */
async function checkWeightTarget(userId, goalType, direction, target) {
  if (goalType !== 'weight' || direction !== 'decrease') return;
  const { heightCm } = await User.findById(userId).select('heightCm').lean();
  if (heightCm && target / (heightCm / 100) ** 2 < HEALTHY_BMI) {
    throw new AppError(400, 'TARGET_TOO_LOW', 'Losing 10% would take you below a healthy weight for your height. Please talk to a doctor before losing weight.');
  }
}

const findOwnGoal = async (req) => {
  const goal = await Goal.findOne({ _id: req.valid.params.goalId, userId: req.user.id });
  if (!goal) throw new AppError(404, 'NOT_FOUND', 'Goal not found');
  return goal;
};

/** Saves a goal that must be the only active one of its type. */
const saveAsActive = async (goal) => {
  try {
    await goal.save();
  } catch (err) {
    if (err.code === 11000) throw new AppError(409, 'GOAL_ALREADY_ACTIVE', 'You already have an active goal of this type.');
    throw err;
  }
};

const isActiveType = (userId, goalType) => Goal.exists({ userId, goalType, status: { $ne: 'completed' } });

/** POST /api/goals/start */
exports.startGoal = async (req, res) => {
  const userId = req.user.id;
  const { goalType, improvementDirection } = req.valid.body;
  const template = predefinedGoals.find((g) => g.goalType === goalType);
  if (await isActiveType(userId, goalType)) throw new AppError(409, 'GOAL_ALREADY_ACTIVE', 'You already have an active goal of this type.');

  const baseValue = await getBaseValue(userId, goalType);
  // Only weight can sensibly go either way.
  const direction = goalType === 'weight' && improvementDirection ? improvementDirection : template.improvementDirection;
  const targetValue = calculateTargetValue(goalType, baseValue, direction);
  await checkWeightTarget(userId, goalType, direction, targetValue);
  const gain = goalType === 'weight' && direction === 'increase';
  const goal = new Goal({
    userId,
    goalType,
    title: gain ? 'Gain Weight' : template.title,
    description: gain ? 'Gain 10% of your body weight at a steady pace.' : template.description,
    metric: template.metric,
    improvementDirection: direction,
    baseValue,
    targetValue,
    currentValue: baseValue,
    progress: 0,
    status: 'in_progress',
  });
  await saveAsActive(goal);
  res.status(201).json({ ok: true, goal });
};

async function refresh(goal) {
  const currentValue = await getCurrentValue(goal.userId, goal.goalType);
  if (currentValue === null || currentValue === goal.currentValue) return;
  goal.currentValue = currentValue;
  goal.updateProgress();
  await goal.save();
}

/** GET /api/goals. Some values change just because days pass, so active goals are refreshed first. */
exports.getGoals = async (req, res) => {
  const goals = await Goal.find({ userId: req.user.id }).sort({ activatedAt: -1 });
  await Promise.all(goals.filter((g) => g.status !== 'completed').map((g) => refresh(g).catch((err) => console.error('[goals]', err.message))));
  res.json({ ok: true, goals });
};

/** Refreshes active goals of a type after new data. Never fails the request that saved the data. */
exports.updateProgressForGoalType = async (userId, goalType) => {
  try {
    const goals = await Goal.find({ userId, goalType, status: { $ne: 'completed' } });
    for (const goal of goals) await refresh(goal);
  } catch (err) {
    console.error('[goals]', err.message);
  }
};

/** POST /api/goals/:goalId/restart */
exports.restartGoal = async (req, res) => {
  const goal = await findOwnGoal(req);
  if (goal.status !== 'completed') throw new AppError(400, 'NOT_COMPLETED', 'Only completed goals can be restarted.');
  if (await isActiveType(goal.userId, goal.goalType)) throw new AppError(409, 'GOAL_ALREADY_ACTIVE', 'You already have an active goal of this type.');

  const baseValue = await getBaseValue(goal.userId, goal.goalType);
  const targetValue = calculateTargetValue(goal.goalType, baseValue, goal.improvementDirection);
  await checkWeightTarget(goal.userId, goal.goalType, goal.improvementDirection, targetValue);
  goal.set({
    previousCompletionAt: goal.completedAt,
    baseValue,
    targetValue,
    currentValue: baseValue,
    progress: 0,
    status: 'in_progress',
    completedAt: null,
    isRestarted: true,
    activatedAt: new Date(),
  });
  await saveAsActive(goal);
  res.json({ ok: true, goal });
};

/** GET /api/goals/available */
exports.getAvailableGoals = async (req, res) => {
  const userId = req.user.id;
  const [activeTypes, values] = await Promise.all([
    Goal.distinct('goalType', { userId, status: { $ne: 'completed' } }),
    Promise.all(predefinedGoals.map((g) => getCurrentValue(userId, g.goalType))),
  ]);
  const availableGoals = predefinedGoals.map((goal, i) => {
    const hasBaseValue = values[i] !== null;
    const hasActiveGoal = activeTypes.includes(goal.goalType);
    return { ...goal, hasBaseValue, hasActiveGoal, currentValue: values[i], canStart: values[i] > 0 && !hasActiveGoal };
  });
  res.json({ ok: true, availableGoals });
};

/** GET /api/goals/latest-assessments */
exports.getLatestAssessments = async (req, res) => {
  const entries = await Promise.all(
    Object.entries(MENTAL).map(async ([key, name]) => {
      const r = await latestResult(req.user.id, name);
      return [key, r ? { score: r.totalScore, severity: r.severityLabel, date: r.createdAt } : null];
    })
  );
  res.json({ ok: true, latestAssessments: Object.fromEntries(entries) });
};

/** DELETE /api/goals/:goalId */
exports.endGoal = async (req, res) => {
  await (await findOwnGoal(req)).deleteOne();
  res.json({ ok: true, message: 'Goal ended' });
};
