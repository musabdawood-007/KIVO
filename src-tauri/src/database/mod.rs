//! Turso (libsql over HTTP) — remote persistence.
//!
//! Responsibilities:
//! - open the remote client from [`crate::config`] credentials,
//! - create the schema on startup ([`migrate`], idempotent),
//! - expose small typed helpers consumed by [`crate::commands`].

use libsql::Builder;
use serde::Serialize;

use crate::auth::GoogleUser;
use crate::errors::KivoError;

/// A row of the `records` table — camelCase on the wire (`serde` rename).
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DataRecord {
    pub id: String,
    pub user_id: String,
    pub domain: String,
    pub data: serde_json::Value,
    pub created_at: String,
    pub updated_at: String,
}

/// Generates a collision-proof id (millis + 128 random bits) without
/// pulling in another dependency — `rand` is already available.
fn new_id() -> String {
    use std::time::{SystemTime, UNIX_EPOCH};

    let millis = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let random: u128 = rand::random();
    format!("{millis:x}-{random:032x}")
}

fn db_err(context: &'static str) -> impl Fn(libsql::Error) -> KivoError {
    move |err| KivoError::Internal(format!("{context} ({err})"))
}

/// Opens a fresh remote handle. Cheap: every call is plain HTTP to Turso.
async fn connect() -> Result<libsql::Database, KivoError> {
    let config = crate::config::turso()?;
    Builder::new_remote(config.url, config.token)
        .build()
        .await
        .map_err(db_err("database connection failed"))
}

/// Creates every table the app depends on. Idempotent — run on each start.
pub async fn migrate() -> Result<(), KivoError> {
    let db = connect().await?;
    let conn = db.connect().map_err(db_err("database handle failed"))?;

    conn.execute(
        "CREATE TABLE IF NOT EXISTS users (
            id         TEXT PRIMARY KEY,
            email      TEXT NOT NULL,
            name       TEXT NOT NULL,
            picture    TEXT,
            last_login TEXT NOT NULL DEFAULT (datetime('now'))
        )",
        (),
    )
    .await
    .map_err(db_err("schema creation failed"))?;

    // Every module (tasks, notes, projects, goals, events, ...) stores its
    // rows here as JSON payloads, bucketed by `domain` and scoped to a user.
    conn.execute(
        "CREATE TABLE IF NOT EXISTS records (
            id         TEXT PRIMARY KEY,
            user_id    TEXT NOT NULL,
            domain     TEXT NOT NULL,
            payload    TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT (datetime('now')),
            updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        )",
        (),
    )
    .await
    .map_err(db_err("schema creation failed"))?;

    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_records_user_domain
         ON records (user_id, domain)",
        (),
    )
    .await
    .map_err(db_err("schema creation failed"))?;

    // Key/value preferences per user (theme, accent, focus, ...).
    conn.execute(
        "CREATE TABLE IF NOT EXISTS settings (
            user_id    TEXT NOT NULL,
            key        TEXT NOT NULL,
            value      TEXT NOT NULL,
            updated_at TEXT NOT NULL DEFAULT (datetime('now')),
            PRIMARY KEY (user_id, key)
        )",
        (),
    )
    .await
    .map_err(db_err("schema creation failed"))?;

    Ok(())
}

fn row_to_record(row: &libsql::Row) -> Result<DataRecord, KivoError> {
    let payload: String = row
        .get(3)
        .map_err(|err| KivoError::Internal(format!("record decode failed ({err})")))?;

    Ok(DataRecord {
        id: row
            .get(0)
            .map_err(|err| KivoError::Internal(format!("record decode failed ({err})")))?,
        user_id: row
            .get(1)
            .map_err(|err| KivoError::Internal(format!("record decode failed ({err})")))?,
        domain: row
            .get(2)
            .map_err(|err| KivoError::Internal(format!("record decode failed ({err})")))?,
        data: serde_json::from_str(&payload)
            .unwrap_or_else(|_| serde_json::Value::Object(Default::default())),
        created_at: row
            .get(4)
            .map_err(|err| KivoError::Internal(format!("record decode failed ({err})")))?,
        updated_at: row
            .get(5)
            .map_err(|err| KivoError::Internal(format!("record decode failed ({err})")))?,
    })
}

/// Lists every record of `domain` for `user`, newest first.
pub async fn list_records(user_id: &str, domain: &str) -> Result<Vec<DataRecord>, KivoError> {
    let db = connect().await?;
    let conn = db.connect().map_err(db_err("database handle failed"))?;

    let mut rows = conn
        .query(
            "SELECT id, user_id, domain, payload, created_at, updated_at
             FROM records WHERE user_id = ?1 AND domain = ?2
             ORDER BY created_at DESC, id DESC",
            libsql::params![user_id, domain],
        )
        .await
        .map_err(db_err("listing records failed"))?;

    let mut out = Vec::new();
    while let Some(row) = rows
        .next()
        .await
        .map_err(db_err("reading records failed"))?
    {
        out.push(row_to_record(&row)?);
    }
    Ok(out)
}

/// Inserts a record and returns the stored row.
pub async fn create_record(
    user_id: &str,
    domain: &str,
    data: serde_json::Value,
) -> Result<DataRecord, KivoError> {
    let db = connect().await?;
    let conn = db.connect().map_err(db_err("database handle failed"))?;

    let id = new_id();
    let payload = data.to_string();

    conn.execute(
        "INSERT INTO records (id, user_id, domain, payload) VALUES (?1, ?2, ?3, ?4)",
        libsql::params![id.clone(), user_id, domain, payload],
    )
    .await
    .map_err(db_err("creating the record failed"))?;

    fetch_record(&conn, &id)
        .await?
        .ok_or_else(|| KivoError::Internal("record missing after insert".into()))
}

/// Replaces the payload of an existing record.
pub async fn update_record(
    id: &str,
    data: serde_json::Value,
) -> Result<DataRecord, KivoError> {
    let db = connect().await?;
    let conn = db.connect().map_err(db_err("database handle failed"))?;

    let changed = conn
        .execute(
            "UPDATE records SET payload = ?1, updated_at = datetime('now') WHERE id = ?2",
            libsql::params![data.to_string(), id],
        )
        .await
        .map_err(db_err("updating the record failed"))?;

    if changed == 0 {
        return Err(KivoError::NotFound("record not found".into()));
    }

    fetch_record(&conn, id)
        .await?
        .ok_or_else(|| KivoError::Internal("record missing after update".into()))
}

/// Deletes one record. Idempotent — deleting a missing record succeeds.
pub async fn delete_record(id: &str) -> Result<(), KivoError> {
    let db = connect().await?;
    let conn = db.connect().map_err(db_err("database handle failed"))?;

    conn.execute("DELETE FROM records WHERE id = ?1", libsql::params![id])
        .await
        .map_err(db_err("deleting the record failed"))?;
    Ok(())
}

/// Deletes every record of a user (optionally only one domain).
pub async fn clear_records(user_id: &str, domain: Option<&str>) -> Result<(), KivoError> {
    let db = connect().await?;
    let conn = db.connect().map_err(db_err("database handle failed"))?;

    match domain {
        Some(domain) => {
            conn.execute(
                "DELETE FROM records WHERE user_id = ?1 AND domain = ?2",
                libsql::params![user_id, domain],
            )
            .await
            .map_err(db_err("clearing records failed"))?;
        }
        None => {
            conn.execute(
                "DELETE FROM records WHERE user_id = ?1",
                libsql::params![user_id],
            )
            .await
            .map_err(db_err("clearing records failed"))?;
        }
    }
    Ok(())
}

async fn fetch_record(
    conn: &libsql::Connection,
    id: &str,
) -> Result<Option<DataRecord>, KivoError> {
    let mut rows = conn
        .query(
            "SELECT id, user_id, domain, payload, created_at, updated_at
             FROM records WHERE id = ?1",
            libsql::params![id],
        )
        .await
        .map_err(db_err("reading the record failed"))?;

    match rows
        .next()
        .await
        .map_err(db_err("reading the record failed"))?
    {
        Some(row) => Ok(Some(row_to_record(&row)?)),
        None => Ok(None),
    }
}

// ---------------------------------------------------------------------------
// Settings (key/value preferences per user)
// ---------------------------------------------------------------------------

/// Returns every stored preference as a `key -> value` map.
pub async fn get_settings(user_id: &str) -> Result<Vec<(String, String)>, KivoError> {
    let db = connect().await?;
    let conn = db.connect().map_err(db_err("database handle failed"))?;

    let mut rows = conn
        .query(
            "SELECT key, value FROM settings WHERE user_id = ?1",
            libsql::params![user_id],
        )
        .await
        .map_err(db_err("reading settings failed"))?;

    let mut out = Vec::new();
    while let Some(row) = rows
        .next()
        .await
        .map_err(db_err("reading settings failed"))?
    {
        let key: String = row
            .get(0)
            .map_err(|err| KivoError::Internal(format!("settings decode failed ({err})")))?;
        let value: String = row
            .get(1)
            .map_err(|err| KivoError::Internal(format!("settings decode failed ({err})")))?;
        out.push((key, value));
    }
    Ok(out)
}

/// Stores one preference (upsert).
pub async fn set_setting(user_id: &str, key: &str, value: &str) -> Result<(), KivoError> {
    let db = connect().await?;
    let conn = db.connect().map_err(db_err("database handle failed"))?;

    conn.execute(
        "INSERT INTO settings (user_id, key, value) VALUES (?1, ?2, ?3)
         ON CONFLICT(user_id, key) DO UPDATE SET
            value = excluded.value,
            updated_at = datetime('now')",
        libsql::params![user_id, key, value],
    )
    .await
    .map_err(db_err("saving the setting failed"))?;
    Ok(())
}

/// Inserts the signed-in Google profile, refreshing it on later sign-ins.
pub async fn upsert_user(user: &GoogleUser) -> Result<(), KivoError> {
    let db = connect().await?;
    let conn = db.connect().map_err(db_err("database handle failed"))?;

    conn.execute(
        "INSERT INTO users (id, email, name, picture, last_login)
         VALUES (?1, ?2, ?3, ?4, datetime('now'))
         ON CONFLICT(id) DO UPDATE SET
            email      = excluded.email,
            name       = excluded.name,
            picture    = excluded.picture,
            last_login = datetime('now')",
        libsql::params![
            user.sub.clone(),
            user.email.clone(),
            user.name.clone(),
            user.picture.clone()
        ],
    )
    .await
    .map_err(db_err("saving the user failed"))?;

    Ok(())
}

/// Round-trips a trivial query to prove end-to-end connectivity.
pub async fn ping() -> Result<String, KivoError> {
    let db = connect().await?;
    let conn = db.connect().map_err(db_err("database handle failed"))?;

    let mut rows = conn
        .query("SELECT 'ok'", ())
        .await
        .map_err(db_err("ping query failed"))?;

    let row = rows
        .next()
        .await
        .map_err(db_err("ping response failed"))?
        .ok_or_else(|| KivoError::Internal("empty response from database".into()))?;

    row.get::<String>(0)
        .map_err(|err| KivoError::Internal(format!("ping decode failed ({err})")))
}
