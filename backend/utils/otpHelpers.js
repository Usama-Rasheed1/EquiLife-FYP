const crypto = require('node:crypto');
const { otpSecret } = require('../config/env');

const generateOTP = () => String(crypto.randomInt(100000, 1000000));

/** Keyed hash bound to the user and purpose. Useless without the server's secret. */
const hashOTP = (code, userId, purpose) =>
  crypto.createHmac('sha256', otpSecret()).update(`${userId}:${purpose}:${code}`).digest('hex');

const matchesOTP = (code, userId, purpose, storedHash) => {
  const given = Buffer.from(hashOTP(code, userId, purpose), 'hex');
  const stored = Buffer.from(storedHash || '', 'hex');
  return given.length === stored.length && crypto.timingSafeEqual(given, stored);
};

module.exports = { generateOTP, hashOTP, matchesOTP };
