//! Runtime configuration.
//!
//! Resolution order for every key:
//!   1. process environment variable,
//!   2. value baked into the binary at compile time (`option_env!`, used by
//!      release builds: `TURSO_URL=... cargo tauri build`),
//!   3. `.env` file discovered by walking up from the current directory
//!      (development convenience — git-ignored).

use std::sync::OnceLock;

use crate::errors::KivoError;

/// Load `.env` exactly once per process.
fn ensure_env_loaded() {
    static ONCE: OnceLock<()> = OnceLock::new();
    ONCE.get_or_init(|| {
        dotenvy::dotenv().ok();
    });
}

fn require(key: &'static str, baked: Option<&'static str>) -> Result<String, KivoError> {
    ensure_env_loaded();
    if let Ok(value) = std::env::var(key) {
        if !value.trim().is_empty() {
            return Ok(value);
        }
    }
    if let Some(value) = baked {
        if !value.trim().is_empty() {
            return Ok(value.to_string());
        }
    }
    Err(KivoError::Internal(format!(
        "{key} is not configured — add it to .env (see docs/backend_setup.md)"
    )))
}

/// Turso connection settings.
pub struct TursoConfig {
    pub url: String,
    pub token: String,
}

/// Reads Turso credentials from the environment / `.env`.
pub fn turso() -> Result<TursoConfig, KivoError> {
    Ok(TursoConfig {
        url: require("TURSO_URL", option_env!("TURSO_URL"))?,
        token: require("TURSO_TOKEN", option_env!("TURSO_TOKEN"))?,
    })
}

/// Google OAuth client id (Desktop app client — PKCE flow, no secret needed).
pub fn google_client_id() -> Result<String, KivoError> {
    require(
        "GOOGLE_CLIENT_ID",
        option_env!("GOOGLE_CLIENT_ID"),
    )
}

/// Optional client secret. Desktop PKCE clients work without it, but Google
/// issues one anyway — sending it is harmless and slightly stricter.
pub fn google_client_secret() -> Option<String> {
    ensure_env_loaded();
    let from_env = std::env::var("GOOGLE_CLIENT_SECRET").ok();
    from_env
        .or_else(|| option_env!("GOOGLE_CLIENT_SECRET").map(str::to_string))
        .filter(|value| !value.trim().is_empty())
}
