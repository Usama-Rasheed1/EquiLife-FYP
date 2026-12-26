/** The signed-in session. Everything stored in the browser is cleared together. */
const TOKEN_KEY = 'authToken';
const USER_KEYS = ['equilife_user_v1', 'activeGoals', 'archivedGoals', 'assessmentScores', 'fitnessMetrics'];
const listeners = new Set();

export const getToken = () => localStorage.getItem(TOKEN_KEY);

const clearUserData = () => USER_KEYS.forEach((key) => localStorage.removeItem(key));

/** Starts a session for a person who just signed in. */
export function startSession(token) {
  clearUserData();
  listeners.forEach((fn) => fn());
  localStorage.setItem(TOKEN_KEY, token);
}

/** Swaps the token of the current person, for example after a password change. */
export const replaceToken = (token) => localStorage.setItem(TOKEN_KEY, token);

export function endSession() {
  localStorage.removeItem(TOKEN_KEY);
  clearUserData();
  listeners.forEach((fn) => fn());
}

/** Runs `fn` whenever the signed-in person changes. Returns an unsubscribe function. */
export function onSessionChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
