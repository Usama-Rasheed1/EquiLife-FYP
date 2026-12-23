/** Settings read from the environment, in one place. */
const DEV_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
];

const isProduction = () => process.env.NODE_ENV === 'production';

const jwtSecret = () => {
  const secret = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_ACCESS_SECRET is not set');
  return secret;
};

/** Key for hashing one-time codes. Falls back to the JWT secret so no new setting is required. */
const otpSecret = () => process.env.OTP_SECRET || `otp:${jwtSecret()}`;

/** Websites allowed to call the API: CLIENT_ORIGIN, comma separated. */
const allowedOrigins = () => {
  const configured = (process.env.CLIENT_ORIGIN || '')
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);
  return isProduction() ? configured : [...new Set([...configured, ...DEV_ORIGINS])];
};

/** Returns a list of problems that must stop the server from starting. */
const missingSettings = () => {
  const missing = [];
  if (!process.env.MONGO_URI) missing.push('MONGO_URI');
  if (!process.env.JWT_ACCESS_SECRET && !process.env.JWT_SECRET) missing.push('JWT_ACCESS_SECRET');
  return missing;
};

module.exports = { isProduction, jwtSecret, otpSecret, allowedOrigins, missingSettings };
