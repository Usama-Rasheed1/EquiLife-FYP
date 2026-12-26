const { test, before, after, afterEach, describe } = require('node:test');
const assert = require('node:assert/strict');
const { connect, disconnect, makeUser, bearer, startServer } = require('./helpers/setup');
const request = require('supertest');
const { io } = require('socket.io-client');
const Message = require('../models/Message');

const GROUP = 'The Lounge';
let server;
const sockets = [];

before(async () => {
  await connect();
  server = await startServer();
});
afterEach(() => sockets.splice(0).forEach((s) => s.disconnect()));
after(async () => {
  await server.close();
  await disconnect();
});

const open = (token) =>
  new Promise((resolve, reject) => {
    const socket = io(server.url, { auth: { token }, transports: ['websocket'], reconnection: false, forceNew: true });
    sockets.push(socket);
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', reject);
  });
const emit = (socket, event, payload) => socket.timeout(5000).emitWithAck(event, payload);
const next = (socket, event) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`no ${event} event`)), 5000);
    socket.once(event, (data) => { clearTimeout(timer); resolve(data); });
  });

/** Opens a socket for a user and joins the group. */
async function joined(person, groupName = GROUP) {
  const socket = await open(person.token);
  const ack = await emit(socket, 'joinGroup', { groupName, userId: person.id, sender: person.user.fullName });
  assert.equal(ack.ok, true);
  return socket;
}

describe('groups', () => {
  test('history holds only that group, oldest first', async () => {
    const a = await makeUser();
    await Message.create({ sender: a.id, content: 'one', groupName: 'Mind Matters' });
    await Message.create({ sender: a.id, content: 'two', groupName: 'Mind Matters' });
    await Message.create({ sender: a.id, content: 'elsewhere', groupName: 'Fit Focus' });
    const res = await request(server.url).get('/api/messages').query({ groupName: 'Mind Matters' }).set(bearer(a.token));
    assert.equal(res.status, 200);
    const list = res.body.messages ?? res.body;
    assert.deepEqual(list.map((m) => m.message), ['one', 'two']);
    assert.equal(list[0].senderId, a.id);
  });

  test('history needs a group name', async () => {
    const a = await makeUser();
    const res = await request(server.url).get('/api/messages').set(bearer(a.token));
    assert.equal(res.status, 400);
  });

  test('a message can be reported once per person', async () => {
    const a = await makeUser();
    const b = await makeUser();
    const msg = await Message.create({ sender: a.id, content: 'rude', groupName: GROUP });
    const url = `/api/messages/${msg._id}/report-abuse`;
    assert.equal((await request(server.url).post(url)).status, 401);
    const first = await request(server.url).post(url).set(bearer(b.token));
    assert.equal(first.status, 200);
    assert.equal(first.body.abuseCount, 1);
    const second = await request(server.url).post(url).set(bearer(b.token));
    assert.ok(second.status >= 400 && second.status < 500);
    assert.equal((await Message.findById(msg._id)).abuseCount, 1);
  });
});

describe('realtime chat', () => {
  test('a message reaches everyone in the group and is saved', async () => {
    const a = await makeUser();
    const b = await makeUser();
    const sa = await joined(a);
    const sb = await joined(b);
    const incoming = next(sb, 'receive_message');
    const ack = await emit(sa, 'sendMessage', {
      groupName: GROUP, message: 'hello there', senderId: a.id, sender: a.user.fullName, clientTempId: 't1',
    });
    assert.equal(ack.ok, true);
    assert.equal(ack.message.clientTempId, 't1');
    const got = await incoming;
    assert.equal(got.message, 'hello there');
    assert.equal(got.senderId, a.id);
    assert.equal(got.sender, a.user.fullName);
    assert.equal(await Message.countDocuments({ content: 'hello there' }), 1);
  });

  test('other groups do not receive it', async () => {
    const a = await makeUser();
    const b = await makeUser();
    const sa = await joined(a);
    const sb = await joined(b, 'Fit Focus');
    let leaked = false;
    sb.on('receive_message', () => { leaked = true; });
    await emit(sa, 'sendMessage', { groupName: GROUP, message: 'private to lounge', senderId: a.id });
    await new Promise((r) => setTimeout(r, 200));
    assert.equal(leaked, false);
  });

  test('typing is shown to others in the group', async () => {
    const a = await makeUser();
    const b = await makeUser();
    const sa = await joined(a);
    const sb = await joined(b);
    const typing = next(sb, 'user_typing');
    sa.emit('startTyping', { groupName: GROUP, userId: a.id, sender: a.user.fullName });
    assert.equal((await typing).sender, a.user.fullName);
  });

  test('an empty message is refused', async () => {
    const a = await makeUser();
    const sa = await joined(a);
    const ack = await emit(sa, 'sendMessage', { groupName: GROUP, message: '', senderId: a.id });
    assert.equal(ack.ok, false);
  });

  test('no token or a bad token cannot connect', async () => {
    await assert.rejects(open(undefined));
    await assert.rejects(open('nonsense'));
  });

  test('nobody can post as someone else', async () => {
    const a = await makeUser();
    const victim = await makeUser();
    const sa = await joined(a);
    const ack = await emit(sa, 'sendMessage', { groupName: GROUP, message: 'not me', senderId: victim.id, sender: 'Fake' });
    assert.equal(ack.message.senderId, a.id);
    assert.equal(ack.message.sender, a.user.fullName);
    const viaRest = await request(server.url).post('/api/messages').set(bearer(a.token))
      .send({ sender: victim.id, content: 'still me', groupName: GROUP });
    assert.equal(viaRest.body.message.senderId, a.id);
  });

  test('sending needs membership, a real group and a sane length', async () => {
    const a = await makeUser();
    const s = await open(a.token);
    assert.equal((await emit(s, 'sendMessage', { groupName: GROUP, message: 'hi' })).code, 'NOT_IN_GROUP');
    assert.equal((await emit(s, 'joinGroup', { groupName: 'user:someone' })).ok, false);
    await emit(s, 'joinGroup', { groupName: GROUP });
    assert.equal((await emit(s, 'sendMessage', { groupName: GROUP, message: 'x'.repeat(2001) })).ok, false);
  });

  test('broken payloads do not crash the server', async () => {
    const a = await makeUser();
    const s = await joined(a);
    for (const event of ['joinGroup', 'leaveGroup', 'sendMessage', 'startTyping']) {
      s.emit(event);
      s.emit(event, null);
      s.emit(event, 'text');
    }
    assert.equal((await emit(s, 'sendMessage', { groupName: GROUP, message: 'alive' })).ok, true);
  });

  test('flooding is limited', async () => {
    const a = await makeUser();
    const s = await joined(a);
    const acks = await Promise.all(Array.from({ length: 15 }, (_, i) => emit(s, 'sendMessage', { groupName: GROUP, message: `m${i}` })));
    assert.equal(acks.filter((x) => x.ok).length, 10);
    assert.equal(acks.at(-1).code, 'RATE_LIMITED');
  });

  test('changing the password closes open chats', async () => {
    const a = await makeUser();
    const s = await joined(a);
    const closed = next(s, 'disconnect');
    await request(server.url).post('/api/auth/change-password').set(bearer(a.token))
      .send({ currentPassword: a.password, newPassword: 'brand-new-1' });
    await closed;
  });
});

describe('history pages', () => {
  test('needs sign-in, returns the newest first page and walks back', async () => {
    assert.equal((await request(server.url).get('/api/messages?groupName=Fit%20Focus')).status, 401);
    const a = await makeUser();
    const groupName = 'Nutrition Corner';
    for (let i = 1; i <= 5; i += 1) await Message.create({ sender: a.id, content: `n${i}`, groupName });
    const get = (query) => request(server.url).get('/api/messages').query({ groupName, limit: 2, ...query }).set(bearer(a.token));
    const one = (await get({})).body;
    assert.deepEqual(one.messages.map((m) => m.message), ['n4', 'n5']);
    assert.equal(one.hasMore, true);
    assert.ok(one.avatars[a.id]);
    const two = (await get({ before: one.messages[0].id })).body;
    assert.deepEqual(two.messages.map((m) => m.message), ['n2', 'n3']);
    const three = (await get({ before: two.messages[0].id })).body;
    assert.deepEqual([three.messages.length, three.hasMore], [1, false]);
  });
});
