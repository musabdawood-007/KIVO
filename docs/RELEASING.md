# Releasing KIVO

How every update goes out, and how installed apps receive it.

## How updates reach users

The desktop app checks GitHub Releases **4 seconds after launch** for a
signed `latest.json` (see `src/services/updater.ts`). When a newer version
exists, the **Update available** dialog appears: *Update now* downloads and
signature-verifies the installer, then asks for a **Restart**. Nothing is
ever force-installed.

- Endpoint: `https://github.com/musabdawood-007/KIVO/releases/latest/download/latest.json`
- Config: `src-tauri/tauri.conf.json` → `plugins.updater`
- Permissions: `src-tauri/capabilities/default.json` → `updater:default`, `process:allow-restart`

## One-command release

```powershell
npm run release -- 0.1.2 "Short description of the changes"
```

The script (`scripts/release.mjs`):

1. Bumps the version in `package.json`, `src-tauri/tauri.conf.json`,
   `src-tauri/Cargo.toml`
2. Signs the build with `~/.tauri/kivo.key` (password in
   `~/.tauri/kivo.key.pass`)
3. Runs `npm run tauri:build` → produces the installers **and** `.sig`
   signature files (`bundle.createUpdaterArtifacts`)
4. Assembles `latest.json` (version, notes, signature, download URL)

## Publish (the only manual step)

Create the release: <https://github.com/musabdawood-007/KIVO/releases/new>

- **Tag:** `v0.1.2` (must match the version)
- **Attach exactly two files** from
  `src-tauri/target/release/bundle/nsis/`:
  1. `KIVO_0.1.2_x64-setup.exe`
  2. `latest.json`

Once published, every installed copy picks it up on its next launch.

## Security rules — never break these

| Rule | Why |
|---|---|
| `~/.tauri/kivo.key` + `kivo.key.pass` never enter git, chats or repos | Whoever holds them can sign malicious "updates" that every user installs |
| `.env` stays out of git (see `.gitignore`) | It holds the Turso and Google credentials |
| Rotating the Turso token requires a **rebuild** | The token is baked into the binary at compile time |
| Keep `latest.json`'s `platforms` key as `windows-x86_64` | The updater matches its own target triple |

## First-time setup on a new machine

```powershell
npx tauri signer generate -w "$env:USERPROFILE\.tauri\kivo.key" -p "<password>"
# then copy the new public key into tauri.conf.json → plugins.updater.pubkey
```
