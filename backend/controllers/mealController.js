const Food = require('../models/Food');
const DailyLog = require('../models/DailyLog');
const MealItem = require('../models/MealItem');
const AppError = require('../utils/AppError');
const goalController = require('./goalController');

const refreshGoal = (userId) => goalController.updateProgressForGoalType(userId, 'protein');
const emptyMeals = () => ({ Breakfast: [], Lunch: [], Dinner: [], Snacks: [] });
const round = (n) => Math.round(n * 100) / 100;

/** Adds food details to a stored item, and says who may edit the food. */
const present = (item, food) => ({ ...item, isCustom: Boolean(food?.isCustom), foodName: food?.name || 'Removed food' });

/** Works out the day's totals from its items. Never drifts, unlike adding and subtracting. */
async function recalculate(dailyLogId) {
  const items = await MealItem.find({ dailyLogId }).select('calories protein carbs fat quantity').lean();
  const sum = (field) => round(items.reduce((total, item) => total + item[field] * item.quantity, 0));
  return DailyLog.findByIdAndUpdate(
    dailyLogId,
    { $set: { totalCalories: sum('calories'), totalProtein: sum('protein'), totalCarbs: sum('carbs'), totalFat: sum('fat') } },
    { returnDocument: 'after' }
  ).lean();
}

const findOrCreateDay = async (userId, date) => {
  const save = () => DailyLog.findOneAndUpdate({ userId, date }, { $setOnInsert: { userId, date } }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true });
  try {
    return await save();
  } catch (err) {
    if (err.code !== 11000) throw err;
    return save(); // two requests created the day at the same moment
  }
};

/** POST /api/meals/log  { date, mealType, foodId, quantity } */
exports.logMeal = async (req, res) => {
  const { date, mealType, foodId, quantity } = req.valid.body;
  const userId = req.user.id;
  const food = await Food.findOne({ _id: foodId, $or: [{ isCustom: false }, { userId }] }).lean();
  if (!food) throw new AppError(404, 'NOT_FOUND', 'Food not found');

  const day = await findOrCreateDay(userId, date);
  // Values are copied, so later changes to a food do not rewrite history.
  const { calories, protein, carbs, fat, grams } = food;
  const item = await MealItem.create({ dailyLogId: day._id, foodId, mealType, quantity, calories, protein, carbs, fat, grams });
  const dailyLog = await recalculate(day._id);
  await refreshGoal(userId);
  res.status(201).json({ ok: true, dailyLog, mealItem: present(item.toObject(), food) });
};

/** GET /api/meals/daily?date=YYYY-MM-DD */
exports.getDailyLog = async (req, res) => {
  const dailyLog = await DailyLog.findOne({ userId: req.user.id, date: req.valid.query.date }).lean();
  const meals = emptyMeals();
  if (dailyLog) {
    const items = await MealItem.find({ dailyLogId: dailyLog._id }).sort({ createdAt: 1 }).lean();
    const foods = await Food.find({ _id: { $in: items.map((i) => i.foodId) } }).select('name isCustom').lean();
    const byId = new Map(foods.map((f) => [String(f._id), f]));
    items.forEach((item) => meals[item.mealType].push(present(item, byId.get(String(item.foodId)))));
  }
  res.json({ ok: true, dailyLog, meals });
};

/** GET /api/meals/history?range=week|month|year&date=YYYY-MM-DD */
exports.getHistory = async (req, res) => {
  const { range, date } = req.valid.query;
  const start = new Date(`${date}T00:00:00Z`);
  if (range === 'week') start.setUTCDate(start.getUTCDate() - 6);
  if (range === 'month') start.setUTCDate(1);
  if (range === 'year') start.setUTCMonth(0, 1);
  const from = start.toISOString().slice(0, 10);
  const data = await DailyLog.find({ userId: req.user.id, date: { $gte: from, $lte: date } })
    .select('date totalCalories totalProtein totalCarbs totalFat')
    .sort({ date: 1 })
    .lean();
  res.json({ ok: true, range, start: from, end: date, data });
};

const findOwnItem = async (req) => {
  const item = await MealItem.findById(req.valid.params.id);
  // Someone else's item looks the same as one that does not exist.
  if (!item || !(await DailyLog.exists({ _id: item.dailyLogId, userId: req.user.id }))) {
    throw new AppError(404, 'NOT_FOUND', 'Meal item not found');
  }
  return item;
};

/** PUT /api/meals/:id  { quantity } */
exports.updateMeal = async (req, res) => {
  const item = await findOwnItem(req);
  item.quantity = req.valid.body.quantity;
  await item.save();
  const dailyLog = await recalculate(item.dailyLogId);
  await refreshGoal(req.user.id);
  const food = await Food.findById(item.foodId).select('name isCustom').lean();
  res.json({ ok: true, mealItem: present(item.toObject(), food), dailyLog });
};

/** DELETE /api/meals/:id */
exports.deleteMeal = async (req, res) => {
  const item = await findOwnItem(req);
  await item.deleteOne();
  const dailyLog = await recalculate(item.dailyLogId);
  await refreshGoal(req.user.id);
  res.json({ ok: true, dailyLog });
};
