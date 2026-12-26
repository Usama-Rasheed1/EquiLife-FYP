const AppError = require('../utils/AppError');
const { authenticate } = require('../services/sessionService');

/** Requires a valid token. Sets req.user = { id, role }. */
const verifyToken = async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, 'NO_TOKEN', 'Please sign in to continue.');
  }
  const { user } = await authenticate(token);
  req.user = { id: String(user._id), role: user.role };
  next();
};

module.exports = verifyToken;
