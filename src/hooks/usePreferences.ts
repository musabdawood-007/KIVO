import { useEffect, useState, useSyncExternalStore } from "react";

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
  loaded: boolean;
} {
  const prefs = useSyncExternalStore(
    subscribePreferences,
    getPreferences,
    getPreferences,
  );
  const [loaded, setLoaded] = useState(false);

  // Pull the account's stored preferences once the session is known.
  useEffect(() => {
    let cancelled = false;
    void loadPreferencesFromDb().then(() => {
      if (!cancelled) setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return { prefs, set: setPreferences, loaded };
}
