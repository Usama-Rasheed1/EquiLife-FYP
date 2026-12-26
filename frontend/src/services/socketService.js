import { io } from 'socket.io-client';
import { API_URL } from '../lib/api';
import { getToken, onSessionChange } from '../lib/session';

/** One shared chat connection for the whole app. */
let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(API_URL, {
      // Read on every attempt, so a reconnect uses the current token.
      auth: (cb) => cb({ token: getToken() }),
      transports: ['websocket'],
      reconnectionDelay: 500,
      reconnectionDelayMax: 5000,
    });
    // The server closes connections when a session ends or its token is replaced.
    // Socket.IO does not reconnect by itself after that, so try once with the current token.
    socket.on('disconnect', (reason) => {
      if (reason === 'io server disconnect' && getToken()) setTimeout(() => socket?.connect(), 1000);
    });
  }
  return socket;
}

export function closeSocket() {
  socket?.disconnect();
  socket = null;
}

/** Sends an event and always resolves to the server's { ok, ... } reply. */
export async function ask(event, payload) {
  const current = getSocket();
  if (!current.connected) return { ok: false, error: 'You are offline. Reconnecting…' };
  try {
    return await current.timeout(10000).emitWithAck(event, payload);
  } catch {
    return { ok: false, error: 'The message did not reach the server. Please try again.' };
  }
}

onSessionChange(closeSocket);
