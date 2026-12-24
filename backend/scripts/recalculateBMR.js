/**
 * Works out BMI, BMR and daily calories again for one user.
 * Usage: node scripts/recalculateBMR.js <user id>
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const userId = process.argv[2];
if (!mongoose.isValidObjectId(userId)) {
  console.error('Usage: node scripts/recalculateBMR.js <user id>');
  process.exit(1);
}

(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/equilife');
  const user = await User.findById(userId);
  if (!user) throw new Error('User not found.');
  const before = { bmi: user.bmi, bmr: user.bmr };
  await user.save(); // the model does the calculation
  console.log('Before:', before, 'After:', { bmi: user.bmi, bmr: user.bmr });
})()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
