/**
 * Client-side data store.
 *
 * One cache per domain (`tasks`, `notes`, `projects`, ...) shared by every
 * view, backed by `services/data` (Turso on desktop, localStorage on web).
 *
 * - Views read through `useItems(domain)` — reactive via `useSyncExternalStore`.
 * - Writes go through the actions below: they persist first (source of
 *   truth), then update the cache, so the UI can never show data the DB
 *   rejected.
 * - A failed load keeps the error on the domain so views can offer a retry
 *   instead of silently rendering an empty workspace.
 */

import {
  clearItems,
  createItem as persistCreate,
  listItems,
  removeItem as persistRemove,
  updateItem as persistUpdate,
} from "@/services/data";
import type { DataRecord } from "@shared/types";

interface DomainState {
  items: DataRecord[];
  loaded: boolean;
  loading: boolean;
  error: string | null;
}

interface StoreState {
  version: number;
  domains: { [domain: string]: DomainState };
}

const EMPTY: DomainState = {
  items: [],
  loaded: false,
  loading: false,
  error: null,
};

let state: StoreState = { version: 0, domains: {} };
const listeners = new Set<() => void>();

function emit(): void {
  state = { version: state.version + 1, domains: { ...state.domains } };
  listeners.forEach((listener) => listener());
}

function setDomain(domain: string, patch: Partial<DomainState>): void {
  state.domains[domain] = { ...state.domains[domain] ?? EMPTY, ...patch };
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): StoreState {
  return state;
}

function getServerSnapshot(): StoreState {
  return state;
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

/** Fetches a domain if it was never loaded (idempotent, concurrent-safe). */
export async function ensureLoaded(domain: string): Promise<void> {
  const current = state.domains[domain] ?? EMPTY;
  if (current.loaded || current.loading) return;

  setDomain(domain, { loading: true, error: null });
  try {
    const items = await listItems(domain);
    setDomain(domain, { items, loaded: true, loading: false, error: null });
  } catch (err) {
    setDomain(domain, {
      loading: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

/** Refetches a domain from the DB. */
export async function reload(domain: string): Promise<void> {
  setDomain(domain, { loading: true, error: null });
  try {
    const items = await listItems(domain);
    setDomain(domain, { items, loaded: true, loading: false, error: null });
  } catch (err) {
    setDomain(domain, {
      loading: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

/** Persists a new record and prepends it to the cache. */
export async function createItem(
  domain: string,
  data: Record<string, unknown>,
): Promise<DataRecord> {
  const record = await persistCreate(domain, data);
  const items = state.domains[domain]?.items ?? [];
  setDomain(domain, { items: [record, ...items], loaded: true, error: null });
  return record;
}

/** Persists an edited record and swaps it in the cache. */
export async function updateItem(
  domain: string,
  id: string,
  data: Record<string, unknown>,
): Promise<DataRecord> {
  const record = await persistUpdate(domain, id, data);
  const items = state.domains[domain]?.items ?? [];
  setDomain(domain, {
    items: items.map((item) => (item.id === id ? record : item)),
    error: null,
  });
  return record;
}

/** Persists a deletion and drops the record from the cache. */
export async function removeItem(domain: string, id: string): Promise<void> {
  await persistRemove(domain, id);
  const items = state.domains[domain]?.items ?? [];
  setDomain(domain, {
    items: items.filter((item) => item.id !== id),
    error: null,
  });
}

/** Drops cached data without hitting the DB (sign-out / new account). */
export function invalidateAll(): void {
  state = { version: state.version + 1, domains: {} };
  listeners.forEach((listener) => listener());
}

/** Deletes records in the DB and empties the cache (workspace reset). */
export async function clearDomain(domain?: string): Promise<void> {
  await clearItems(domain);
  if (domain) {
    setDomain(domain, { items: [], loaded: true, error: null });
  } else {
    invalidateAll();
  }
}

export const dataStore = {
  subscribe,
  getSnapshot,
  getServerSnapshot,
  ensureLoaded,
};
