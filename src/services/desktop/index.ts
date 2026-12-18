/**
 * Desktop (Tauri) integration layer.
 *
 * The ONLY place in the frontend allowed to import `@tauri-apps/api`.
 * Every desktop capability (commands, events, window management, file system)
 * must be wrapped in a typed function here, so that:
 *   - the web build can fall back to a non-desktop implementation, and
 *   - feature code never depends directly on Tauri internals.
 */

import { invoke } from "@tauri-apps/api/core";

// ---------------------------------------------------------------------------
// Environment
// ---------------------------------------------------------------------------

/**
 * `true` when running inside the Tauri desktop shell. Feature code checks
 * this before calling desktop commands so the web build can fall back to
 * `services/storage` instead of throwing.
 */
export function isDesktop(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean((window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__)
  );
}

// ---------------------------------------------------------------------------
// Types (mirror src-tauri/src/auth.rs)
// ---------------------------------------------------------------------------

/** Signed-in Google profile. */
export interface GoogleUser {
  sub: string;
  email: string;
  name: string;
  picture: string | null;
}

// ---------------------------------------------------------------------------
// Auth commands
// ---------------------------------------------------------------------------

/**
 * Opens the system browser for Google sign-in (PKCE loopback flow) and
 * resolves with the signed-in profile once the round-trip completes.
 */
export function googleLogin(): Promise<GoogleUser> {
  return invoke<GoogleUser>("google_login");
}

/** Clears the backend session. */
export function googleLogout(): Promise<void> {
  return invoke<void>("google_logout");
}

/** Returns the signed-in profile, or `null` when signed out. */
export function getSession(): Promise<GoogleUser | null> {
  return invoke<GoogleUser | null>("get_session");
}

// ---------------------------------------------------------------------------
// Database commands
// ---------------------------------------------------------------------------

/** Ensures the schema exists and round-trips a query against Turso. */
export function dbPing(): Promise<string> {
  return invoke<string>("db_ping");
}

// ---------------------------------------------------------------------------
// Records (module data)
// ---------------------------------------------------------------------------

/** A row of the `records` table — mirrors `database::DataRecord`. */
export interface DataRecord {
  id: string;
  userId: string;
  domain: string;
  data: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

/** Lists a module's records, newest first. */
export function dataList(userId: string, domain: string): Promise<DataRecord[]> {
  return invoke<DataRecord[]>("data_list", { userId, domain });
}

/** Creates a record and returns the stored row. */
export function dataCreate(
  userId: string,
  domain: string,
  data: Record<string, unknown>,
): Promise<DataRecord> {
  return invoke<DataRecord>("data_create", { userId, domain, data });
}

/** Replaces a record's payload and returns the stored row. */
export function dataUpdate(
  id: string,
  data: Record<string, unknown>,
): Promise<DataRecord> {
  return invoke<DataRecord>("data_update", { id, data });
}

/** Deletes a record. */
export function dataDelete(id: string): Promise<void> {
  return invoke<void>("data_delete", { id });
}

/** Deletes every record of a user (optionally only one domain). */
export function dataClear(userId: string, domain?: string): Promise<void> {
  return invoke<void>("data_clear", { userId, domain: domain ?? null });
}

// ---------------------------------------------------------------------------
// Settings (preferences key/value)
// ---------------------------------------------------------------------------

/** Returns the user's stored preferences as `[key, value]` pairs. */
export function settingsGet(userId: string): Promise<[string, string][]> {
  return invoke<[string, string][]>("settings_get", { userId });
}

/** Stores one preference (upsert). */
export function settingsSet(userId: string, key: string, value: string): Promise<void> {
  return invoke<void>("settings_set", { userId, key, value });
}

// ---------------------------------------------------------------------------
// Windows Hello (fingerprint / PIN / face)
// ---------------------------------------------------------------------------

/** `true` when Windows Hello is configured and usable on this machine. */
export function windowsHelloAvailable(): Promise<boolean> {
  return invoke<boolean>("windows_hello_available");
}

/**
 * Shows the Windows Hello prompt. Resolves `true` only when Windows
 * verified the user — KIVO never touches biometric data itself.
 */
export function windowsHelloVerify(reason: string): Promise<boolean> {
  return invoke<boolean>("windows_hello_verify", { reason });
}

// ---------------------------------------------------------------------------
// General
// ---------------------------------------------------------------------------

/** IPC handshake — resolves with `"ok"`. */
export function healthCheck(): Promise<string> {
  return invoke<string>("health_check");
}
