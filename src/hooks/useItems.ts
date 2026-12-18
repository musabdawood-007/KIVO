import { useEffect, useMemo, useSyncExternalStore } from "react";

import {
  createItem,
  dataStore,
  ensureLoaded,
  reload,
  removeItem,
  updateItem,
} from "@/store/dataStore";
import type { DataRecord } from "@shared/types";

const NOT_LOADED = {
  items: [] as DataRecord[],
  loaded: false,
  loading: true,
  error: null as string | null,
};

/**
 * Reactive view over one domain of records.
 *
 * ```tsx
 * const { items, loading, error, create, update, remove } = useItems<TaskData>("tasks");
 * ```
 *
 * The domain is fetched on first mount and kept in a shared cache, so
 * navigating between modules never refetches what is already loaded.
 */
export function useItems<T = { [key: string]: unknown }>(domain: string) {
  const snapshot = useSyncExternalStore(
    dataStore.subscribe,
    dataStore.getSnapshot,
    dataStore.getServerSnapshot,
  );

  useEffect(() => {
    void ensureLoaded(domain);
  }, [domain]);

  const state = snapshot.domains[domain] ?? NOT_LOADED;

  return useMemo(
    () => ({
      items: state.items as unknown as DataRecord<T>[],
      loading: state.loading && !state.loaded,
      loaded: state.loaded,
      error: state.error,
      reload: () => reload(domain),
      create: (data: T) => createItem(domain, data as Record<string, unknown>),
      update: (id: string, data: T) =>
        updateItem(domain, id, data as Record<string, unknown>),
      remove: (id: string) => removeItem(domain, id),
    }),
    [domain, state],
  );
}
