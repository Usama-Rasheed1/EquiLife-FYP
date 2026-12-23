/**
 * Adds the built-in foods and exercises. Safe to run again: existing entries
 * are updated and keep their ids, so people's logs keep pointing at them.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Food = require('../models/Food');
const ExercisePredefined = require('../models/ExercisePredefined');
const { foods, exercises } = require('../data/predefined');

async function seed() {
  await Food.bulkWrite(foods.map((food) => ({
    updateOne: { filter: { name: food.name, isCustom: false }, update: { $set: food }, upsert: true },
  })));
  await ExercisePredefined.bulkWrite(exercises.map((exercise) => ({
    updateOne: { filter: { name: exercise.name }, update: { $set: exercise }, upsert: true },
  })));
  return { foods: foods.length, exercises: exercises.length };
}

if (require.main === module) {
  if (!process.env.MONGO_URI) throw new Error('Set MONGO_URI first.');
  mongoose
    .connect(process.env.MONGO_URI)
    .then(seed)
    .then((n) => console.log(`${n.foods} foods and ${n.exercises} exercises are ready`))
    .catch((err) => { console.error(err.message); process.exitCode = 1; })
    .finally(() => mongoose.disconnect());
}

module.exports = seed;
