const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const { connect, disconnect, lastCode, wrongCode, makeUser, bearer, outbox } = require('./helpers/setup');
const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const OTP = require('../models/OTP');
const AssessmentResult = require('../models/AssessmentResult');
const Message = require('../models/Message');

before(connect);
after(disconnect);
const post = (url, body, token) => {
  const r = request(app).post(url).send(body);
  return token ? r.set(bearer(token)) : r;
};

describe('one-time codes', () => {
  test('a reset code cannot verify an email, and a signup code cannot reset a password', async () => {
    const { email } = await makeUser({ isVerified: false });
    await post('/api/auth/request-password-reset', { email });
    const reset = lastCode(email);
    assert.equal((await post('/api/auth/verify-email-otp', { email, otp: reset })).status, 400);
    await post('/api/auth/resend-email-otp', { email });
    const verify = lastCode(email);
    if (verify !== reset) {
      assert.equal((await post('/api/auth/reset-password', { email, otp: verify, newPassword: 'another-pass-1' })).status, 400);
    }
  });

  test('parallel guesses cannot exceed five attempts', async () => {
    const { email, id } = await makeUser();
    await post('/api/auth/request-password-reset', { email });
    const otp = wrongCode(lastCode(email));
    const all = await Promise.all(Array.from({ length: 20 }, () => post('/api/auth/verify-reset-otp', { email, otp })));
    assert.equal(all.filter((r) => r.status === 400).length, 5);
    assert.equal(all.filter((r) => r.status === 429).length, 15);
    assert.equal((await OTP.findOne({ userId: id })).attempts, 5);
  });

  test('a code used twice at the same moment works once', async () => {
    const { email } = await makeUser();
    await post('/api/auth/request-password-reset', { email });
    const otp = lastCode(email);
    const all = await Promise.all(['pass-one-11', 'pass-two-22'].map((newPassword) => post('/api/auth/reset-password', { email, otp, newPassword })));
    assert.deepEqual(all.map((r) => r.status).sort(), [200, 400]);
  });

  test('at most five codes are mailed per hour, without saying so', async () => {
    const { email } = await makeUser();
    const before = outbox.length;
    for (let i = 0; i < 8; i += 1) {
      assert.equal((await post('/api/auth/request-password-reset', { email })).status, 200);
    }
    assert.equal(outbox.length - before, 5);
  });

  test('the stored hash is not a plain hash of the code', async () => {
    const { email, id } = await makeUser();
    await post('/api/auth/request-password-reset', { email });
    const plain = require('node:crypto').createHash('sha256').update(lastCode(email)).digest('hex');
    assert.notEqual((await OTP.findOne({ userId: id })).otpHash, plain);
  });

  test('resend and reset do not reveal whether an account exists', async () => {
    const { email } = await makeUser();
    for (const url of ['/api/auth/resend-email-otp', '/api/auth/request-password-reset']) {
      const known = await post(url, { email });
      const unknown = await post(url, { email: 'nobody@example.test' });
      assert.equal(known.status, unknown.status);
      assert.deepEqual(known.body, unknown.body);
    }
    const a = await post('/api/auth/verify-email-otp', { email, otp: '123456' });
    const b = await post('/api/auth/verify-email-otp', { email: 'nobody@example.test', otp: '123456' });
    assert.deepEqual([a.status, a.body], [b.status, b.body]);
  });

  test('signing up again before verifying uses the newest password', async () => {
    const email = 'squat@example.test';
    await post('/api/auth/register', { fullName: 'Attacker', email, password: 'attacker-pass' });
    await post('/api/auth/register', { fullName: 'Owner', email, password: 'owner-pass-1' });
    await post('/api/auth/verify-email-otp', { email, otp: lastCode(email) });
    assert.equal((await post('/api/auth/login', { email, password: 'attacker-pass' })).status, 401);
    assert.equal((await post('/api/auth/login', { email, password: 'owner-pass-1' })).status, 200);
  });
});

describe('input and sessions', () => {
  test('database operators are refused as input', async () => {
    const res = await post('/api/auth/login', { email: { $gt: '' }, password: { $gt: '' } });
    assert.equal(res.status, 400);
    assert.equal(res.body.ok, false);
    assert.equal(res.body.code, 'VALIDATION_ERROR');
  });

  test('short passwords are refused everywhere', async () => {
    const { email, token, password } = await makeUser();
    assert.equal((await post('/api/auth/register', { fullName: 'A', email: 'x@example.test', password: 'short' })).status, 400);
    assert.equal((await post('/api/auth/change-password', { currentPassword: password, newPassword: 'short' }, token)).status, 400);
    assert.equal((await post('/api/auth/reset-password', { email, otp: '123456', newPassword: 'x' })).status, 400);
  });

  test('changing the password needs the current one and ends old sessions', async () => {
    const { token, password } = await makeUser();
    const direct = await request(app).put('/api/auth/profile').set(bearer(token)).send({ password: 'hijacked-1' });
    assert.equal(direct.status, 400);
    assert.equal((await post('/api/auth/change-password', { currentPassword: 'wrong', newPassword: 'brand-new-1' }, token)).status, 400);
    const ok = await post('/api/auth/change-password', { currentPassword: password, newPassword: 'brand-new-1' }, token);
    assert.equal(ok.status, 200);
    assert.equal((await request(app).get('/api/auth/profile').set(bearer(token))).status, 401);
    assert.equal((await request(app).get('/api/auth/profile').set(bearer(ok.body.accessToken))).status, 200);
  });

  test('a profile update cannot change role, points or verification', async () => {
    const { token, id } = await makeUser();
    const res = await request(app).put('/api/auth/profile').set(bearer(token))
      .send({ fullName: 'New Name', role: 'admin', totalPoints: 9999, tokenVersion: 5 });
    assert.equal(res.status, 200);
    assert.equal(res.body.user.password, undefined);
    const user = await User.findById(id);
    assert.deepEqual([user.fullName, user.role, user.totalPoints, user.tokenVersion], ['New Name', 'user', 0, 0]);
  });

  test('bad token, unknown address and broken JSON have the same error shape', async () => {
    const bad = await request(app).get('/api/auth/profile').set(bearer('nonsense'));
    const missing = await request(app).get('/api/nope');
    const broken = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{');
    assert.deepEqual([bad.status, missing.status, broken.status], [401, 404, 400]);
    for (const r of [bad, missing, broken]) {
      assert.deepEqual(Object.keys(r.body).sort(), ['code', 'message', 'ok']);
    }
  });

  test('only listed websites may call the API', async () => {
    const good = await request(app).get('/health').set('Origin', 'http://localhost:5173');
    const evil = await request(app).get('/health').set('Origin', 'https://evil.example');
    assert.equal(good.headers['access-control-allow-origin'], 'http://localhost:5173');
    assert.equal(evil.headers['access-control-allow-origin'], undefined);
  });
});

describe('rate limits', () => {
  test('repeated failed sign-ins are slowed down', async () => {
    process.env.TEST_RATE_LIMITS = 'on';
    try {
      const { email } = await makeUser();
      const codes = [];
      for (let i = 0; i < 11; i += 1) codes.push((await post('/api/auth/login', { email, password: 'wrong-pass' })).status);
      assert.deepEqual([...new Set(codes.slice(0, 10))], [401]);
      const last = await post('/api/auth/login', { email, password: 'wrong-pass' });
      assert.equal(last.status, 429);
      assert.equal(last.body.code, 'RATE_LIMITED');
    } finally {
      delete process.env.TEST_RATE_LIMITS;
    }
  });
});

describe('admin routes', () => {
  const routes = (id) => [
    ['get', '/admin/users'], ['patch', `/admin/verify-user/${id}`], ['delete', `/admin/user/${id}`],
    ['get', '/admin/community/reported-messages'], ['delete', `/admin/community/message/${id}`],
    ['get', '/admin/admin-users'], ['post', '/admin/admin-user'], ['delete', `/admin/admin-user/${id}`],
  ];

  test('normal users and visitors are refused on every admin route', async () => {
    const { token } = await makeUser();
    const victim = await makeUser();
    for (const [method, url] of routes(victim.id)) {
      assert.equal((await request(app)[method](url)).status, 401, `${method} ${url}`);
      assert.equal((await request(app)[method](url).set(bearer(token))).status, 403, `${method} ${url}`);
    }
    assert.ok(await User.exists({ _id: victim.id }));
  });

  test('admins cannot use super admin routes or delete other admins', async () => {
    const admin = await makeUser({ role: 'admin' });
    const boss = await makeUser({ role: 'super admin' });
    for (const [method, url] of routes(boss.id).slice(5)) {
      assert.equal((await request(app)[method](url).set(bearer(admin.token))).status, 403, `${method} ${url}`);
    }
    assert.equal((await request(app).delete(`/admin/user/${boss.id}`).set(bearer(admin.token))).status, 403);
    assert.equal((await request(app).delete(`/admin/admin-user/${boss.id}`).set(bearer(boss.token))).status, 403);
  });

  test('the user list is paged and leaves out health data', async () => {
    const admin = await makeUser({ role: 'admin' });
    await makeUser({ weightKg: 70, heightCm: 170 });
    const res = await request(app).get('/admin/users?limit=1').set(bearer(admin.token));
    assert.equal(res.status, 200);
    assert.equal(res.body.users.length, 1);
    assert.ok(res.body.pagination.total > 1);
    for (const field of ['weightKg', 'bmi', 'dob', 'profilePhoto', 'password']) assert.equal(field in res.body.users[0], false);
  });

  test('deleting a user removes their records but keeps group messages', async () => {
    const admin = await makeUser({ role: 'admin' });
    const gone = await makeUser();
    await AssessmentResult.create({ userId: gone.id, assessmentId: gone.id, assessmentName: 'PHQ-9', totalScore: 3 });
    await Message.create({ sender: gone.id, content: 'bye', groupName: 'Fit Focus' });
    assert.equal((await request(app).delete(`/admin/user/${gone.id}`).set(bearer(admin.token))).status, 200);
    assert.equal(await AssessmentResult.countDocuments({ userId: gone.id }), 0);
    const list = await request(app).get('/api/messages?groupName=Fit%20Focus').set(bearer(admin.token));
    assert.equal(list.body.messages.at(-1).sender, 'Deleted user');
    assert.equal((await request(app).get('/api/auth/profile').set(bearer(gone.token))).status, 401);
  });
});
