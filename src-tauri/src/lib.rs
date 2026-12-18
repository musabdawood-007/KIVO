//! KIVO desktop backend root.
//!
//! Module map (all business logic lives here, never in the React frontend):
//!
//! - [`commands`]  – Tauri commands, the frontend → backend entry points.
//! - [`services`]  – application/business logic used by commands.
//! - [`database`]  – Turso (libsql) remote persistence.
//! - [`auth`]      – Google sign-in (PKCE loopback flow).
//! - [`config`]    – runtime configuration (.env / environment / baked).
//! - [`models`]    – application data structures (mirrors `shared/types`).
//! - [`events`]    – backend → frontend event definitions.
//! - [`platform`]  – Windows-specific integration.
//! - [`state`]     – shared backend state managed by Tauri.
//! - [`errors`]    – centralized error handling.

pub mod auth;
pub mod commands;
pub mod config;
pub mod database;
pub mod errors;
pub mod events;
pub mod models;
pub mod platform;
pub mod services;
pub mod state;

/// Application entry point invoked by the binary in `main.rs`.
pub fn run() {
    // Verify Turso connectivity and ensure the schema exists before the UI
    // comes up. Non-fatal: the app still starts if the network is down —
    // commands that need the database will report the error themselves.
    //
    // This runs on a dedicated thread: polling the libsql → reqwest → rustls
    // future directly on the main thread overflows the 1 MB stack Windows
    // gives it (STATUS_STACK_OVERFLOW at startup), so the migration gets an
    // explicit 8 MB stack of its own.
    let migrate = std::thread::Builder::new()
        .stack_size(8 * 1024 * 1024)
        .name("kivo-migrate".into())
        .spawn(|| match tauri::async_runtime::block_on(database::migrate()) {
            Ok(()) => println!("[kivo] database schema ready (Turso connected)"),
            Err(err) => eprintln!("[kivo] database unavailable: {err}"),
        });

    match migrate {
        Ok(handle) => {
            let _ = handle.join();
        }
        Err(err) => eprintln!("[kivo] database check skipped: {err}"),
    }

    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .manage(state::AppState::default())
        .invoke_handler(tauri::generate_handler![
            commands::health_check,
            commands::google_login,
            commands::google_logout,
            commands::get_session,
            commands::db_ping,
            commands::data_list,
            commands::data_create,
            commands::data_update,
            commands::data_delete,
            commands::data_clear,
            commands::settings_get,
            commands::settings_set,
            commands::windows_hello_available,
            commands::windows_hello_verify
        ])
        .run(tauri::generate_context!())
        .expect("error while running KIVO");
}
