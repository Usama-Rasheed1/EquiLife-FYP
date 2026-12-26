const models = {
  OTP: require('../models/OTP'),
  AssessmentResult: require('../models/AssessmentResult'),
  AssessmentAttempt: require('../models/AssessmentAttempt'),
  WeeklyAssessmentSummary: require('../models/WeeklyAssessmentSummary'),
  Notification: require('../models/Notification'),
  Goal: require('../models/Goal'),
  Gamification: require('../models/Gamification'),
  ExerciseLog: require('../models/ExerciseLog'),
  ExerciseCustom: require('../models/ExerciseCustom'),
};
const User = require('../models/User');
const DailyLog = require('../models/DailyLog');
const MealItem = require('../models/MealItem');
const Diet = require('../models/Diet');
const Food = require('../models/Food');
const { disconnectUser } = require('./realtime');

/**
 * Deletes an account and its private records. Chat messages stay, shown as
 * "Deleted user", so group conversations still make sense.
 * The account goes last: if a step fails, the admin can simply try again.
 */
async function deleteUser(userId) {
  const logIds = await DailyLog.distinct('_id', { userId });
  await MealItem.deleteMany({ dailyLogId: { $in: logIds } });
  await Promise.all([
    ...Object.values(models).map((Model) => Model.deleteMany({ userId })),
    DailyLog.deleteMany({ userId }),
    Diet.deleteMany({ user: userId }),
    Food.deleteMany({ userId, isCustom: true }),
  ]);
  await User.deleteOne({ _id: userId });
  disconnectUser(userId);
}

module.exports = { deleteUser };
