const { Server } = require('socket.io');
const { allowedOrigins } = require('./config/env');
const AppError = require('./utils/AppError');
const { chat } = require('./validation/schemas');
const { authenticate } = require('./services/sessionService');
const { postMessage } = require('./services/chatService');
const { setIo, userRoom } = require('./services/realtime');

const SESSION_CHECK_MS = 60 * 1000;

/** Allows `max` events per `windowMs`, counted per connection. */
const createLimiter = (max, windowMs) => {
  let times = [];
  return () => {
    const now = Date.now();
    times = times.filter((t) => now - t < windowMs);
    if (times.length >= max) return false;
    times.push(now);
    return true;
  };
};

/**
 * Wraps an event so that it validates its payload, never crashes the server
 * and always answers the caller with { ok } if they asked for a reply.
 */
const handler = (schema, limiter, fn) => async (payload, ack) => {
  const reply = typeof ack === 'function' ? ack : () => {};
  try {
    if (!limiter()) throw new AppError(429, 'RATE_LIMITED', 'You are going too fast. Please wait a moment.');
    const parsed = schema.safeParse(payload ?? {});
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', parsed.error.issues[0].message);
    reply({ ok: true, ...((await fn(parsed.data)) || {}) });
  } catch (err) {
    if (!(err instanceof AppError)) console.error('[socket]', err);
    const known = err instanceof AppError;
    reply({ ok: false, code: known ? err.code : 'SERVER_ERROR', error: known ? err.message : 'Something went wrong. Please try again.' });
  }
};

const initializeSocket = (server) => {
  const isAllowed = (origin) => !origin || allowedOrigins().includes(origin);
  const io = new Server(server, {
    cors: { origin: (origin, cb) => cb(null, isAllowed(origin)), methods: ['GET', 'POST'] },
    // CORS does not apply to WebSockets, so other websites are refused here.
    allowRequest: (req, cb) => cb(null, isAllowed(req.headers.origin)),
    transports: ['websocket'],
    maxHttpBufferSize: 64 * 1024,
  });
  setIo(io);

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const { user, expiresAt } = await authenticate(token);
      socket.data = { userId: String(user._id), name: user.fullName || 'Anonymous', token, expiresAt };
      next();
    } catch (err) {
      const known = err instanceof AppError;
      const error = new Error(known ? err.message : 'Could not connect. Please try again.');
      error.data = { code: known ? err.code : 'SERVER_ERROR' };
      next(error);
    }
  });

  io.on('connection', (socket) => {
    const { userId, name, token, expiresAt } = socket.data;
    socket.join(userRoom(userId));

    // A connection can outlive its token, so end it on expiry and re-check now and then.
    const expiry = setTimeout(() => socket.disconnect(true), Math.max(0, expiresAt - Date.now()));
    const recheck = setInterval(() => {
      authenticate(token).catch((err) => {
        if (err instanceof AppError) socket.disconnect(true);
      });
    }, SESSION_CHECK_MS);

    const general = createLimiter(40, 10 * 1000);
    const sending = createLimiter(10, 10 * 1000);
    const requireMember = (groupName) => {
      if (!socket.rooms.has(groupName)) throw new AppError(403, 'NOT_IN_GROUP', 'Join the group first.');
    };

    // The user id and name always come from the token, never from the message.
    socket.on('joinGroup', handler(chat.group, general, async ({ groupName }) => {
      if (!socket.rooms.has(groupName)) {
        await socket.join(groupName);
        socket.to(groupName).emit('user_joined', { userId, sender: name });
      }
      socket.emit('joined_group', { groupName, userId });
      return { groupName, userId };
    }));

    socket.on('leaveGroup', handler(chat.group, general, async ({ groupName }) => {
      if (!socket.rooms.has(groupName)) return;
      await socket.leave(groupName);
      socket.to(groupName).emit('user_left', { userId });
    }));

    socket.on('sendMessage', handler(chat.send, sending, async ({ groupName, message, clientTempId }) => {
      requireMember(groupName);
      const saved = await postMessage({ userId, groupName, content: message });
      const data = { ...saved, clientTempId: clientTempId ?? null };
      io.to(groupName).emit('receive_message', data);
      return { message: data };
    }));

    const typing = (event) => handler(chat.group, general, ({ groupName }) => {
      requireMember(groupName);
      socket.to(groupName).emit(event, { groupName, userId, sender: name });
    });
    socket.on('startTyping', typing('user_typing'));
    socket.on('stopTyping', typing('user_stopped_typing'));

    socket.on('disconnect', () => {
      clearTimeout(expiry);
      clearInterval(recheck);
    });
  });

  return io;
};

module.exports = { initializeSocket };
