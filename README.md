# KIVO

**KIVO** is a productivity workspace built as a Windows desktop application, with an architecture that also supports a future web deployment. Records (tasks, notes, projects, goals, events, notifications, focus sessions) and user preferences are persisted through a Turso database tied to the signed-in Google account — there is no separate backup system, the online database *is* the source of truth.

> Developed by **Musab Dawood**.

> This repository contains the **development workspace**: project structure, configuration, tooling, documentation, the React frontend (18 screens) and the Rust backend (Google sign-in, Turso persistence, Windows Hello, signed auto-updates).

---

## Screenshots

| | |
| --- | --- |
| ![Welcome](docs/screenshots/01_welcome.png) | ![Dashboard](docs/screenshots/07_dashboard.png) |
| ![Project plan](docs/screenshots/19_projects_plan.png) | ![Security Center](docs/screenshots/15_security.png) |

---

## Technology stack

| Layer | Technology |
| --- | --- |
| UI framework | React 19 + TypeScript (strict) |
| Build tool | Vite |
| Styling | Tailwind CSS v4 |
| Animation | Framer Motion |
| Icons | Lucide React |
| Routing | React Router |
| Desktop shell | Tauri 2 (Rust, MSVC stable toolchain) |
| Database | Turso (libsql over HTTP) — remote SQLite, schema created on startup |
| Package manager | npm |

---

## Prerequisites

| Requirement | Notes |
| --- | --- |
| **Node.js ≥ 20** + npm | Verified with Node 26 / npm 11 |
| **Rust stable (MSVC)** | `rustup default stable-x86_64-pc-windows-msvc` |
| **Visual Studio C++ Build Tools** | VS 2022/2026 with the *Desktop development with C++* workload |
| **Windows SDK** | Installed with the C++ workload |
| **WebView2** | Preinstalled on Windows 10/11 (Tauri requirement) |
| **VS Code** | Optional; `.vscode/extensions.json` recommends Rust Analyzer and Tailwind IntelliSense |

Verify your toolchain:

```powershell
node --version
npm --version
cargo --version
rustup show
```

---

## Installation

```powershell
# 1. Install JavaScript dependencies
npm install

# 2. (First time only) generate application icons
npm run icons
# ...or from your own 1024px source image: npx tauri icon path\to\source.png
```

The Rust dependencies compile automatically the first time you run `npm run tauri dev`.

---

## Development commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite dev server only (browser) at <http://localhost:5173> |
| `npm run typecheck` | TypeScript type checking (`tsc --noEmit`) |
| `npm run build` | Type-check + production bundle into `dist/` |
| `npm run preview` | Preview the production bundle locally |
| `npm run tauri dev` | Start the **desktop app** (Vite dev server + Rust, hot reload) |
| `npm run tauri:build` | Production desktop installer (MSI / NSIS) into `src-tauri/target/release/bundle/` |

> `npm run tauri` is a passthrough: `npm run tauri dev`, `npm run tauri build`, `npm run tauri icon`, ...

---

## Verification scripts

Playwright-driven checks against the dev server — each must pass before a release:

| Command | What it proves |
| --- | --- |
| `npm run check:overflow` | No page-level scrolling on any of the 18 routes at 4 window sizes |
| `npm run check:shortcuts` | Global shortcuts (Ctrl+K/N/,/L/B) and the command palette |
| `npm run check:security` | Protection settings, App-lock setup, PIN unlock, no-lock flow |
| `npm run check:plan` | Project plan ticks drive progress and persist across reloads |
| `npm run screenshot` | Regenerates the captures in `screenshots/` |

---

## Releases & auto-updates

One command produces the signed installers plus the `latest.json` the in-app
updater checks:

```powershell
npm run release -- 0.1.2 "What changed"
```

Installed apps check GitHub Releases a few seconds after launch and offer
**Update now → Restart** (signature-verified, never forced). Full procedure
and key-handling rules: [`docs/RELEASING.md`](docs/RELEASING.md).

---

## Production build

```powershell
# Web bundle only
npm run build

# Desktop application (type-check, Vite build, Rust release build, bundling)
npm run tauri build
```

---

## Folder structure

```
KIVO/
├── public/                  Static files copied verbatim into dist/
│   ├── assets/
│   └── icons/
├── src/                     React frontend
│   ├── app/                 App root, router, providers
│   ├── assets/              images / icons / fonts imported by the bundler
│   ├── components/
│   │   ├── ui/              primitives (buttons, inputs, cards)
│   │   ├── common/          cross-view components
│   │   ├── navigation/      sidebar, top bar, command palette
│   │   └── feedback/        toasts, dialogs, loaders
│   ├── layouts/             route layouts (chrome shared by all views)
│   ├── views/               one folder per feature area
│   ├── hooks/               reusable React hooks
│   ├── services/
│   │   ├── api/             HTTP layer (web build)
│   │   ├── desktop/         the ONLY place allowed to import @tauri-apps/api
│   │   └── storage/         localStorage / IndexedDB (web build)
│   ├── store/               client state
│   ├── types/               frontend-only types
│   ├── utils/               pure helper functions
│   ├── styles/              globals.css / theme.css / animations.css
│   └── main.tsx             entry point
├── src-tauri/               Rust desktop backend
│   ├── capabilities/        Tauri 2 permission sets (least privilege)
│   ├── icons/               application icons
│   ├── src/
│   │   ├── commands/        frontend → backend entry points (IPC)
│   │   ├── services/        business logic
│   │   ├── database/        Turso (libsql over HTTP) integration
│   │   ├── models/          data structures
│   │   ├── events/          backend → frontend events
│   │   ├── platform/        Windows-specific integration
│   │   ├── state/           shared backend state
│   │   ├── errors/          centralized error handling
│   │   ├── lib.rs           module map + Tauri builder
│   │   └── main.rs          binary entry point
│   ├── Cargo.toml
│   ├── build.rs
│   └── tauri.conf.json
├── shared/                  Framework-agnostic code reused by any client
│   ├── types/
│   └── constants/
├── scripts/                 Verification, screenshot & release tooling
├── docs/                    architecture, setup & release documentation
├── index.html
├── vite.config.ts
├── tsconfig.json
└── package.json
```

---

## Frontend / backend separation

- **React never talks to SQLite or Windows APIs directly.** It calls typed functions in `src/services`, which forward to Tauri commands (`invoke`) in `src-tauri/src/commands`.
- **Rust owns persistence and OS integration.** The database lives in `src-tauri/src/database`; Windows-specific code lives in `src-tauri/src/platform`.
- **Desktop-only code is quarantined** in `src/services/desktop`. The web build never imports it, so the same React app can be deployed to a browser later (using `services/api` + `services/storage` instead).
- **`shared/`** holds types and constants consumed by every client. Rust mirrors them in `src-tauri/src/models`.

See [`docs/architecture/README.md`](docs/architecture/README.md) for the full communication diagram.

---

## Notes for future developers

1. **Never import `@tauri-apps/api` outside `src/services/desktop`.** Wrap every Tauri capability in a typed function there.
2. **Register new commands in two places:** the Rust function in `src-tauri/src/commands/` and `tauri::generate_handler![...]` in `lib.rs`.
3. **Add capabilities deliberately.** `src-tauri/capabilities/default.json` starts from `core:default` and adds only what is used (`updater`, `process`). Every new permission must be justified — least privilege.
4. **Keep `shared/types` free of React and Tauri imports** so both clients and the Rust side can consume it.
5. **The CSP is set in `tauri.conf.json`.** Loosen it only with a concrete reason.
6. **Design tokens** (colors, radii, fonts) belong in `src/styles/theme.css`, not inline in components.
7. **Feature views** live in `src/views/<feature>/` and are wired into `src/app/router.tsx` as they are built.
8. **Type checking runs before every build** (`npm run build` = `tsc --noEmit && vite build`); keep it green.
