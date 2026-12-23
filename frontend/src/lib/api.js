import { endSession, getToken } from './session';

export const API_URL = (import.meta.env.VITE_BACKEND_BASE_URL || 'http://localhost:5001').replace(/\/$/, '');

/** An API failure with a message that can be shown to the person using the app. */
export class ApiError extends Error {
  constructor(message, { status = 0, code = 'NETWORK_ERROR', data = {} } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

async function request(method, path, { body, query, signal } = {}) {
  const url = new URL(API_URL + path);
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
  });
  const token = getToken();

  let res;
  try {
    res = await fetch(url, {
      method,
      signal,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Could not reach EquiLife. Check your connection and try again.');
  }

  const data = await res.json().catch(() => ({}));
  if (res.ok) return data;

  // The session ended on the server. Only act if it is still the current one.
  if (res.status === 401 && token && token === getToken() && data.code !== 'INVALID_CREDENTIALS') {
    endSession();
    if (window.location.pathname !== '/signin') window.location.assign('/signin?ended=1');
  }
  throw new ApiError(data.message || 'Something went wrong. Please try again.', {
    status: res.status,
    code: data.code,
    data,
  });
}

export const api = {
  get: (path, query, options) => request('GET', path, { query, ...options }),
  post: (path, body = {}) => request('POST', path, { body }),
  put: (path, body = {}) => request('PUT', path, { body }),
  patch: (path, body = {}) => request('PATCH', path, { body }),
  delete: (path) => request('DELETE', path),
};
