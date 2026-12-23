const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { auth } = require('../validation/schemas');
const { generateAccessToken } = require('../utils/token');
const otpService = require('../services/otpService');
const { disconnectUser } = require('../services/realtime');
const notificationService = require('../services/notificationService');

const SENT = 'If that email can receive a code, one is on its way. You can request up to 5 an hour.';
const publicUser = (user) => ({ _id: user._id, email: user.email, fullName: user.fullName, isVerified: user.isVerified });

/** POST /api/auth/register */
exports.register = async (req, res) => {
  const { fullName, email, password } = req.valid.body;

  let user = await User.findOne({ email });
  if (user?.isVerified) {
    throw new AppError(409, 'EMAIL_TAKEN', 'That email already has an account. Sign in instead.');
  }
  if (user) {
    // Signed up before but never verified. Use the newest details, so nobody
    // can claim someone else's email in advance with a password they know.
    Object.assign(user, { fullName, password });
    await user.save();
  } else {
    user = await User.create({ fullName, email, password, isVerified: false });
    notificationService.createInitialNotifications(user._id).catch((err) => console.error('[notifications]', err.message));
  }

  if (!(await otpService.issueCode(user, 'verify'))) {
    throw new AppError(429, 'TOO_MANY_CODES', 'You have requested several codes. Please try again in an hour.');
  }
  res.status(201).json({ ok: true, message: 'Account created. We sent a code to your email.', user: publicUser(user) });
};

/**
 * POST /api/auth/verify-email-otp
 * `password` is the one typed at signup. Someone else may have signed up with the same
 * email in the meantime, so the person who has the code decides which password counts.
 */
exports.verifyEmailOTP = async (req, res) => {
  const { email, otp, password } = req.valid.body;
  const user = await User.findOne({ email });
  // Same answer whether the account is missing, already verified or the code is wrong.
  if (!user || user.isVerified) throw otpService.invalid();

  await otpService.checkCode(user, 'verify', otp, { consume: true });
  if (password && !(await bcrypt.compare(password, user.password))) {
    const checked = auth.register.shape.password.safeParse(password);
    if (!checked.success) throw new AppError(400, 'VALIDATION_ERROR', checked.error.issues[0].message);
    user.password = password;
  }
  user.isVerified = true;
  await user.save();
  res.json({
    ok: true,
    message: 'Email verified successfully',
    accessToken: generateAccessToken(user),
    role: user.role,
    user: publicUser(user),
  });
};

/** POST /api/auth/resend-email-otp */
exports.resendEmailOTP = async (req, res) => {
  const user = await User.findOne({ email: req.valid.body.email });
  if (user && !user.isVerified) await otpService.issueCode(user, 'verify');
  res.json({ ok: true, message: SENT });
};

/** POST /api/auth/request-password-reset */
exports.requestPasswordReset = async (req, res) => {
  const user = await User.findOne({ email: req.valid.body.email });
  if (user) await otpService.issueCode(user, 'reset');
  res.json({ ok: true, message: SENT });
};

/** POST /api/auth/verify-reset-otp: checks the code without using it up */
exports.verifyPasswordResetOTP = async (req, res) => {
  const { email, otp } = req.valid.body;
  const user = await User.findOne({ email });
  if (!user) throw otpService.invalid();
  await otpService.checkCode(user, 'reset', otp, { consume: false });
  res.json({ ok: true, message: 'Code accepted' });
};

/** POST /api/auth/reset-password */
exports.resetPasswordWithOTP = async (req, res) => {
  const { email, otp, newPassword } = req.valid.body;
  const user = await User.findOne({ email });
  if (!user) throw otpService.invalid();
  await otpService.checkCode(user, 'reset', otp, { consume: true });

  user.password = newPassword;
  // The code proved that they own this inbox.
  user.isVerified = true;
  await user.save();
  disconnectUser(user._id);
  res.json({ ok: true, message: 'Password reset. Sign in with your new password.' });
};
