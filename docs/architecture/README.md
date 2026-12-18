# KIVO — Architecture

This document describes the intended architecture of KIVO: how React, Tauri, Rust and SQLite communicate, and which rules keep the web and desktop builds cleanly separated.

## 1. High-level overview

```
┌──────────────────────────────────────────────────────────────┐
│  React frontend (TypeScript, Vite, Tailwind)                 │
│                                                              │
│  views/ ──► components/ ──► hooks/ ──► store/                │
│      │                                                       │
│      └────────────► services/                                │
│                      ├── api/        (web build: HTTP)       │
│                      ├── storage/    (web build: browser)    │
│                      └── desktop/    (desktop build: Tauri)  │
└───────────────────────────┬──────────────────────────────────┘
                            │  typed invoke() / events
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  Tauri 2 IPC bridge (capabilities = least privilege)         │
└───────────────────────────┬──────────────────────────────────┘
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  Rust backend (src-tauri/src)                                │
│                                                              │
│  commands/ ──► services/ ──► database/ ──► SQLite            │
│       │              │                                        │
│       │              └──────► platform/  (Windows APIs)      │
│       └──► errors/ (all failures)      state/ (shared)       │
│       └──► events/ (backend → frontend pushes)               │
└──────────────────────────────────────────────────────────────┘
```

## 2. Communication paths

### Frontend → Backend (commands)

1. A view calls a typed function from `src/services/desktop/`.
2. That function wraps `invoke("command_name", { args })` from `@tauri-apps/api`.
3. Tauri dispatches to the matching `#[tauri::command]` in `src-tauri/src/commands/`.
4. The command validates input, delegates to `services/`, and returns `Result<T, KivoError>`.
5. Errors are serialized by Tauri and surfaced in the frontend as a typed rejection.

Commands are registered **once**, in `src-tauri/src/lib.rs`:

```rust
.invoke_handler(tauri::generate_handler![commands::health_check, /* ... */])
```

### Backend → Frontend (events)

Long-running or unsolicited updates (sync progress, background jobs) are pushed with `app_handle.emit(EVENT_NAME, payload)`. Event name constants live in `src-tauri/src/events/`; listeners are registered only through `src/services/desktop/`.

### Persistence

- **Desktop:** SQLite via `rusqlite`. The database file lives in the OS application data directory (e.g. `%APPDATA%/com.kivo.desktop/`). Connection handle is stored in `state::AppState`, queried by `database/`, orchestrated by `services/`.
- **Web (future):** `services/storage/` (IndexedDB/localStorage) and/or a remote API through `services/api/`.

No SQL ever crosses the IPC boundary — only typed, serializable models.

## 3. Shared code

`shared/` contains framework-agnostic TypeScript (`types/`, `constants/`) used by any client. The Rust equivalents live in `src-tauri/src/models/` and must be kept in sync (both sides use `serde`).

```
shared/types/Task.ts   ◄── mirror ──►  src-tauri/src/models/
```

## 4. Security model

- **Capability-based permissions (Tauri 2):** `src-tauri/capabilities/default.json` grants only `core:default` to the `main` window. New permissions (dialog, fs, shell, ...) are added per-need and scoped to specific windows.
- **CSP** is defined in `tauri.conf.json` (`app.security.csp`): `default-src 'self'`, explicit `connect-src` for the IPC socket.
- **Least privilege in Rust:** commands expose the smallest surface that satisfies the UI; services do the real work and are unit-testable without a running app.
- **Error hygiene:** `errors::KivoError` never leaks raw SQL or filesystem paths to the UI.

## 5. Build & run pipeline

| Command | Pipeline |
| --- | --- |
| `npm run dev` | Vite dev server → browser (no Tauri APIs) |
| `npm run tauri dev` | `beforeDevCommand` → Vite (port 5173) + `cargo run` with hot reload |
| `npm run build` | `tsc --noEmit` → `vite build` → `dist/` |
| `npm run tauri build` | frontend build → `cargo build --release` → MSI/NSIS bundle |

`vite.config.ts` sets `devUrl` alignment (port 5173, `strictPort`) and ignores `src-tauri/` in the file watcher.

## 6. Evolution roadmap (architecture only)

1. Define domain models in `shared/types` + `src-tauri/src/models`.
2. Add SQLite schema & migrations in `src-tauri/src/database`.
3. Implement services, then expose them as commands.
4. Build feature views and register them in `src/app/router.tsx`.
5. Add Tauri capabilities only when a feature genuinely needs them.
