/**
 * Frontend session cache.
 *
 * Holds the signed-in Google profile in `localStorage` so views (setup
 * completion, sidebar, unlock) can read it synchronously — including in the
 * web build where the Tauri commands are unavailable. The authoritative
 * session lives in the Rust backend (`get_session`); this is a mirror.
 */

import type { GoogleUser } from "@/services/desktop";

const STORAGE_KEY = "kivo.session";

/** Persists the signed-in profile after a successful Google sign-in. */
export function saveSession(user: GoogleUser): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  } catch {
    // Storage unavailable (private mode / quota) — non-fatal.
  }
}

/** Returns the cached profile, or `null` when signed out. */
export function loadSession(): GoogleUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as GoogleUser) : null;
  } catch {
    return null;
  }
}

/** Clears the cached profile (sign out). */
export function clearSession(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore.
  }
}

/**
 * Wipes every cached KIVO key (`kivo.*`) so a new account starts with a
 * clean, fresh workspace state. Call before saving the new session.
 */
export function clearAllKivoData(): void {
  try {
    const stale: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith("kivo.")) stale.push(key);
    }
    stale.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Storage unavailable — nothing to clear.
  }
}
