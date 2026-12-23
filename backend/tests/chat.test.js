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
});
