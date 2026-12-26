const net = require('node:net');
const { rateLimit } = require('express-rate-limit');

const MINUTE = 60 * 1000;

// Off in tests, except in the tests that check the limits themselves.
const skip = () => process.env.NODE_ENV === 'test' && process.env.TEST_RATE_LIMITS !== 'on';

/** One IPv6 customer usually controls a whole /64 block, so count the block, not the address. */
const byIp = (req) => {
  const ip = req.ip || 'unknown';
  if (!net.isIPv6(ip) || ip.startsWith('::ffff:')) return ip;
  const [head, tail = ''] = ip.split('::');
  const start = head ? head.split(':') : [];
  const end = tail ? tail.split(':') : [];
  const zeros = ip.includes('::') ? Array(Math.max(0, 8 - start.length - end.length)).fill('0') : [];
  return [...start, ...zeros, ...end].slice(0, 4).join(':');
};
const byUser = (req) => (req.user ? `user:${req.user.id}` : byIp(req));
const byIpAndEmail = (req) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 254) : '';
  return `${byIp(req)}|${email}`;
};

const limiter = ({ minutes, limit, message, key = byIp, ...rest }) =>
  rateLimit({
    windowMs: minutes * MINUTE,
    limit,
    keyGenerator: key,
    standardHeaders: true,
    legacyHeaders: false,
    skip,
    handler: (req, res) => res.status(429).json({ ok: false, code: 'RATE_LIMITED', message }),
    ...rest,
  });

const WAIT = 'Too many attempts. Please wait a few minutes and try again.';

module.exports = {
  /** Every request, as a safety net. High, because a campus or a mobile network can share one address. */
  apiLimiter: limiter({ minutes: 1, limit: 1000, message: 'Too many requests. Please slow down.' }),
  /** Anything that sends an email. Each account also has its own hourly cap. */
  otpRequestLimiter: limiter({ minutes: 10, limit: 10, message: WAIT }),
  otpVerifyLimiter: limiter({ minutes: 15, limit: 20, key: byIpAndEmail, message: WAIT }),
  /** Failed sign-ins only: per person, and a wider cap per address. */
  loginLimiter: [
    limiter({ minutes: 15, limit: 10, key: byIpAndEmail, skipSuccessfulRequests: true, message: WAIT }),
    limiter({ minutes: 15, limit: 50, skipSuccessfulRequests: true, message: WAIT }),
  ],
  passwordLimiter: limiter({ minutes: 15, limit: 10, key: byUser, message: WAIT }),
  suggestionLimiter: limiter({ minutes: 60, limit: 20, key: byUser, message: 'You have asked for many suggestions. Please try again later.' }),
  messageLimiter: limiter({ minutes: 1, limit: 30, key: byUser, message: 'You are sending messages too quickly.' }),
  reportLimiter: limiter({ minutes: 10, limit: 30, key: byUser, message: 'You have sent many reports. Please try again later.' }),
};
