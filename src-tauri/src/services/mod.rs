//! Business logic layer.
//!
//! Commands call into services; services own the rules and orchestrate the
//! database ([`crate::database`]) and platform integrations
//! ([`crate::platform`]). No HTTP, no Tauri types in the core of this layer —
//! keep services testable without a running app.
