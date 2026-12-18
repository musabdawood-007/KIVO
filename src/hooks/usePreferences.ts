import { useEffect, useSyncExternalStore } from "react";

import {
  getPreferences,
  loadPreferencesFromDb,
  setPreferences,
  subscribePreferences,
} from "@/services/preferences";
import type { Preferences } from "@shared/types";

/**
 * Reactive preferences (theme, accent, focus, ...).
 *
 * `set` merges a patch, repaints `<html data-theme/data-accent>` and
 * persists to localStorage immediately + Turso (debounced).
 */
export function usePreferences(): {
  prefs: Preferences;
  set: (patch: Partial<Preferences>) => void;
} {
  const prefs = useSyncExternalStore(
    subscribePreferences,
    getPreferences,
    getPreferences,
  );

  // Pull the account's stored preferences once the session is known.
  useEffect(() => {
    void loadPreferencesFromDb();
  }, []);

  return { prefs, set: setPreferences };
}
