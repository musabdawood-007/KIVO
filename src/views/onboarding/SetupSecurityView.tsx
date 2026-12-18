import { useState } from "react";
import { Fingerprint } from "lucide-react";
import { SetupShell } from "@/components/common/SetupShell";
import { RadioCard } from "@/components/ui/RadioCard";
import { Button } from "@/components/ui/Button";
import { windowsHelloAvailable, windowsHelloVerify } from "@/services/desktop";
import { usePreferences } from "@/hooks/usePreferences";
import type { Preferences } from "@shared/types";

const LOCK_METHOD: Record<Method, Preferences["lockMethod"]> = {
  hello: "windows_hello",
  applock: "app_lock",
  none: "none",
};

type Method = "hello" | "applock" | "none";

const METHODS: { id: Method; title: string; description: string }[] = [
  {
    id: "hello",
    title: "Windows Hello",
    description: "Use fingerprint or your Windows Hello PIN when supported.",
  },
  {
    id: "applock",
    title: "App lock only",
    description: "Use the app's local lock screen without Windows Hello.",
  },
  {
    id: "none",
    title: "No app lock for now",
    description: "Keep the app unlocked on this Windows account.",
  },
];

/**
 * Screen 03 — Setup step 2: security.
 */
export function SetupSecurityView() {
  const [method, setMethod] = useState<Method>("hello");
  const [testing, setTesting] = useState(false);
  const [helloStatus, setHelloStatus] = useState<string | null>(null);
  const { set } = usePreferences();

  /** Selecting a method saves it (localStorage + Turso) immediately. */
  function chooseMethod(next: Method) {
    setMethod(next);
    set({ lockMethod: LOCK_METHOD[next] });
  }

  /** Probes the Windows Security API, then shows the real Hello prompt. */
  async function handleTestHello() {
    setTesting(true);
    setHelloStatus(null);
    try {
      const available = await windowsHelloAvailable();
      if (!available) {
        setHelloStatus(
          "Windows Hello isn't set up on this PC yet — add a fingerprint under Windows Settings → Accounts → Sign-in options.",
        );
        return;
      }
      const verified = await windowsHelloVerify(
        "Set up Windows Hello for KIVO",
      );
      setHelloStatus(
        verified
          ? "Verified — Windows Hello is ready for KIVO."
          : "Verification cancelled — you can test again any time.",
      );
    } catch (err) {
      setHelloStatus(err instanceof Error ? err.message : String(err));
    } finally {
      setTesting(false);
    }
  }

  return (
    <SetupShell
      step={2}
      title="Protect your workspace"
      lead="Choose how you want to unlock the app. Security setup is optional and can be changed later."
      backLabel="Back"
      backTo="/setup"
      nextLabel="Continue to appearance"
      nextTo="/setup/appearance"
      aside={
        <>
          <Fingerprint className="h-6 w-6 text-foreground" strokeWidth={1.75} />

          <h2 className="mt-6 text-[26px] font-semibold tracking-tight text-foreground">
            Biometrics stay with Windows
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-subtle">
            KIVO asks Windows to verify you. It does not collect or store
            fingerprint images.
          </p>

          <div className="mt-8 h-px w-full bg-line/40" />

          <p className="mt-8 text-sm font-semibold text-foreground">
            A fallback is always available
          </p>
          <p className="mt-3 text-[15px] leading-relaxed text-subtle">
            If biometric verification is unavailable, Windows Hello PIN or your
            selected local method can be used.
          </p>
        </>
      }
    >
      <h2 className="text-[22px] font-semibold tracking-tight text-foreground">
        Choose an unlock method
      </h2>

      <div className="mt-7 flex flex-col gap-4">
        {METHODS.map((option) => (
          <RadioCard
            key={option.id}
            selected={method === option.id}
            onSelect={() => chooseMethod(option.id)}
            title={option.title}
            description={option.description}
          />
        ))}
      </div>

      {method === "hello" && (
        <div className="mt-6 border-t border-line/40 pt-5">
          <Button
            variant="secondary"
            onClick={handleTestHello}
            disabled={testing}
            className="disabled:pointer-events-none disabled:opacity-60"
          >
            <Fingerprint className="h-4 w-4 shrink-0" strokeWidth={2} />
            {testing ? "Waiting for Windows Hello…" : "Test Windows Hello"}
          </Button>

          {helloStatus && (
            <p className="mt-3 max-w-[56ch] text-[13px] leading-relaxed text-muted">
              {helloStatus}
            </p>
          )}
        </div>
      )}
    </SetupShell>
  );
}
