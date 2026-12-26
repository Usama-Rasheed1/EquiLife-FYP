/** Adds the three assessments. Safe to run again: they are updated and keep their ids. */
require('dotenv').config();
const mongoose = require('mongoose');
const Assessment = require('../models/Assessment');
const assessments = require('../data/assessments');

async function seed() {
  for (const data of assessments) {
    const doc = (await Assessment.findOne({ name: data.name })) || new Assessment();
    doc.set(data);
    await doc.save();
  }
  return assessments.length;
}

if (require.main === module) {
  if (!process.env.MONGO_URI) throw new Error('Set MONGO_URI first.');
  mongoose
    .connect(process.env.MONGO_URI)
    .then(seed)
    .then((n) => console.log(`${n} assessments are ready`))
    .catch((err) => { console.error(err.message); process.exitCode = 1; })
    .finally(() => mongoose.disconnect());
}

module.exports = seed;
