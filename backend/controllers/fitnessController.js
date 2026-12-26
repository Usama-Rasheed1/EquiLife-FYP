const ExercisePredefined = require('../models/ExercisePredefined');
const ExerciseCustom = require('../models/ExerciseCustom');
const ExerciseLog = require('../models/ExerciseLog');
const AppError = require('../utils/AppError');
const { weekStartOf } = require('../utils/dateUtils');
const { DAYS } = require('../validation/schemas');
const goalController = require('./goalController');

const round = (n) => Math.round(n * 10) / 10;
const refreshGoal = (userId) => goalController.updateProgressForGoalType(userId, 'calories_burned');

/** Each type has one amount field and one calorie rate. */
const KINDS = {
  continuous: { amount: 'duration', rate: 'caloriesPerMinute', amountLabel: 'Duration', rateLabel: 'Calories per minute' },
  discrete: { amount: 'reps', rate: 'caloriesPerRep', amountLabel: 'Reps', rateLabel: 'Calories per rep' },
};

const requireRate = (exercise) => {
  const { rate, rateLabel } = KINDS[exercise.type];
  if (!(exercise[rate] > 0)) throw new AppError(400, 'VALIDATION_ERROR', `${rateLabel} must be more than 0`);
};

/** GET /api/fitness/predefined (public) */
exports.getPredefinedExercises = async (req, res) => {
  res.json({ ok: true, exercises: await ExercisePredefined.find().sort({ name: 1 }).lean() });
};

/** GET /api/fitness/custom */
exports.getCustomExercises = async (req, res) => {
  res.json({ ok: true, exercises: await ExerciseCustom.find({ userId: req.user.id }).sort({ createdAt: 1 }).lean() });
};

/** POST /api/fitness/custom */
exports.createCustomExercise = async (req, res) => {
  const { type, intensity, caloriesPerMinute, caloriesPerRep, ...rest } = req.valid.body;
  const exercise = new ExerciseCustom({
    ...rest,
    type,
    userId: req.user.id,
    intensity: intensity || 'moderate',
    caloriesPerMinute: type === 'continuous' ? caloriesPerMinute || 0 : 0,
    caloriesPerRep: type === 'discrete' ? caloriesPerRep || 0 : 0,
  });
  requireRate(exercise);
  await exercise.save();
  res.status(201).json({ ok: true, exercise });
};

const findOwn = async (Model, req, label) => {
  const doc = await Model.findOne({ _id: req.valid.params.id, userId: req.user.id });
  if (!doc) throw new AppError(404, 'NOT_FOUND', `${label} not found`);
  return doc;
};

/** PUT /api/fitness/custom/:id */
exports.updateCustomExercise = async (req, res) => {
  const exercise = await findOwn(ExerciseCustom, req, 'Exercise');
  const { type } = req.valid.body;
  if (type && type !== exercise.type && (await ExerciseLog.exists({ userId: req.user.id, exerciseId: exercise._id }))) {
    throw new AppError(409, 'EXERCISE_IN_USE', 'You have already logged this exercise, so its type cannot change.');
  }
  for (const [key, value] of Object.entries(req.valid.body)) {
    if (value !== undefined && value !== null) exercise[key] = value;
  }
  requireRate(exercise);
  await exercise.save();
  res.json({ ok: true, exercise });
};

/** DELETE /api/fitness/custom/:id. Logs keep a copy of the name, so history stays readable. */
exports.deleteCustomExercise = async (req, res) => {
  const exercise = await findOwn(ExerciseCustom, req, 'Exercise');
  await ExerciseLog.updateMany(
    { userId: req.user.id, exerciseId: exercise._id, name: { $exists: false } },
    { $set: { name: exercise.name, type: exercise.type } }
  );
  await exercise.deleteOne();
  res.json({ ok: true, message: 'Exercise deleted' });
};

const findExercise = async (userId, model, exerciseId) => {
  // Another person's custom exercise looks the same as one that does not exist.
  const exercise = model === 'ExercisePredefined'
    ? await ExercisePredefined.findById(exerciseId).lean()
    : await ExerciseCustom.findOne({ _id: exerciseId, userId }).lean();
  if (!exercise) throw new AppError(404, 'NOT_FOUND', 'Exercise not found');
  return exercise;
};

const requireAmount = (type, body) => {
  const { amount, amountLabel } = KINDS[type];
  if (!body[amount]) throw new AppError(400, 'VALIDATION_ERROR', `${amountLabel} is required for this exercise`);
  return body[amount];
};

/** POST /api/fitness/log. Logging the same exercise again on the same day adds to it. */
exports.addExerciseLog = async (req, res) => {
  const { exerciseId, exerciseModel, day, date, ...amounts } = req.valid.body;
  const userId = req.user.id;
  const exercise = await findExercise(userId, exerciseModel, exerciseId);
  const { amount, rate } = KINDS[exercise.type];
  const value = requireAmount(exercise.type, amounts);

  const save = () =>
    ExerciseLog.findOneAndUpdate(
      { userId, exerciseId, day, weekStart: weekStartOf(date) },
      {
        $inc: { [amount]: value, caloriesBurned: round(exercise[rate] * value) },
        $set: { name: exercise.name, type: exercise.type },
        $setOnInsert: { exerciseModel },
      },
      // The unused amount must not get its null default, or a later $inc would fail.
      { returnDocument: 'after', upsert: true, includeResultMetadata: true }
    );
  let result;
  try {
    result = await save();
  } catch (err) {
    if (err.code !== 11000) throw err;
    result = await save(); // two requests created it at the same moment
  }
  const log = result.value.toObject();
  const wasIncremented = Boolean(result.lastErrorObject?.updatedExisting);
  await refreshGoal(userId);
  res.status(wasIncremented ? 200 : 201).json({ ok: true, log: { ...log, caloriesBurned: round(log.caloriesBurned) }, wasIncremented });
};

/** GET /api/fitness/logs/week?date= or ?weekStart= */
exports.getExerciseLogsByWeek = async (req, res) => {
  const { weekStart, date } = req.valid.query;
  const monday = weekStartOf(weekStart || date);
  const logs = await ExerciseLog.find({ userId: req.user.id, weekStart: monday }).populate('exerciseId').sort({ createdAt: 1 }).lean();
  const activities = Object.fromEntries(DAYS.map((d) => [d, []]));
  logs.forEach((log) => activities[log.day].push(log));
  res.json({ ok: true, weekStart: monday, activities });
};

/** PUT /api/fitness/log/:id */
exports.updateExerciseLog = async (req, res) => {
  const log = await findOwn(ExerciseLog, req, 'Exercise log');
  const Model = log.exerciseModel === 'ExerciseCustom' ? ExerciseCustom : ExercisePredefined;
  const exercise = await Model.findById(log.exerciseId).lean();
  const type = exercise?.type || log.type;
  if (!type) throw new AppError(404, 'NOT_FOUND', 'Exercise not found');

  const { amount, rate } = KINDS[type];
  const value = requireAmount(type, req.valid.body);
  // For a deleted exercise, scale the calories that were stored.
  const perUnit = exercise ? exercise[rate] : log.caloriesBurned / log[amount];
  log[amount] = value;
  log.caloriesBurned = round(perUnit * value);
  await log.save();
  await refreshGoal(req.user.id);
  res.json({ ok: true, log });
};

/** DELETE /api/fitness/log/:id */
exports.deleteExerciseLog = async (req, res) => {
  await (await findOwn(ExerciseLog, req, 'Exercise log')).deleteOne();
  await refreshGoal(req.user.id);
  res.json({ ok: true, message: 'Exercise log deleted' });
};
