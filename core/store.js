// localStorage can throw (private mode, file://), so every read and write is guarded here once.
const PREFIX = 'mathworlds.';

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage is optional: the game still works without remembering.
  }
}
