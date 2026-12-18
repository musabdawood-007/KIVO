//! Google sign-in for a native desktop app (Authorization Code + PKCE).
//!
//! Flow:
//!   1. bind a loopback HTTP server on `127.0.0.1:<random port>`
//!   2. open the system browser at Google's consent page
//!   3. Google redirects to `http://127.0.0.1:<port>/callback?code=...&state=...`
//!   4. exchange the code (with `code_verifier`) for tokens at Google
//!   5. fetch the profile from the userinfo endpoint
//!
//! This is Google's recommended flow for desktop apps — the client id is not
//! a secret and PKCE makes the exchange safe without a client secret.

use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine as _;
use rand::RngCore;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

use crate::errors::KivoError;

const AUTH_ENDPOINT: &str = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_ENDPOINT: &str = "https://oauth2.googleapis.com/token";
const USERINFO_ENDPOINT: &str = "https://www.googleapis.com/oauth2/v3/userinfo";
const SCOPES: &str = "openid email profile";
const REDIRECT_PATH: &str = "/callback";
const TIMEOUT: std::time::Duration = std::time::Duration::from_secs(180);

/// The signed-in Google profile handed to the frontend.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GoogleUser {
    pub sub: String,
    pub email: String,
    pub name: String,
    #[serde(default)]
    pub picture: Option<String>,
}

#[derive(Debug, Deserialize)]
struct TokenResponse {
    access_token: String,
}

/// Run the full sign-in flow; blocks until the browser round-trip finishes.
pub async fn login() -> Result<GoogleUser, KivoError> {
    let client_id = crate::config::google_client_id()?;
    let client_secret = crate::config::google_client_secret();

    // --- PKCE + CSRF state -------------------------------------------------
    let code_verifier = random_b64(32);
    let code_challenge = {
        let digest = Sha256::digest(code_verifier.as_bytes());
        URL_SAFE_NO_PAD.encode(digest.as_slice())
    };
    let expected_state = random_b64(16);

    // --- Loopback listener ---------------------------------------------------
    let server = tiny_http::Server::http("127.0.0.1:0").map_err(|err| {
        KivoError::Internal(format!("could not start the local sign-in listener ({err})"))
    })?;
    let port = match server.server_addr() {
        tiny_http::ListenAddr::IP(addr) => addr.port(),
    };
    let redirect_uri = format!("http://127.0.0.1:{port}{REDIRECT_PATH}");

    // --- Consent URL ---------------------------------------------------------
    let auth_url = format!(
        "{AUTH_ENDPOINT}?client_id={}&redirect_uri={}&response_type=code&scope={}&state={}&code_challenge={}&code_challenge_method=S256&prompt=select_account",
        urlencode(&client_id),
        urlencode(&redirect_uri),
        urlencode(SCOPES),
        urlencode(&expected_state),
        code_challenge,
    );

    webbrowser::open(&auth_url)
        .map_err(|err| KivoError::Internal(format!("could not open the browser ({err})")))?;

    // --- Wait for Google's redirect ------------------------------------------
    let (tx, rx) = std::sync::mpsc::channel::<(Option<String>, Option<String>)>();
    std::thread::spawn(move || {
        for request in server.incoming_requests() {
            let url = request.url().to_string();
            let params = parse_query(&url);

            let outcome = match (
                params.get("code").cloned(),
                params.get("state").cloned(),
                params.get("error").cloned(),
            ) {
                (Some(code), Some(state), _) if state == expected_state => {
                    respond(request, SUCCESS_HTML);
                    (Some(code), None)
                }
                (Some(_), Some(_), _) => {
                    respond(request, FAIL_HTML);
                    (None, Some("state mismatch — please retry".into()))
                }
                (_, _, Some(google_error)) => {
                    respond(request, FAIL_HTML);
                    (None, Some(google_error))
                }
                _ => {
                    // favicon.ico or a direct hit — reply politely, keep waiting
                    let _ = request.respond(
                        tiny_http::Response::from_string("KIVO sign-in listener")
                            .with_status_code(200),
                    );
                    continue;
                }
            };
            let _ = tx.send(outcome);
            break;
        }
    });

    let (code, google_error) = tauri::async_runtime::spawn_blocking(move || {
        rx.recv_timeout(TIMEOUT)
    })
    .await
    .map_err(|err| KivoError::Internal(format!("sign-in task failed ({err})")))?
    .map_err(|_| KivoError::Internal("sign-in timed out — no response from the browser".into()))?;

    let code = code.ok_or_else(|| {
        KivoError::Internal(format!(
            "Google sign-in failed{}",
            google_error
                .map(|reason| format!(" ({reason})"))
                .unwrap_or_default()
        ))
    })?;

    // --- Code → tokens → profile --------------------------------------------
    let client = reqwest::Client::new();

    let mut form: Vec<(&str, &str)> = vec![
        ("code", code.as_str()),
        ("client_id", client_id.as_str()),
        ("redirect_uri", redirect_uri.as_str()),
        ("code_verifier", code_verifier.as_str()),
        ("grant_type", "authorization_code"),
    ];
    if let Some(secret) = client_secret.as_deref() {
        form.push(("client_secret", secret));
    }
    let body = form
        .iter()
        .map(|(key, value)| format!("{}={}", urlencode(key), urlencode(value)))
        .collect::<Vec<_>>()
        .join("&");

    let token: TokenResponse = client
        .post(TOKEN_ENDPOINT)
        .header("Content-Type", "application/x-www-form-urlencoded")
        .body(body)
        .send()
        .await
        .map_err(|err| KivoError::Internal(format!("token exchange failed ({err})")))?
        .json()
        .await
        .map_err(|err| KivoError::Internal(format!("token response invalid ({err})")))?;

    let user: GoogleUser = client
        .get(USERINFO_ENDPOINT)
        .bearer_auth(&token.access_token)
        .send()
        .await
        .map_err(|err| KivoError::Internal(format!("profile request failed ({err})")))?
        .json()
        .await
        .map_err(|err| KivoError::Internal(format!("profile response invalid ({err})")))?;

    Ok(user)
}

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

fn random_b64(bytes: usize) -> String {
    let mut buffer = vec![0u8; bytes];
    rand::rng().fill_bytes(&mut buffer);
    URL_SAFE_NO_PAD.encode(buffer)
}

fn urlencode(value: &str) -> String {
    let mut out = String::with_capacity(value.len());
    for byte in value.bytes() {
        match byte {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(byte as char)
            }
            _ => out.push_str(&format!("%{byte:02X}")),
        }
    }
    out
}

fn parse_query(url: &str) -> std::collections::HashMap<String, String> {
    let query = url.split_once('?').map(|(_, q)| q).unwrap_or("");
    query
        .split('&')
        .filter_map(|pair| {
            let (key, value) = pair.split_once('=')?;
            Some((percent_decode(key), percent_decode(value)))
        })
        .collect()
}

fn percent_decode(value: &str) -> String {
    let bytes = value.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut index = 0;
    while index < bytes.len() {
        match bytes[index] {
            b'+' => {
                out.push(b' ');
                index += 1;
            }
            b'%' if index + 2 < bytes.len() => {
                let hex = &value[index + 1..index + 3];
                match u8::from_str_radix(hex, 16) {
                    Ok(byte) => {
                        out.push(byte);
                        index += 3;
                    }
                    Err(_) => {
                        out.push(bytes[index]);
                        index += 1;
                    }
                }
            }
            byte => {
                out.push(byte);
                index += 1;
            }
        }
    }
    String::from_utf8_lossy(&out).into_owned()
}

fn respond(request: tiny_http::Request, html: &str) {
    let response = tiny_http::Response::from_string(html).with_header(
        tiny_http::Header::from_bytes("Content-Type", "text/html; charset=utf-8")
            .expect("valid header"),
    );
    let _ = request.respond(response);
}

const SUCCESS_HTML: &str = r#"<!doctype html>
<html><head><meta charset="utf-8"><title>KIVO — signed in</title></head>
<body style="margin:0;background:#000;color:#fff;font-family:Segoe UI,system-ui,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh">
<div style="text-align:center">
  <div style="font-size:34px;font-weight:700;letter-spacing:-0.5px">KIVO</div>
  <p style="color:#a3a3a3;margin-top:12px">Signed in — you can close this tab and return to the app.</p>
</div>
</body></html>"#;

const FAIL_HTML: &str = r#"<!doctype html>
<html><head><meta charset="utf-8"><title>KIVO — sign-in failed</title></head>
<body style="margin:0;background:#000;color:#fff;font-family:Segoe UI,system-ui,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh">
<div style="text-align:center">
  <div style="font-size:34px;font-weight:700;letter-spacing:-0.5px">KIVO</div>
  <p style="color:#a3a3a3;margin-top:12px">Sign-in did not complete. Close this tab and try again in the app.</p>
</div>
</body></html>"#;
