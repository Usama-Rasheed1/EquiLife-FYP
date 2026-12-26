/**
 * The older daily diet record. New meals are stored through /api/meals.
 * Kept so that existing records stay readable.
 */
const Diet = require('../models/Diet');

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
const EMPTY = { breakfast: {}, lunch: {}, dinner: {}, totals: { carbs: 0, fats: 0, protein: 0 } };

exports.getTodayDiet = async (req, res) => {
  const diet = await Diet.findOne({ user: req.user.id, date: startOfToday() }).lean();
  res.json({ ok: true, diet: diet || EMPTY });
};

exports.saveTodayDiet = async (req, res) => {
  const meals = req.valid.body;
  const total = (field) => meals.breakfast[field] + meals.lunch[field] + meals.dinner[field];
  const totals = { carbs: total('carbs'), fats: total('fats'), protein: total('protein') };
  const diet = await Diet.findOneAndUpdate(
    { user: req.user.id, date: startOfToday() },
    { $set: { ...meals, totals } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  ).lean();
  res.json({ ok: true, diet });
};

exports.getHistory = async (req, res) => {
  const history = await Diet.find({ user: req.user.id }).sort({ date: -1 }).limit(req.valid.query.limit).lean();
  res.json({ ok: true, history });
};
