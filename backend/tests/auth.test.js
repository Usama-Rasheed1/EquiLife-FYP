const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const { connect, disconnect, lastCode, wrongCode, makeUser, bearer, outbox } = require('./helpers/setup');
const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const OTP = require('../models/OTP');

before(connect);
after(disconnect);

const signup = (email, extra = {}) =>
  request(app).post('/api/auth/register').send({ fullName: 'Sam Lee', email, password: 'first-pass-1', ...extra });

describe('signup', () => {
  test('creates an unverified account, hashes the password and mails a code', async () => {
    const res = await signup('new@example.test');
    assert.equal(res.status, 201);
    assert.equal(res.body.ok, true);
    assert.equal(res.body.user.email, 'new@example.test');
    assert.equal(res.body.accessToken, undefined);

    const user = await User.findOne({ email: 'new@example.test' });
    assert.equal(user.isVerified, false);
    assert.notEqual(user.password, 'first-pass-1');
    assert.match(lastCode('new@example.test'), /^\d{6}$/);
  });

  test('refuses an email that is already verified', async () => {
    const { email } = await makeUser();
    const res = await signup(email);
    assert.ok(res.status >= 400 && res.status < 500);
    assert.equal(await User.countDocuments({ email }), 1);
  });

  test('cannot be used to create an admin', async () => {
    await signup('sneaky@example.test', { role: 'super admin', isVerified: true });
    const user = await User.findOne({ email: 'sneaky@example.test' });
    assert.equal(user.role, 'user');
    assert.equal(user.isVerified, false);
  });
});

describe('email code', () => {
  test('the right code verifies the account and signs the user in', async () => {
    const email = 'verify@example.test';
    await signup(email);
    const res = await request(app).post('/api/auth/verify-email-otp').send({ email, otp: lastCode(email) });
    assert.equal(res.status, 200);
    assert.ok(res.body.accessToken);
    const profile = await request(app).get('/api/auth/profile').set(bearer(res.body.accessToken));
    assert.equal(profile.status, 200);
    assert.equal(profile.body.user.email, email);
    assert.equal(profile.body.user.password, undefined);
  });

  test('someone who signs up with the same email cannot slip in their own password', async () => {
    const email = 'victim@example.test';
    await signup(email);
    await request(app).post('/api/auth/register').send({ fullName: 'Mallory', email, password: 'mallory-pass' });
    const res = await request(app).post('/api/auth/verify-email-otp').send({ email, otp: lastCode(email), password: 'the-real-password' });
    assert.equal(res.status, 200);
    assert.equal((await request(app).get('/api/auth/profile').set(bearer(res.body.accessToken))).status, 200);
    const login = (password) => request(app).post('/api/auth/login').send({ email, password });
    assert.equal((await login('mallory-pass')).status, 401);
    assert.equal((await login('the-real-password')).status, 200);
  });

  test('a wrong code is refused and the right one still works', async () => {
    const email = 'wrong@example.test';
    await signup(email);
    const code = lastCode(email);
    const bad = await request(app).post('/api/auth/verify-email-otp').send({ email, otp: wrongCode(code) });
    assert.equal(bad.status, 400);
    const good = await request(app).post('/api/auth/verify-email-otp').send({ email, otp: code });
    assert.equal(good.status, 200);
  });

  test('five wrong codes lock the code, even the right one', async () => {
    const email = 'lock@example.test';
    await signup(email);
    const code = lastCode(email);
    for (let i = 0; i < 5; i += 1) {
      await request(app).post('/api/auth/verify-email-otp').send({ email, otp: wrongCode(code) });
    }
    const res = await request(app).post('/api/auth/verify-email-otp').send({ email, otp: code });
    assert.equal(res.status, 429);
    assert.equal((await User.findOne({ email })).isVerified, false);
  });

  test('an expired code is refused', async () => {
    const email = 'expired@example.test';
    await signup(email);
    await OTP.updateMany({ email }, { expiresAt: new Date(Date.now() - 1000) });
    const res = await request(app).post('/api/auth/verify-email-otp').send({ email, otp: lastCode(email) });
    assert.equal(res.status, 400);
  });

  test('a code works only once', async () => {
    const email = 'once@example.test';
    await signup(email);
    const otp = lastCode(email);
    await request(app).post('/api/auth/verify-email-otp').send({ email, otp });
    const again = await request(app).post('/api/auth/verify-email-otp').send({ email, otp });
    assert.equal(again.status, 400);
  });

  test('resend replaces the old code', async () => {
    const email = 'resend@example.test';
    await signup(email);
    const first = lastCode(email);
    const sent = outbox.length;
    const res = await request(app).post('/api/auth/resend-email-otp').send({ email });
    assert.equal(res.status, 200);
    assert.equal(outbox.length, sent + 1);
    const second = lastCode(email);
    if (first !== second) {
      const old = await request(app).post('/api/auth/verify-email-otp').send({ email, otp: first });
      assert.equal(old.status, 400);
    }
    const ok = await request(app).post('/api/auth/verify-email-otp').send({ email, otp: second });
    assert.equal(ok.status, 200);
  });
});

describe('login', () => {
  test('right credentials return a token and the role', async () => {
    const { email, password } = await makeUser();
    const res = await request(app).post('/api/auth/login').send({ email, password });
    assert.equal(res.status, 200);
    assert.ok(res.body.accessToken);
    assert.equal(res.body.role, 'user');
  });

  test('the email is not case-sensitive', async () => {
    const { email, password } = await makeUser();
    const res = await request(app).post('/api/auth/login').send({ email: email.toUpperCase(), password });
    assert.equal(res.status, 200);
  });

  test('a wrong password and an unknown email look the same', async () => {
    const { email } = await makeUser();
    const wrong = await request(app).post('/api/auth/login').send({ email, password: 'nope-nope-1' });
    const unknown = await request(app).post('/api/auth/login').send({ email: 'ghost@example.test', password: 'nope-nope-1' });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrong.body.message, unknown.body.message);
  });

  test('an unverified account is sent to the code screen', async () => {
    const { email, password } = await makeUser({ isVerified: false });
    const res = await request(app).post('/api/auth/login').send({ email, password });
    assert.equal(res.status, 403);
    assert.equal(res.body.requiresOTPVerification, true);
  });

  test('protected routes refuse a missing token', async () => {
    const res = await request(app).get('/api/auth/profile');
    assert.equal(res.status, 401);
  });
});

describe('password reset', () => {
  test('a mailed code sets a new password', async () => {
    const { email, password } = await makeUser();
    const ask = await request(app).post('/api/auth/request-password-reset').send({ email });
    assert.equal(ask.status, 200);
    const otp = lastCode(email);
    const check = await request(app).post('/api/auth/verify-reset-otp').send({ email, otp });
    assert.equal(check.status, 200);
    const reset = await request(app).post('/api/auth/reset-password').send({ email, otp, newPassword: 'second-pass-2' });
    assert.equal(reset.status, 200);
    assert.equal((await request(app).post('/api/auth/login').send({ email, password })).status, 401);
    assert.equal((await request(app).post('/api/auth/login').send({ email, password: 'second-pass-2' })).status, 200);
  });

  test('an unknown email gets the same answer and no mail', async () => {
    const sent = outbox.length;
    const res = await request(app).post('/api/auth/request-password-reset').send({ email: 'ghost2@example.test' });
    assert.equal(res.status, 200);
    assert.equal(outbox.length, sent);
  });
});
