//! Frontend → backend communication.
//!
//! Every function exported here is a Tauri command and must be registered in
//! `lib.rs` inside `tauri::generate_handler![...]`.
//!
//! Rules:
//! - Commands are thin: validate input, delegate to [`crate::services`],
//!   map errors through [`crate::errors`].
//! - One file per feature area (e.g. `tasks.rs`, `notes.rs`) as features land.

use tauri::State;

use crate::auth::GoogleUser;
use crate::errors::KivoError;
use crate::state::AppState;

/// Lightweight handshake used to verify that the IPC bridge works.
#[tauri::command]
pub fn health_check() -> String {
    "ok".to_string()
}

// ---------------------------------------------------------------------------
// Google auth
// ---------------------------------------------------------------------------

/// Opens the system browser for Google sign-in (PKCE loopback) and returns
/// the signed-in profile. The profile is synced to Turso — a sync failure is
/// logged but does not fail the sign-in itself.
#[tauri::command]
pub async fn google_login(state: State<'_, AppState>) -> Result<GoogleUser, KivoError> {
    let user = crate::auth::login().await?;

    if let Err(err) = crate::database::upsert_user(&user).await {
        eprintln!("[kivo] user sync skipped: {err}");
    }

    let mut session = state
        .session
        .lock()
        .map_err(|_| KivoError::Internal("session state unavailable".into()))?;
    *session = Some(user.clone());
    Ok(user)
}

/// Clears the in-memory session (sign out).
#[tauri::command]
pub fn google_logout(state: State<'_, AppState>) -> Result<(), KivoError> {
    let mut session = state
        .session
        .lock()
        .map_err(|_| KivoError::Internal("session state unavailable".into()))?;
    *session = None;
    Ok(())
}

/// Returns the signed-in profile, or `null` when signed out.
#[tauri::command]
pub fn get_session(state: State<'_, AppState>) -> Result<Option<GoogleUser>, KivoError> {
    let session = state
        .session
        .lock()
        .map_err(|_| KivoError::Internal("session state unavailable".into()))?;
    Ok(session.clone())
}

// ---------------------------------------------------------------------------
// Database
// ---------------------------------------------------------------------------

/// Ensures the schema exists and round-trips a query against Turso.
/// Returns `"ok"` on success.
#[tauri::command]
pub async fn db_ping() -> Result<String, KivoError> {
    crate::database::migrate().await?;
    crate::database::ping().await
}

// ---------------------------------------------------------------------------
// Records (the data every module reads and writes)
// ---------------------------------------------------------------------------

/// Lists a module's records, newest first.
#[tauri::command]
pub async fn data_list(user_id: String, domain: String) -> Result<Vec<crate::database::DataRecord>, KivoError> {
    crate::database::list_records(&user_id, &domain).await
}

/// Creates a record and returns the stored row.
#[tauri::command]
pub async fn data_create(
    user_id: String,
    domain: String,
    data: serde_json::Value,
) -> Result<crate::database::DataRecord, KivoError> {
    if user_id.trim().is_empty() {
        return Err(KivoError::InvalidInput("user is required".into()));
    }
    crate::database::create_record(&user_id, &domain, data).await
}

/// Replaces a record's payload and returns the stored row.
#[tauri::command]
pub async fn data_update(
    id: String,
    data: serde_json::Value,
) -> Result<crate::database::DataRecord, KivoError> {
    crate::database::update_record(&id, data).await
}

/// Deletes a record.
#[tauri::command]
pub async fn data_delete(id: String) -> Result<(), KivoError> {
    crate::database::delete_record(&id).await
}

/// Deletes every record of a user (optionally only one domain).
#[tauri::command]
pub async fn data_clear(user_id: String, domain: Option<String>) -> Result<(), KivoError> {
    crate::database::clear_records(&user_id, domain.as_deref()).await
}

// ---------------------------------------------------------------------------
// Settings (theme, accent, focus, ...)
// ---------------------------------------------------------------------------

/// Returns the user's stored preferences as a `key -> value` map.
#[tauri::command]
pub async fn settings_get(user_id: String) -> Result<Vec<(String, String)>, KivoError> {
    crate::database::get_settings(&user_id).await
}

/// Stores one preference (upsert).
#[tauri::command]
pub async fn settings_set(user_id: String, key: String, value: String) -> Result<(), KivoError> {
    if user_id.trim().is_empty() {
        return Err(KivoError::InvalidInput("user is required".into()));
    }
    crate::database::set_setting(&user_id, &key, &value).await
}

// ---------------------------------------------------------------------------
// Windows Hello (fingerprint / PIN / face via the Windows Security API)
// ---------------------------------------------------------------------------

/// `true` when Windows Hello is configured and usable on this machine.
#[tauri::command]
pub async fn windows_hello_available() -> Result<bool, KivoError> {
    let available = tauri::async_runtime::spawn_blocking(crate::platform::hello_available)
        .await
        .map_err(|err| KivoError::Internal(format!("Windows Hello task failed ({err})")))?;
    available
}

/// Shows the Windows Hello prompt. Resolves `true` only when the user was
/// verified by Windows (fingerprint, PIN or face — whatever Hello uses).
#[tauri::command]
pub async fn windows_hello_verify(reason: String) -> Result<bool, KivoError> {
    let verified =
        tauri::async_runtime::spawn_blocking(move || crate::platform::hello_verify(&reason))
            .await
            .map_err(|err| KivoError::Internal(format!("Windows Hello task failed ({err})")))?;
    verified
}
