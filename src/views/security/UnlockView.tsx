import { Fingerprint, KeyRound, Lock } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthLayout } from "@/layouts/AuthLayout";
import { Button } from "@/components/ui/Button";
import { GoogleIcon } from "@/components/common/GoogleIcon";
import { googleLogin, windowsHelloVerify } from "@/services/desktop";
import { loadSession, saveSession } from "@/services/session";
import { usePreferences } from "@/hooks/usePreferences";
import { isValidPin, verifyPin } from "@/services/appLock";

/** Two-letter avatar text for the account card. */
function initialsOf(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join("") || "K"
  );
}

/**
 * Screen 06 — App lock / unlock.
 *
 * Workflow (if/else):
 *   • A lock is selected (Windows Hello / App lock) → verify first
 *     (PIN gate or Windows Hello), then access is granted.
 *   • No lock is selected → simply show the signed-in account and one
 *     "Unlock & open workspace" button; pressing it opens the app.
 *
 * The two gate cards share the row: the active lock method takes the wide
 * left card, Windows Hello stays available as the alternative. Selecting
 * "App lock" in the Security Center makes the user set up a PIN first; this
 * screen then verifies against the hash stored with the preferences (in
 * Turso). No decorative footer — the cards get the full height instead.
 */
export function UnlockView() {
  const navigate = useNavigate();
  const { prefs, loaded } = usePreferences();
  const [signingIn, setSigningIn] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [helloError, setHelloError] = useState<string | null>(null);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);

  /** Mirrored Google profile (kept by the app after sign-in). */
  const session = loadSession();

  // Wait for the stored preferences (lock method) before deciding which
  // lock gate to show — otherwise a "none" default flashes on first paint.
  if (!loaded) {
    return (
      <AuthLayout>
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <p className="text-[13px] text-muted">Loading preferences…</p>
        </div>
      </AuthLayout>
    );
  }

  /** No lock configured → account card + one Unlock button, no verification. */
  const noLock = prefs.lockMethod === "none";
  /** App lock is usable only after the setup ran in the Security Center. */
  const appLockSelected = prefs.lockMethod === "app_lock";
  const appLockReady = appLockSelected && prefs.appLockPinHash.length > 0;

  /** Verifies the KIVO PIN against the stored hash. */
  function handleAppUnlock() {
    if (!isValidPin(pin)) {
      setPinError("Enter your 4–8 digit PIN.");
      return;
    }
    if (verifyPin(pin, prefs.appLockPinHash)) {
      setPinError(null);
      setPin("");
      navigate("/app/dashboard");
    } else {
      setPinError("Incorrect PIN — try again.");
    }
  }

  /** Asks Windows Hello (fingerprint / PIN) to verify the user. */
  async function handleHello(reason: string) {
    setVerifying(true);
    setHelloError(null);
    try {
      const verified = await windowsHelloVerify(reason);
      if (verified) {
        navigate("/app/dashboard");
      } else {
        setHelloError("Verification didn't complete — try again.");
      }
    } catch (err) {
      setHelloError(err instanceof Error ? err.message : String(err));
    } finally {
      setVerifying(false);
    }
  }

  async function handleGoogleSignIn() {
    setSigningIn(true);
    setAuthError(null);
    try {
      const user = await googleLogin();
      saveSession(user);
      navigate("/app/dashboard");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : String(err));
    } finally {
      setSigningIn(false);
    }
  }

  return (
    <AuthLayout>
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
        {noLock ? "Open workspace" : "App lock"}
      </p>

      <h1 className="mt-[clamp(10px,2vh,20px)] text-[clamp(28px,3.4vw,40px)] font-semibold leading-tight tracking-tight text-foreground">
        Unlock your workspace
      </h1>
      <p className="mt-2 text-[clamp(14px,1.2vw,16px)] text-subtle">
        {noLock
          ? session
            ? "No lock is set — your workspace opens with one press."
            : "Sign in with Google to open your workspace."
          : "Verify your identity to continue to your KIVO workspace."}
      </p>

      {noLock ? (
        /* No lock selected → show the account and one Unlock button. */
        <div className="mt-[clamp(20px,4.5vh,44px)] flex min-h-0 flex-1 items-center justify-center">
          <div className="w-full max-w-[600px] rounded-card border border-line bg-surface p-[clamp(24px,3vw,40px)]">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
              Your account
            </p>

            <div className="mt-5 flex items-center gap-4">
              <span
                className={
                  session
                    ? "flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line/60 text-[15px] font-semibold text-foreground"
                    : "brand-plate flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
                }
              >
                {session ? (
                  initialsOf(session.name)
                ) : (
                  <img
                    src="/logos/KIVO-Symbol-Transparent.png"
                    alt=""
                    className="h-7 w-7 object-contain"
                  />
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[17px] font-semibold text-foreground">
                  {session?.name ?? "No account signed in"}
                </p>
                <p className="truncate text-sm text-subtle">
                  {session?.email ?? "Sign in with Google to open your workspace."}
                </p>
              </div>
            </div>

            <div className="mt-6 h-px w-full bg-line/40" />

            <p className="mt-5 text-[15px] leading-relaxed text-subtle">
              {session
                ? "No lock is set for KIVO, so your workspace opens with one press."
                : "This workspace is tied to your Google account."}
            </p>

            <div className="mt-6">
              {session ? (
                <Button size="lg" onClick={() => navigate("/app/dashboard")}>
                  Unlock &amp; open workspace
                </Button>
              ) : (
                <Button
                  size="lg"
                  onClick={handleGoogleSignIn}
                  disabled={signingIn}
                >
                  <GoogleIcon />
                  {signingIn ? "Waiting for browser…" : "Sign in with Google"}
                </Button>
              )}
            </div>

            {authError && (
              <p className="mt-4 text-[13px] leading-relaxed text-muted">
                {authError}
              </p>
            )}
          </div>
        </div>
      ) : (
        <>
      <div className="mt-[clamp(18px,4vh,40px)] grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] grid-cols-[1.55fr_1fr] gap-[clamp(16px,2.5vw,36px)]">
        {/* Primary gate — App lock PIN when active, otherwise Windows Hello */}
        <div className="no-scrollbar flex min-h-0 flex-col justify-center overflow-y-auto rounded-card border border-line bg-surface p-[clamp(22px,2.6vw,36px)]">
          {appLockReady ? (
            <>
              <KeyRound className="h-6 w-6 text-foreground" strokeWidth={1.75} />

              <h2 className="mt-5 text-[22px] font-semibold tracking-tight text-foreground">
                Unlock with App lock
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-subtle">
                Enter the KIVO PIN you set up in the Security Center.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <input
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={8}
                  aria-label="App lock PIN"
                  placeholder="Enter PIN"
                  value={pin}
                  onChange={(event) => {
                    setPin(event.target.value);
                    if (pinError) setPinError(null);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") handleAppUnlock();
                  }}
                  className="h-11 w-[164px] rounded-control border border-line bg-background px-4 text-[15px] tracking-[0.35em] text-foreground placeholder:tracking-normal placeholder:text-muted focus:border-primary focus:outline-none"
                />
                <Button
                  onClick={handleAppUnlock}
                  disabled={pin.length < 4}
                  className="disabled:pointer-events-none disabled:opacity-50"
                >
                  Unlock
                </Button>
              </div>

              {pinError && (
                <p className="mt-3 text-[13px] leading-relaxed text-muted">
                  {pinError}
                </p>
              )}

              <div className="mt-6 h-px w-full bg-line/40" />

              <p className="mt-4 text-[13px] text-muted">
                Only a protected hash of your PIN is stored — in your KIVO
                database, never the PIN itself.
              </p>
            </>
          ) : appLockSelected ? (
            <>
              <KeyRound className="h-6 w-6 text-foreground" strokeWidth={1.75} />

              <h2 className="mt-5 text-[22px] font-semibold tracking-tight text-foreground">
                Set up App lock
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-subtle">
                You chose App lock as your lock method — create your KIVO PIN
                first and it will appear right here.
              </p>

              <div className="mt-5">
                <Button onClick={() => navigate("/app/security")}>
                  Open the Security Center
                </Button>
              </div>

              <div className="mt-6 h-px w-full bg-line/40" />

              <p className="mt-4 text-[13px] text-muted">
                Protection settings → Lock method → Set up App lock.
              </p>
            </>
          ) : (
            <>
              <Fingerprint className="h-6 w-6 text-foreground" strokeWidth={1.75} />

              <h2 className="mt-5 text-[22px] font-semibold tracking-tight text-foreground">
                Windows Hello
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-subtle">
                Touch your fingerprint sensor to unlock KIVO with Windows Hello.
              </p>

              <div className="mt-5">
                <Button
                  onClick={() => handleHello("Unlock your KIVO workspace")}
                  disabled={verifying}
                  className="disabled:pointer-events-none disabled:opacity-60"
                >
                  {verifying ? "Waiting for Windows Hello…" : "Unlock with fingerprint"}
                </Button>
              </div>

              {helloError && (
                <p className="mt-4 text-[13px] leading-relaxed text-muted">
                  {helloError}
                </p>
              )}

              <div className="mt-6 h-px w-full bg-line/40" />

              <p className="mt-4 text-[13px] text-muted">
                Windows verifies your identity. KIVO does not store your
                fingerprint.
              </p>
            </>
          )}
        </div>

        {/* Alternative gate */}
        <div className="no-scrollbar flex min-h-0 flex-col justify-center overflow-y-auto rounded-card border border-line bg-surface p-[clamp(22px,2.6vw,36px)]">
          {appLockReady ? (
            <>
              <Fingerprint className="h-6 w-6 text-foreground" strokeWidth={1.75} />

              <h2 className="mt-5 text-[22px] font-semibold tracking-tight text-foreground">
                Use Windows Hello instead
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-subtle">
                Unlock with your fingerprint or your Windows Hello PIN — Windows
                handles it in its own secure dialog.
              </p>

              <div className="mt-5">
                <Button
                  onClick={() => handleHello("Unlock your KIVO workspace")}
                  disabled={verifying}
                  className="disabled:pointer-events-none disabled:opacity-60"
                >
                  {verifying ? "Waiting for Windows Hello…" : "Unlock with Windows Hello"}
                </Button>
              </div>

              {helloError && (
                <p className="mt-4 text-[13px] leading-relaxed text-muted">
                  {helloError}
                </p>
              )}
            </>
          ) : (
            <>
              <Lock className="h-6 w-6 text-foreground" strokeWidth={1.75} />

              <h2 className="mt-5 text-[22px] font-semibold tracking-tight text-foreground">
                Use your PIN instead
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-subtle">
                Windows asks for your PIN inside its own secure dialog — KIVO never
                sees or stores it.
              </p>

              <div className="mt-5">
                <Button
                  onClick={() =>
                    handleHello("Enter your Windows Hello PIN to unlock KIVO")
                  }
                  disabled={verifying}
                  className="disabled:pointer-events-none disabled:opacity-60"
                >
                  {verifying ? "Waiting for Windows Hello…" : "Unlock with PIN"}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Google sign-in */}
      <div className="mt-[clamp(14px,2.5vh,24px)] flex items-center gap-4">
        <div className="h-px flex-1 bg-line/40" />
        <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
          or continue with
        </span>
        <div className="h-px flex-1 bg-line/40" />
      </div>

      <div className="mt-[clamp(10px,1.8vh,18px)] flex flex-col items-center gap-3">
        <Button
          variant="secondary"
          onClick={handleGoogleSignIn}
          disabled={signingIn}
        >
          <GoogleIcon />
          {signingIn ? "Waiting for browser…" : "Sign in with Google"}
        </Button>

        {authError && (
          <p className="max-w-[46ch] text-center text-[13px] text-muted">
            {authError}
          </p>
        )}
      </div>
        </>
      )}
    </AuthLayout>
  );
}
