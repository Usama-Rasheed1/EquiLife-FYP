const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { generateAccessToken } = require('../utils/token');
const goalController = require('./goalController');
const notificationService = require('../services/notificationService');
const otpService = require('../services/otpService');
const { disconnectUser } = require('../services/realtime');

// Compared against when the email is unknown, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync('no-such-user', 10);

/** POST /api/auth/login */
exports.login = async (req, res) => {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email });
  const matches = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
  if (!user || !matches) throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');

  if (!user.isVerified) {
    if (!(await otpService.hasLiveCode(user, 'verify'))) await otpService.issueCode(user, 'verify');
    throw new AppError(403, 'EMAIL_NOT_VERIFIED', 'Please verify your email. We sent you a code.', {
      requiresOTPVerification: true,
    });
  }

  notificationService.createInitialNotifications(user._id).catch((err) => console.error('[notifications]', err.message));
  res.json({ ok: true, accessToken: generateAccessToken(user), role: user.role });
};

const findSelf = async (req) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
  return user;
};

const refreshWeightGoal = (userId) => goalController.updateProgressForGoalType(userId, 'weight');

/** GET /api/auth/profile */
exports.getProfile = async (req, res) => {
  res.json({ ok: true, user: await findSelf(req) });
};

/** PUT /api/auth/profile. BMI, BMR and daily calories are worked out by the User model. */
exports.updateProfile = async (req, res) => {
  if (req.body?.password) {
    throw new AppError(400, 'USE_CHANGE_PASSWORD', 'Use change password, which asks for your current password.');
  }
  const { dob, profilePhoto, ...fields } = req.valid.body;
  const user = await findSelf(req);
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) user[key] = value;
  }
  if (dob !== undefined) {
    user.dob = dob ? new Date(dob) : undefined;
    if (!dob) user.age = undefined;
  }
  if (profilePhoto !== undefined) user.profilePhoto = profilePhoto || undefined;
  await user.save();
  if (fields.weightKg !== undefined) await refreshWeightGoal(user._id);
  res.json({ ok: true, user });
};

/** POST /api/auth/fitness-calculations */
exports.saveFitnessCalculations = async (req, res) => {
  const { weight, height, dob, gender } = req.valid.body;
  const user = await findSelf(req);
  if (weight !== undefined) user.weightKg = weight;
  if (height !== undefined) user.heightCm = height;
  if (dob !== undefined) user.dob = new Date(dob);
  if (gender !== undefined) user.gender = gender;
  await user.save();
  if (weight !== undefined) await refreshWeightGoal(user._id);
  res.json({ ok: true, message: 'Fitness calculations saved successfully', user });
};

/** POST /api/auth/change-password. Ends every other session and returns a new token for this one. */
exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.valid.body;
  const user = await findSelf(req);
  if (!(await bcrypt.compare(currentPassword, user.password))) {
    throw new AppError(400, 'WRONG_PASSWORD', 'Your current password is incorrect.');
  }
  user.password = newPassword;
  await user.save();
  disconnectUser(user._id);
  res.json({ ok: true, message: 'Password changed. Other devices were signed out.', accessToken: generateAccessToken(user) });
};
