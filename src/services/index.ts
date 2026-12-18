/**
 * Application services.
 *
 * - `api/`     HTTP calls (used by a future web deployment).
 * - `desktop/` Tauri-specific APIs (invoke, events, window). Desktop-only
 *              code must stay isolated here so the web build never imports it.
 * - `storage/` Browser-side persistence (localStorage, IndexedDB) used by the
 *              web build; the desktop build persists through SQLite instead.
 *
 * Feature code should always talk to these modules, never to `@tauri-apps/api`
 * directly.
 */
