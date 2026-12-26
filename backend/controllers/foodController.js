const Food = require('../models/Food');

/** GET /api/foods/predefined (public) */
exports.getPredefinedFoods = async (req, res) => {
  res.json({ ok: true, foods: await Food.find({ isCustom: false }).sort({ name: 1 }).lean() });
};

/** GET /api/foods/custom */
exports.getCustomFoods = async (req, res) => {
  res.json({ ok: true, foods: await Food.find({ isCustom: true, userId: req.user.id }).sort({ createdAt: 1 }).lean() });
};

/** POST /api/foods/custom */
exports.createCustomFood = async (req, res) => {
  const food = await Food.create({ ...req.valid.body, isCustom: true, userId: req.user.id });
  res.status(201).json({ ok: true, food });
};
