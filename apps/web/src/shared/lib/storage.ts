// All keys live in ./storageKeys.ts.
// Browser storage can be missing or throw (private windows, blocked site data), so every
// access is wrapped and the app must work without it.
type Area = 'local' | 'session';
const area = (a: Area): Storage => (a === 'local' ? window.localStorage : window.sessionStorage);

export function readStorage<T>(key: string, fallback: T, where: Area = 'local'): T {
  try {
    const raw = area(where).getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writeStorage(key: string, value: unknown, where: Area = 'local'): void {
  try {
    area(where).setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

export function removeStorage(key: string, where: Area = 'local'): void {
  try {
    area(where).removeItem(key);
  } catch {
    /* ignore */
  }
}
