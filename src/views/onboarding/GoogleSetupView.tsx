import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AtSign, CheckCircle2, UserRound } from "lucide-react";
import { SetupShell } from "@/components/common/SetupShell";
import { Button } from "@/components/ui/Button";
import { GoogleIcon } from "@/components/common/GoogleIcon";
import { googleLogin } from "@/services/desktop";
import { clearAllKivoData, loadSession, saveSession } from "@/services/session";
import { replacePreferences } from "@/services/preferences";
import { invalidateAll } from "@/store/dataStore";
import { DEFAULT_PREFERENCES } from "@shared/types";

/**
 * Screen 02 — Setup step 1: Google sign-in / sign-up.
 *
 * Replaces the old "workspace location" step: the account now creates the
 * workspace, which is named after the Google profile automatically
 * (shown on the completion screen).
 */
export function GoogleSetupView() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Already signed in on a previous attempt → Continue is unlocked.
  const [signedIn, setSignedIn] = useState<boolean>(() => loadSession() !== null);

  async function handleSignIn() {
    setBusy(true);
    setError(null);
    try {
      const user = await googleLogin(); // opens the system browser (PKCE)
      clearAllKivoData(); // new account → wipe every cached key
      saveSession(user); // cache for the completion screen / sidebar
      // Fresh defaults for the new account, named after the Google profile.
      replacePreferences({ ...DEFAULT_PREFERENCES, workspaceName: user.name });
      invalidateAll(); // drop any records cached for a previous account
      setSignedIn(true);
      navigate("/setup/security");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SetupShell
      step={1}
      title="Set up KIVO with Google"
      lead="Sign in or create an account — your workspace is created for you and named after your Google account."
      backLabel="Back to welcome"
      backTo="/"
      nextLabel={signedIn ? "Continue to security" : "Sign in to continue"}
      nextTo="/setup/security"
      nextOnClick={handleSignIn}
      nextDisabled={busy || !signedIn}
      aside={
        <>
          <UserRound className="h-6 w-6 text-foreground" strokeWidth={1.75} />

          <h2 className="mt-6 text-[26px] font-semibold tracking-tight text-foreground">
            Your account, your workspace
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-subtle">
            After sign-in, KIVO names your workspace after your Google account
            — no typing needed. You can rename it later in Workspace
            Management.
          </p>

          <div className="mt-8 h-px w-full bg-line/40" />

          <p className="mt-8 text-[11px] font-bold uppercase tracking-[0.12em] text-foreground">
            What happens next
          </p>
          <ul className="mt-4 flex flex-col gap-3 text-[15px] leading-relaxed text-subtle">
            <li className="flex gap-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-foreground" strokeWidth={2} />
              Your profile is saved to your private database.
            </li>
            <li className="flex gap-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-foreground" strokeWidth={2} />
              Security and appearance preferences come next.
            </li>
            <li className="flex gap-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-foreground" strokeWidth={2} />
              Sign in again anytime — your workspace follows you.
            </li>
          </ul>
        </>
      }
    >
      <h2 className="text-[22px] font-semibold tracking-tight text-foreground">
        Continue with Google
      </h2>
      <p className="mt-3 max-w-[560px] text-[15px] leading-relaxed text-subtle">
        Use your Google account to sign in — or create one if you are new.
        KIVO opens your browser for a secure, passwordless sign-in.
      </p>

      <div className="mt-7">
        <Button
          variant="secondary"
          size="lg"
          onClick={handleSignIn}
          disabled={busy}
          className="disabled:pointer-events-none disabled:opacity-60"
        >
          <GoogleIcon />
          {busy ? "Waiting for browser…" : signedIn ? "Signed in — continue" : "Sign in with Google"}
        </Button>
      </div>

      {error && (
        <p className="mt-5 max-w-[52ch] text-[13px] leading-relaxed text-muted">
          {error}
        </p>
      )}

      <div className="mt-8 h-px w-full bg-line/40" />

      <p className="mt-8 flex items-center gap-3 text-[13px] text-muted">
        <AtSign className="h-4 w-4 shrink-0" strokeWidth={2} />
        Your Google name becomes the workspace name on the final setup screen.
      </p>
    </SetupShell>
  );
}
