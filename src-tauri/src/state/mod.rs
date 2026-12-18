//! Shared backend state.
//!
//! Managed by Tauri (`Builder::manage`) and injected into commands as
//! `State<T>`. Holds long-lived resources such as the signed-in session.

use std::sync::Mutex;

use crate::auth::GoogleUser;

/// Application-wide state shared by all commands.
#[derive(Default)]
pub struct AppState {
    /// Signed-in Google profile; `None` until the user completes sign-in.
    pub session: Mutex<Option<GoogleUser>>,
}
