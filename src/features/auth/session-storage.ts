const key = 'collabspace.session';
const tokenPattern = /^[\x21-\x7e]+$/;

function storage(remember: boolean) {
  return remember ? window.localStorage : window.sessionStorage;
}

export function readSession() {
  for (const remember of [false, true]) {
    try {
      const token = storage(remember).getItem(key);
      if (token && tokenPattern.test(token)) return token;
    } catch {
      // Storage can be unavailable in private or restricted contexts.
    }
  }
  return null;
}

export function clearSession() {
  for (const remember of [false, true]) {
    try {
      storage(remember).removeItem(key);
    } catch {
      // Clearing the in-memory session still takes effect.
    }
  }
}

export function storeSession(token: string, remember: boolean) {
  clearSession();
  try {
    storage(remember).setItem(key, token);
  } catch {
    // The active session can still run in memory.
  }
}

export const sessionStorageKey = key;
