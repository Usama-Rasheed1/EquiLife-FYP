const OTP = require('../models/OTP');
const AppError = require('../utils/AppError');
const { generateOTP, hashOTP, matchesOTP } = require('../utils/otpHelpers');
const { sendOTPEmail } = require('../utils/emailService');

const CODE_LIFETIME_MS = 5 * 60 * 1000;
const SEND_WINDOW_MS = 60 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_SENDS = 5;

const invalid = () => new AppError(400, 'INVALID_CODE', 'That code is wrong or has expired. Check it or request a new one.');

/** Replaces the user's current code. Returns null if the hourly limit is reached. */
async function createCode(user, purpose) {
  const now = new Date();
  const code = generateOTP();
  const fresh = {
    otpHash: hashOTP(code, user._id, purpose),
    expiresAt: new Date(now.getTime() + CODE_LIFETIME_MS),
    attempts: 0,
    email: user.email,
  };
  // MongoDB removes old records about once a minute, so also check the time here.
  await OTP.deleteOne({ userId: user._id, purpose, purgeAt: { $lte: now } });
  try {
    await OTP.findOneAndUpdate(
      { userId: user._id, purpose, sendCount: { $lt: MAX_SENDS } },
      {
        $set: fresh,
        $inc: { sendCount: 1 },
        $setOnInsert: { purgeAt: new Date(now.getTime() + SEND_WINDOW_MS) },
      },
      { upsert: true }
    );
  } catch (err) {
    // The record exists but is at its limit, so the upsert hits the unique index.
    if (err.code === 11000) return null;
    throw err;
  }
  return code;
}

/**
 * Creates and mails a code. The mail is not awaited, so the response time does
 * not reveal whether an account exists. Returns false at the hourly limit.
 */
async function issueCode(user, purpose) {
  const code = await createCode(user, purpose);
  if (!code) return false;
  sendOTPEmail(user.email, code, purpose).then((sent) => {
    if (!sent) console.warn('[otp] a code could not be mailed');
  });
  return true;
}

const hasLiveCode = (user, purpose) =>
  OTP.exists({ userId: user._id, purpose, otpHash: { $ne: '' }, expiresAt: { $gt: new Date() }, attempts: { $lt: MAX_ATTEMPTS } });

/**
 * Checks a code. The attempt is counted before the comparison and in one
 * database step, so parallel guesses cannot get past the limit.
 */
async function checkCode(user, purpose, code, { consume }) {
  const live = { userId: user._id, purpose, otpHash: { $ne: '' }, expiresAt: { $gt: new Date() } };
  const record = await OTP.findOneAndUpdate({ ...live, attempts: { $lt: MAX_ATTEMPTS } }, { $inc: { attempts: 1 } }, { returnDocument: 'after' });
  if (!record) {
    if (await OTP.exists(live)) {
      throw new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many wrong codes. Please request a new one.');
    }
    throw invalid();
  }
  if (!matchesOTP(code, user._id, purpose, record.otpHash)) throw invalid();

  const same = { _id: record._id, otpHash: record.otpHash };
  const update = consume ? { $set: { otpHash: '' } } : { $inc: { attempts: -1 } };
  const { modifiedCount } = await OTP.updateOne(same, update);
  // Someone else used this code a moment ago.
  if (consume && modifiedCount !== 1) throw invalid();
}

module.exports = { issueCode, hasLiveCode, checkCode, invalid };
