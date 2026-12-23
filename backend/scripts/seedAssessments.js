require('dotenv').config();
const mongoose = require('mongoose');
const Assessment = require('../models/Assessment');

const assessmentData = require('../data/assessments');

const seedAssessments = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Clear existing assessments
    await Assessment.deleteMany({});
    console.log('Cleared existing assessments');

    // Insert new assessments
    const created = await Assessment.insertMany(assessmentData);
    console.log(`✓ Successfully seeded ${created.length} assessments`);

    created.forEach((assessment) => {
      console.log(`  - ${assessment.name} (${assessment.totalQuestions} questions)`);
    });

    await mongoose.connection.close();
    console.log('Database connection closed');
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
};

seedAssessments();
