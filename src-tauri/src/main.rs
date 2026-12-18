// Prevents an extra console window on Windows in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    // Windows gives the main thread only 1 MB of stack, and the libsql →
    // reqwest → rustls futures KIVO polls are larger than that (this caused
    // STATUS_STACK_OVERFLOW at startup). Raise the default stack for every
    // thread the runtime spawns to 8 MB before any of them are created.
    std::env::set_var("RUST_MIN_STACK", (8 * 1024 * 1024).to_string());

    kivo_lib::run()
}
