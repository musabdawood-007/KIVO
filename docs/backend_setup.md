# KIVO Backend Setup

Architecture: **Tauri 2 + Rust backend inside the .exe** — no separate server
to install. The React frontend talks to Rust through Tauri commands
(`src/services/desktop/` is the only frontend module allowed to invoke them).

```
React UI ──invoke──▶ Rust commands (src-tauri/src/commands)
                        ├── auth.rs    Google sign-in (PKCE loopback)
                        ├── database.rs Turso over libsql (HTTP)
                        └── config.rs  .env / environment / baked-in values
```

## 1. Configuration (`.env`, git-ignored)

```env
TURSO_URL=libsql://<your-db>.turso.io
TURSO_TOKEN=<turso-auth-token>
GOOGLE_CLIENT_ID=<...>.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=<...>          # optional for PKCE desktop clients
```

Resolution order at runtime: process environment → value baked into the
binary at compile time (`TURSO_URL=... cargo tauri build`) → `.env` file
(walked up from the working directory).

## 2. Google OAuth — creating credentials (once)

1. Go to <https://console.cloud.google.com> and create a project named **KIVO**.
2. **APIs & Services → OAuth consent screen**
   - User type: **External**, app name **KIVO**, support email = yours.
   - Scopes: `openid`, `email`, `profile`.
   - Add yourself under **Test users** while the app is in testing mode.
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID**
   - Application type: **Desktop app** (this is what makes the loopback flow
     valid; a Web client will *not* work for the .exe).
   - Copy the **Client ID** into `.env` as `GOOGLE_CLIENT_ID`.
4. Run the app → Unlock screen → **Sign in with Google**:
   - the system browser opens Google's consent page,
   - Google redirects to `http://127.0.0.1:<random-port>/callback?code=...`,
   - Rust exchanges the code (PKCE `code_verifier`) for tokens and fetches
     the profile, then upserts it into Turso's `users` table.

No redirect URI needs to be registered manually — Google allows any
loopback port for Desktop clients.

## 3. Turso database

- Credentials come from `.env` (never commit them; rotate the token if it
  leaks — e.g. pasted into a chat).
- Schema is created idempotently on sign-in / `db_ping()`:

```sql
CREATE TABLE IF NOT EXISTS users (
    id         TEXT PRIMARY KEY,   -- Google `sub`
    email      TEXT NOT NULL,
    name       TEXT NOT NULL,
    picture    TEXT,
    last_login TEXT NOT NULL DEFAULT (datetime('now'))
);
```

- Verify connectivity: call the `db_ping` command (returns `"ok"`).

## 4. Commands available to the frontend

| Command        | Args | Returns                     |
| -------------- | ---- | --------------------------- |
| `health_check` | —    | `"ok"`                      |
| `google_login` | —    | `{sub,email,name,picture}`  |
| `google_logout`| —    | —                           |
| `get_session`  | —    | profile or `null`           |
| `db_ping`      | —    | `"ok"` (runs migrations)    |

Frontend wrappers live in `src/services/desktop/index.ts`.

## 5. Shipping the .exe

- `npm run tauri:build` produces the NSIS/MSI installers.
- For release builds, bake secrets in at compile time so no `.env` file is
  needed on target machines:
  ```powershell
  $env:TURSO_URL="..."; $env:TURSO_TOKEN="..."; $env:GOOGLE_CLIENT_ID="..."
  npm run tauri:build
  ```
- ⚠️ Credentials embedded in any .exe are extractable. Before public
  distribution: use per-user auth, a lightweight API proxy, or rotate the
  token regularly.
