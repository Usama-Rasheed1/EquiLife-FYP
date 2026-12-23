const mongoose = require("mongoose");

// Schema for individual assessment attempts (daily tracking)
const assessmentAttemptSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assessmentType: {
      type: String,
      enum: ["GAD-7", "PHQ-9", "GHQ-12"],
      required: true,
    },
    score: { type: Number, required: true },
    severity: { type: String, required: true },
    takenAt: { type: Date, default: Date.now, required: true },
    // UTC day as YYYY-MM-DD. With the unique index below, allows one attempt a day.
    dayKey: { type: String },
    weekStartDate: { type: Date, required: true },
    dayOfWeek: {
      type: Number,
      min: 1,
      max: 7,
      required: true,
    },
  },
  { timestamps: true }
);

// One attempt per assessment per day, guaranteed by the database.
// Partial, because attempts from before the migration may have no dayKey.
assessmentAttemptSchema.index(
  { userId: 1, assessmentType: 1, dayKey: 1 },
  { unique: true, partialFilterExpression: { dayKey: { $type: "string" } } }
);

module.exports = mongoose.model("AssessmentAttempt", assessmentAttemptSchema);
