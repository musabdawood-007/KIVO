/**
 * App lock — KIVO's own PIN gate (the "App lock" method in the Security
 * Center).
 *
 * The user sets the PIN up once; only a salted hash is persisted (with the
 * preferences, i.e. in the Turso `settings` row). The PIN itself is never
 * written to localStorage, the database or the network.
 */

const SALT = "kivo.app-lock.v1";

/** 32-bit FNV-1a over the string, seeded. */
function fnv1a(input: string, seed: number): number {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/** Two independent FNV-1a rounds → 16 hex chars. */
export function hashPin(pin: string): string {
  const base = `${SALT}:${pin}`;
  const a = fnv1a(base, 0x811c9dc5);
  const b = fnv1a(`${base}:${a.toString(16)}`, 0x9dc5811c);
  return (
    a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0")
  );
}

/** True when `pin` matches the stored hash (and a hash exists). */
export function verifyPin(pin: string, storedHash: string): boolean {
  if (!storedHash || pin.length < 4) return false;
  return hashPin(pin) === storedHash;
}

/** 4–8 digits — the accepted PIN format. */
export function isValidPin(pin: string): boolean {
  return /^\d{4,8}$/.test(pin);
}
