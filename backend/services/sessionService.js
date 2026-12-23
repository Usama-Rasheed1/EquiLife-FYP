const AppError = require('../utils/AppError');
const User = require('../models/User');
const { verifyAccessToken } = require('../utils/token');

/** Checks a token and returns { user, expiresAt }. Used by both HTTP and the chat socket. */
async function authenticate(token) {
  let decoded;
  try {
    decoded = verifyAccessToken(String(token || ''));
  } catch {
    throw new AppError(401, 'INVALID_TOKEN', 'Your session has ended. Please sign in again.');
  }
  // Database errors are not caught: they are server errors, not bad tokens.
  const user = await User.findById(decoded.id).select('isVerified role tokenVersion fullName');
  if (!user || (decoded.tv || 0) !== (user.tokenVersion || 0)) {
    throw new AppError(401, 'INVALID_TOKEN', 'Your session has ended. Please sign in again.');
  }
  if (!user.isVerified) {
    throw new AppError(403, 'EMAIL_NOT_VERIFIED', 'Email not verified. Please verify your email first.');
  }
  return { user, expiresAt: decoded.exp * 1000 };
}

module.exports = { authenticate };
