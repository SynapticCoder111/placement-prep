/**
 * Small helpers around the JWT/user values persisted in localStorage.
 */

export const TOKEN_KEY = "token";
export const USER_KEY = "user";

export function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY)) || null;
  } catch {
    return null;
  }
}

export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user ?? {}));
}

export function saveStoredUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user ?? {}));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
