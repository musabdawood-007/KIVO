//! Windows-specific integration (tray, autostart, notifications, deep links,
//! WebView2 detection, Windows Hello, ...).
//!
//! Anything OS-dependent must be gated with `#[cfg(target_os = "windows")]`
//! and abstracted so other platforms can be added later.
//!
//! Windows Hello uses the WinRT `UserConsentVerifier` API (the dialog behind
//! "Windows Hello — fingerprint, PIN or face"). The calls below are
//! synchronous and blocking, so commands run them via `spawn_blocking`.

use crate::errors::KivoError;

/// Initializes COM on the calling thread (required for every WinRT call).
/// Idempotent — an already-initialized thread reports `RPC_E_CHANGED_MODE`
/// (a different apartment), which works just as well for these APIs.
#[cfg(target_os = "windows")]
fn init_com() {
    use windows::Win32::System::Com::{CoInitializeEx, COINIT_MULTITHREADED};
    unsafe {
        let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
    }
}

/// Whether Windows Hello (fingerprint / PIN / face) can be used right now.
/// Blocking — commands wrap it in `spawn_blocking`.
#[cfg(target_os = "windows")]
pub fn hello_available() -> Result<bool, KivoError> {
    use windows::Security::Credentials::UI::{
        UserConsentVerifier, UserConsentVerifierAvailability,
    };

    init_com();

    let availability = UserConsentVerifier::CheckAvailabilityAsync()
        .map_err(|err| KivoError::Internal(format!("Windows Hello check failed ({err})")))?
        .get()
        .map_err(|err| KivoError::Internal(format!("Windows Hello check failed ({err})")))?;

    Ok(availability == UserConsentVerifierAvailability::Available)
}

/// Shows the Windows Hello prompt with `reason` as the dialog message.
/// Resolves `true` only when Windows verified the user — KIVO never sees
/// biometric data itself. Blocking — commands wrap it in `spawn_blocking`.
#[cfg(target_os = "windows")]
pub fn hello_verify(reason: &str) -> Result<bool, KivoError> {
    use windows::core::HSTRING;
    use windows::Security::Credentials::UI::{
        UserConsentVerificationResult, UserConsentVerifier,
    };

    init_com();

    let message = HSTRING::from(reason);
    let result = UserConsentVerifier::RequestVerificationAsync(&message)
        .map_err(|err| KivoError::Internal(format!("Windows Hello prompt failed ({err})")))?
        .get()
        .map_err(|err| KivoError::Internal(format!("Windows Hello prompt failed ({err})")))?;

    Ok(result == UserConsentVerificationResult::Verified)
}

#[cfg(not(target_os = "windows"))]
pub fn hello_available() -> Result<bool, KivoError> {
    Ok(false)
}

#[cfg(not(target_os = "windows"))]
pub fn hello_verify(_reason: &str) -> Result<bool, KivoError> {
    Ok(false)
}
