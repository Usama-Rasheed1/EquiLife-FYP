/**
 * Shared test setup. Require this BEFORE anything from the app.
 * Everything here is fake: throwaway database, made-up secrets, mocked mailer.
 */
const crypto = require('node:crypto');
const http = require('node:http');
const nodemailer = require('nodemailer');

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-only-secret-test-only-secret-1234';
process.env.OTP_SECRET = 'test-only-otp-secret-test-only-1234';
process.env.SMTP_HOST = 'mail.invalid';
process.env.SMTP_PORT = '2525';
process.env.SMTP_USER = 'nobody@example.test';
process.env.SMTP_PASS = 'not-a-password';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
delete process.env.OPENROUTER_API_KEY;

// Mocked mailer: nothing ever leaves the process.
const outbox = [];
nodemailer.createTransport = () => ({
  sendMail: async (mail) => {
    outbox.push(mail);
    return { messageId: String(outbox.length) };
  },
});

const mongoose = require('mongoose');

async function connect() {
  const base = process.env.TEST_MONGO_URI;
  if (!base || !/^mongodb:\/\/127\.0\.0\.1:/.test(base) || base.includes(':27017')) {
    throw new Error('Tests only run against the in-memory database. Use "npm test".');
  }
  const uri = new URL(base);
  uri.pathname = `/test_${crypto.randomBytes(6).toString('hex')}`;
  await mongoose.connect(uri.toString());
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
}

async function disconnect() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}

/** The latest six-digit code mailed to an address. */
function lastCode(email) {
  const mail = [...outbox].reverse().find((m) => m.to === email.toLowerCase());
  const match = mail && /otp-code">\s*(\d{6})/.exec(mail.html);
  if (!match) throw new Error(`No code was mailed to ${email}`);
  return match[1];
}

const wrongCode = (code) => (code === '111111' ? '222222' : '111111');

let counter = 0;
/** Creates a verified user directly and returns { user, token, email, password }. */
async function makeUser(overrides = {}) {
  const User = require('../../models/User');
  const { generateAccessToken } = require('../../utils/token');
  counter += 1;
  const email = `user${counter}-${crypto.randomBytes(3).toString('hex')}@example.test`;
  const password = 'correct-horse-1';
  const user = await User.create({
    fullName: `Test User ${counter}`,
    email,
    password,
    isVerified: true,
    ...overrides,
  });
  return { user, id: String(user._id), token: generateAccessToken(user._id), email: user.email, password };
}

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

/** Starts the real HTTP + Socket.IO server on a free port. */
async function startServer() {
  const app = require('../../app');
  const { initializeSocket } = require('../../socket');
  const server = http.createServer(app);
  const io = initializeSocket(server);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}`;
  return {
    url,
    close: () =>
      new Promise((resolve) => {
        if (io) io.close(() => resolve());
        else {
          server.closeAllConnections();
          server.close(() => resolve());
        }
      }),
  };
}

module.exports = {
  outbox, connect, disconnect, lastCode, wrongCode, makeUser, bearer, startServer, mongoose,
};
