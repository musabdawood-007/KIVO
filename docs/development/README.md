# KIVO — Development Guide

## Toolchain

| Tool | Version (verified) |
| --- | --- |
| Node.js | 26.5.0 |
| npm | 11.17.0 |
| Rust | 1.100.1 `stable-x86_64-pc-windows-msvc` |
| MSVC | Visual Studio 18 Community, C++ workload + Windows SDK |

### Rust toolchain

```powershell
rustup default stable-x86_64-pc-windows-msvc
rustup show
```

MSVC is located through `vswhere.exe` — no manual `cl.exe` configuration is required as long as the C++ workload is installed.

## Everyday workflow

```powershell
npm install          # once
npm run tauri dev    # desktop app with hot reload
```

In a second terminal:

```powershell
npm run typecheck    # strict TypeScript check
npm run build        # production web bundle
```

## Code style & conventions

- **TypeScript:** `strict` mode, `noUnusedLocals`, `noUnusedParameters`. Type-check before committing (`npm run typecheck`).
- **Imports:** absolute aliases only — `@/components`, `@/views`, `@shared/types`. No deep relative climbing (`../../../..`).
- **React:** function components, named exports for views/components, `App.tsx`-level providers in `src/app/providers`.
- **Styling:** Tailwind utility classes; design tokens in `src/styles/theme.css`. No hard-coded hex colors in components.
- **Animation:** Framer Motion for component/transition animation; `src/styles/animations.css` only for pure-CSS loops (spinners).
- **Rust:** `cargo fmt` and `cargo clippy` before committing (`cd src-tauri && cargo fmt && cargo clippy -- -D warnings`).
- **Rust errors:** return `Result<_, KivoError>` from commands; never `panic!` in command paths.

## Project rules (summary)

1. No feature code outside `views/` and `services/`.
2. No `@tauri-apps/api` imports outside `src/services/desktop`.
3. No SQL outside `src-tauri/src/database` + `services`.
4. No new Tauri permissions without a documented need.
5. No fake/sample data committed to the repository.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `error: linking with cl.exe failed` | Install the VS C++ workload and Windows SDK, then open a new terminal |
| Port 5173 already in use | Stop the other dev server (`strictPort: true` intentionally fails instead of switching ports) |
| Blank desktop window during `tauri dev` | Check the terminal running Vite — the frontend must be reachable at `http://localhost:5173` |
| `tsc` errors after adding a package | Ensure `@types/*` packages are installed as dev dependencies |
| Icon errors on `tauri build` | Regenerate with `npx tauri icon <1024px-source.png>` |
