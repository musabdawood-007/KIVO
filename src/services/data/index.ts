/**
 * Data access for every module (tasks, notes, projects, goals, events, ...).
 *
 * Desktop build  → Tauri commands → Turso (`services/desktop`).
 * Web build      → localStorage (`kivo.data.<domain>`), so the React app can
 *                  run in a plain browser during development and testing.
 *
 * Views never call this directly for reactive reads — they go through
 * `src/store/dataStore`, which owns caching, optimistic updates and
 * subscription. This module is the persistence primitive.
 */

import {
  dataClear,
  dataCreate,
  dataDelete,
  dataList,
  dataUpdate,
  isDesktop,
} from "@/services/desktop";
import { loadSession } from "@/services/session";
import type { DataRecord } from "@shared/types";

const LOCAL_PREFIX = "kivo.data.";

/** Id the records are scoped to: the signed-in Google id, else `"local"`. */
export function currentUserId(): string {
  return loadSession()?.sub ?? "local";
}

// ---------------------------------------------------------------------------
// localStorage adapter (web build / offline fallback)
// ---------------------------------------------------------------------------

function localKey(domain: string): string {
  return `${LOCAL_PREFIX}${domain}`;
}

function readLocal(domain: string): DataRecord[] {
  try {
    const raw = localStorage.getItem(localKey(domain));
    return raw ? (JSON.parse(raw) as DataRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocal(domain: string, rows: DataRecord[]): void {
  try {
    localStorage.setItem(localKey(domain), JSON.stringify(rows));
  } catch {
    // Storage unavailable — non-fatal.
  }
}

function localCreateId(): string {
  return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 34)}`;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Lists every record of `domain`, newest first. */
export async function listItems(domain: string): Promise<DataRecord[]> {
  if (isDesktop()) {
    return dataList(currentUserId(), domain);
  }
  return readLocal(domain);
}

/** Creates a record and returns the stored row. */
export async function createItem(
  domain: string,
  data: Record<string, unknown>,
): Promise<DataRecord> {
  if (isDesktop()) {
    return dataCreate(currentUserId(), domain, data);
  }

  const now = new Date().toISOString();
  const record: DataRecord = {
    id: localCreateId(),
    userId: currentUserId(),
    domain,
    data,
    createdAt: now,
    updatedAt: now,
  };
  writeLocal(domain, [record, ...readLocal(domain)]);
  return record;
}

/** Replaces a record's payload and returns the stored row. */
export async function updateItem(
  domain: string,
  id: string,
  data: Record<string, unknown>,
): Promise<DataRecord> {
  if (isDesktop()) {
    return dataUpdate(id, data);
  }

  const rows = readLocal(domain);
  const index = rows.findIndex((row) => row.id === id);
  if (index === -1) throw new Error("Record not found");

  const updated: DataRecord = {
    ...rows[index],
    data,
    updatedAt: new Date().toISOString(),
  };
  rows[index] = updated;
  writeLocal(domain, rows);
  return updated;
}

/** Deletes a record. */
export async function removeItem(domain: string, id: string): Promise<void> {
  if (isDesktop()) {
    await dataDelete(id);
    return;
  }
  writeLocal(
    domain,
    readLocal(domain).filter((row) => row.id !== id),
  );
}

/** Deletes records — one domain, or everything for this user. */
export async function clearItems(domain?: string): Promise<void> {
  if (isDesktop()) {
    await dataClear(currentUserId(), domain);
    return;
  }

  if (domain) {
    writeLocal(domain, []);
    return;
  }
  try {
    const stale: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith(LOCAL_PREFIX)) stale.push(key);
    }
    stale.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Ignore.
  }
}
