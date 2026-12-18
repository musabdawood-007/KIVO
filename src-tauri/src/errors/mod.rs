//! Centralized error handling.
//!
//! Every fallible backend operation returns `Result<_, KivoError>`. Tauri
//! serializes these errors across the IPC boundary, so their `message` must be
//! safe to display and free of sensitive details.

use std::fmt;

use serde::{Serialize, Serializer};

/// Unified backend error type.
/// Serialized across the IPC boundary by Tauri — messages must be safe to
/// display and free of sensitive details.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum KivoError {
    /// Generic message, used until domain-specific variants are introduced.
    Internal(String),
    /// A requested resource does not exist.
    NotFound(String),
    /// Input validation failed.
    InvalidInput(String),
}

/// Serialized as a plain string (`"Internal error: …"`) so the frontend
/// rejects with readable text. The derived enum form arrived in JS as
/// `{ "Internal": "…" }` and rendered as `[object Object]`.
impl Serialize for KivoError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: Serializer,
    {
        serializer.serialize_str(&self.to_string())
    }
}

impl fmt::Display for KivoError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            KivoError::Internal(msg) => write!(f, "Internal error: {msg}"),
            KivoError::NotFound(msg) => write!(f, "Not found: {msg}"),
            KivoError::InvalidInput(msg) => write!(f, "Invalid input: {msg}"),
        }
    }
}

impl std::error::Error for KivoError {}
