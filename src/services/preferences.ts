/**
 * User preferences — the engine behind Settings and Setup step 3.
 *
 * Preferences are persisted in two places:
 *   1. `localStorage` (`kivo.preferences`) — synchronous cache, applied
 *      before React renders so there is no theme flash, and used by the
 *      web build where Tauri is unavailable.
 *   2. Turso (`settings` table, key `preferences`) — source of truth that
 *      follows the signed-in Google account across machines/installs.
 *
 * The DOM contract (consumed by `src/styles/theme.css`):
 *   <html data-theme="light|dark" data-accent="blue|cream|coral|jade">
 */

import { isDesktop, settingsGet, settingsSet } from "@/services/desktop";
import { currentUserId } from "@/services/data";
import { DEFAULT_PREFERENCES, type Preferences } from "@shared/types";

const STORAGE_KEY = "kivo.preferences";
const DB_KEY = "preferences";

/** Object-valued preference slices merged one level deep. */
const NESTED_KEYS = ["quietHours", "focus", "modules"] as const;

let cache: Preferences = DEFAULT_PREFERENCES;
const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let dbLoaded = false;

// ---------------------------------------------------------------------------
// Theme application
// ---------------------------------------------------------------------------

/** Writes `data-theme` / `data-accent` onto `<html>` (see theme.css). */
export function applyAppearance(prefs: Preferences): void {
  const root = document.documentElement;
  const prefersLight =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: light)").matches;

  const theme =
    prefs.theme === "system" ? (prefersLight ? "light" : "dark") : prefs.theme;

  root.setAttribute("data-theme", theme);
  root.setAttribute("data-accent", prefs.accent);
}

function notify(): void {
  listeners.forEach((listener) => listener());
}

function persist(prefs: Preferences): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Storage unavailable — non-fatal.
  }

  if (!isDesktop()) return;

  // Debounced so dragging an accent swatch doesn't spam Turso.
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void syncToDb(prefs);
  }, 400);
}

async function syncToDb(prefs: Preferences): Promise<void> {
  try {
    await settingsSet(currentUserId(), DB_KEY, JSON.stringify(prefs));
  } catch (err) {
    console.warn("[kivo] preferences sync failed", err);
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Synchronous read of the cached preferences (never hits the network). */
export function getPreferences(): Preferences {
  return cache;
}

/** Subscribes to preference changes; returns the unsubscribe function. */
export function subscribePreferences(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function merge(base: Preferences, patch: Partial<Preferences>): Preferences {
  const next: Preferences = { ...base, ...patch };

  for (const key of NESTED_KEYS) {
    const current = base[key] as unknown;
    const incoming = patch[key] as unknown;
    if (
      current &&
      incoming &&
      typeof current === "object" &&
      typeof incoming === "object" &&
      !Array.isArray(current) &&
      !Array.isArray(incoming)
    ) {
      (next as unknown as Record<string, unknown>)[key] = {
        ...(current as object),
        ...(incoming as object),
      };
    }
  }

  return next;
}

/**
 * Merges a patch into the preferences, repaints the theme and persists
 * (localStorage immediately, Turso debounced).
 */
export function setPreferences(patch: Partial<Preferences>): Preferences {
  cache = merge(cache, patch);
  applyAppearance(cache);
  persist(cache);
  notify();
  return cache;
}

/** Replaces the preferences wholesale (used after loading from the DB). */
export function replacePreferences(prefs: Preferences): void {
  cache = merge(DEFAULT_PREFERENCES, prefs);
  applyAppearance(cache);
  persist(cache);
  notify();
}

/**
 * Loads preferences from Turso and merges them over the local cache.
 * Never throws — a network failure keeps whatever is cached locally.
 */
export async function loadPreferencesFromDb(): Promise<void> {
  if (!isDesktop() || dbLoaded) return;
  dbLoaded = true;

  try {
    const pairs = await settingsGet(currentUserId());
    const raw = pairs.find(([key]) => key === DB_KEY)?.[1];
    if (!raw) return;

    const parsed = JSON.parse(raw) as Partial<Preferences>;
    const local = localStorage.getItem(STORAGE_KEY);
    const cached = local ? (JSON.parse(local) as Preferences) : DEFAULT_PREFERENCES;

    // The DB copy is authoritative for a signed-in account; keep nested
    // local values for keys the stored copy predates.
    cache = merge(merge(DEFAULT_PREFERENCES, cached), parsed);
    applyAppearance(cache);
    notify();
  } catch (err) {
    console.warn("[kivo] preferences load failed", err);
  }
}

/**
 * Bootstraps preferences before the first render: reads the local cache,
 * paints the theme, and keeps `data-theme` in sync with the OS when the
 * user chose "System". Call once from `main.tsx`.
 */
export function initPreferences(): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) cache = merge(DEFAULT_PREFERENCES, JSON.parse(raw) as Preferences);
  } catch {
    cache = DEFAULT_PREFERENCES;
  }

  applyAppearance(cache);

  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    const query = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => {
      if (cache.theme === "system") {
        applyAppearance(cache);
        notify();
      }
    };
    // Safari < 14 uses addListener; modern WebView2 uses addEventListener.
    if (typeof query.addEventListener === "function") {
      query.addEventListener("change", onChange);
    } else {
      query.addListener(onChange);
    }
  }
}
