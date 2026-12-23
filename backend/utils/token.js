const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');

/**
 * One-day access token. `tv` is the user's token version: it goes up when the
 * password changes, which makes every earlier token invalid.
 */
const generateAccessToken = (user) =>
  jwt.sign({ id: String(user._id), tv: user.tokenVersion || 0 }, jwtSecret(), { expiresIn: '1d' });

const verifyAccessToken = (token) => jwt.verify(token, jwtSecret(), { algorithms: ['HS256'] });

module.exports = { generateAccessToken, verifyAccessToken };
