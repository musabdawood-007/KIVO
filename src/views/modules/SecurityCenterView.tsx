import {
  Database,
  Fingerprint,
  Lock,
  Search,
  Shield,
  ShieldCheck,
  Timer,
} from "lucide-react";
import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { ModulePage } from "@/components/module/ModulePage";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { usePreferences } from "@/hooks/usePreferences";
import { windowsHelloAvailable, windowsHelloVerify } from "@/services/desktop";
import { hashPin, isValidPin } from "@/services/appLock";

const LOCK_METHOD_LABEL: Record<string, string> = {
  windows_hello: "Windows Hello (fingerprint/PIN)",
  app_lock: "App lock",
  none: "Off",
};

const AUTO_LOCK_OPTIONS: { value: number; label: string }[] = [
  { value: 0, label: "Never" },
  { value: 1, label: "1 minute" },
  { value: 2, label: "2 minutes" },
  { value: 5, label: "5 minutes" },
  { value: 15, label: "15 minutes" },
  { value: 30, label: "30 minutes" },
];

function selectClass(extra = "") {
  return `h-10 rounded-control border border-line bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none ${extra}`;
}

function pinClass(extra = "") {
  return `h-10 w-[148px] rounded-control border border-line bg-background px-3 text-sm tracking-[0.3em] text-foreground placeholder:tracking-normal placeholder:text-muted focus:border-primary focus:outline-none ${extra}`;
}

/**
 * Screen 15 — Security Center.
 * Access rows are derived from the persisted preferences; module toggles
 * write `prefs.modules`. "Protection settings" reveals the lock settings
 * (method, Windows Hello, auto-lock delay) right here — it never locks
 * the app.
 */
export function SecurityCenterView() {
  const { prefs, set } = usePreferences();
  const [query, setQuery] = useState("");
  const [showLockSettings, setShowLockSettings] = useState(false);
  const [helloBusy, setHelloBusy] = useState(false);
  const [helloStatus, setHelloStatus] = useState<string | null>(null);
  /** App-lock PIN setup form (shown whenever "App lock" needs setting up). */
  const [pinForm, setPinForm] = useState({
    open: false,
    pin: "",
    confirm: "",
    error: null as string | null,
  });
  const lockRef = useRef<HTMLElement>(null);

  const appLockHash = prefs.appLockPinHash;
  const appLockNeedsSetup = appLockHash.length === 0;
  const showPinForm =
    prefs.lockMethod === "app_lock" && (pinForm.open || appLockNeedsSetup);

  const access = [
    {
      icon: Lock,
      title: "Application lock",
      description: "Require verification when opening the app.",
      value:
        prefs.lockOnLaunch || prefs.lockMethod !== "none"
          ? LOCK_METHOD_LABEL[prefs.lockMethod]
          : "Off",
    },
    {
      icon: Fingerprint,
      title: "Windows Hello",
      description: "Fingerprint or Windows Hello PIN.",
      value: "Available*",
    },
    {
      icon: Timer,
      title: "Auto-lock",
      description: "Lock after a period of inactivity.",
      value: prefs.autoLockMinutes > 0 ? `${prefs.autoLockMinutes} minutes` : "Never",
    },
  ];

  /** Opens/closes the lock settings below — never triggers a lock. */
  function toggleLockSettings() {
    const next = !showLockSettings;
    setShowLockSettings(next);
    if (next) {
      window.requestAnimationFrame(() => {
        lockRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    }
  }

  /** Probes Windows Hello and runs a real verification prompt. */
  async function configureHello() {
    setHelloBusy(true);
    setHelloStatus(null);
    try {
      const available = await windowsHelloAvailable();
      if (!available) {
        setHelloStatus("Windows Hello isn't set up on this PC yet.");
        return;
      }
      const verified = await windowsHelloVerify("Confirm it's you for KIVO");
      setHelloStatus(
        verified ? "Verified — Windows Hello is ready." : "Verification cancelled.",
      );
    } catch (err) {
      setHelloStatus(err instanceof Error ? err.message : String(err));
    } finally {
      setHelloBusy(false);
    }
  }

  /** Validates the PIN pair and persists the hash (localStorage + Turso). */
  function saveAppLock(event: FormEvent) {
    event.preventDefault();
    if (!isValidPin(pinForm.pin)) {
      setPinForm((form) => ({ ...form, error: "PIN must be 4 to 8 digits." }));
      return;
    }
    if (pinForm.pin !== pinForm.confirm) {
      setPinForm((form) => ({ ...form, error: "The two PINs don't match." }));
      return;
    }
    set({ appLockPinHash: hashPin(pinForm.pin) });
    setPinForm({ open: false, pin: "", confirm: "", error: null });
  }

  /** Forgets the stored hash — the setup form comes back immediately. */
  function removeAppLock() {
    set({ appLockPinHash: "" });
    setPinForm({ open: true, pin: "", confirm: "", error: null });
  }

  return (
    <ModulePage
      icon={Shield}
      title="Security Center"
      subtitle="Control access to this device's local workspace."
      action={
        <div className="flex h-11 w-[clamp(220px,22vw,280px)] items-center gap-3 rounded-control border border-line bg-background px-4">
          <Search className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.75} />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search this section..."
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
          />
        </div>
      }
    >
      {/* Status banner */}
      <div className="mt-[clamp(18px,3vh,30px)] flex flex-wrap items-center gap-6 rounded-card border border-line bg-surface px-[clamp(20px,2.4vw,32px)] py-[clamp(18px,2.6vh,26px)]">
        <ShieldCheck className="h-8 w-8 shrink-0 text-foreground" strokeWidth={1.75} />
        <div className="min-w-0 flex-1">
          <h2 className="text-[19px] font-semibold tracking-tight text-foreground">
            Your workspace is protected
          </h2>
          <p className="mt-1.5 text-sm text-subtle">
            Your records sync to your Turso database. Add an app lock for an
            extra layer of protection.
          </p>
        </div>
        <Button variant="secondary" size="sm" className="shrink-0" onClick={toggleLockSettings}>
          {showLockSettings ? "Hide settings" : "Protection settings"}
        </Button>
      </div>

      {/* Lock settings (revealed by "Protection settings") */}
      {showLockSettings && (
        <section
          ref={lockRef}
          className="mt-[clamp(14px,2.2vh,22px)] rounded-card border border-line bg-surface px-[clamp(18px,2vw,30px)] py-[clamp(16px,2.4vh,24px)]"
        >
          <h2 className="text-[19px] font-semibold tracking-tight text-foreground">
            Lock settings
          </h2>
          <p className="mt-2 text-sm text-subtle">
            Choose how the workspace locks and how long it stays open.
            Changing these never locks the app right away.
          </p>
          <div className="mt-4 h-px w-full bg-line/40" />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 py-2">
            <span className="min-w-0">
              <span className="block text-sm text-foreground">Lock method</span>
              <span className="mt-1 block text-[13px] text-muted">
                How you prove it's you when the workspace locks.
              </span>
            </span>
            <select
              aria-label="Lock method"
              value={prefs.lockMethod}
              onChange={(event) =>
                set({
                  lockMethod: event.target.value as typeof prefs.lockMethod,
                })
              }
              className={selectClass("min-w-[220px]")}
            >
              <option value="windows_hello">Windows Hello (fingerprint/PIN)</option>
              <option value="app_lock">App lock</option>
              <option value="none">Off</option>
            </select>
          </div>

          {/* App lock setup — choosing "App lock" asks for a PIN and the
              hash is persisted with the preferences (Turso settings row). */}
          {showPinForm && (
            <div className="mt-3 rounded-control border border-line/60 bg-background px-4 py-4">
              <form onSubmit={saveAppLock}>
                <span className="block text-sm text-foreground">
                  Set up App lock
                </span>
                <span className="mt-1 block text-[13px] text-muted">
                  Create a KIVO PIN for the Lock screen. Only a protected hash
                  is stored in your database — never the PIN itself.
                </span>

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <input
                    type="password"
                    inputMode="numeric"
                    autoComplete="new-password"
                    maxLength={8}
                    aria-label="New app lock PIN"
                    placeholder="New PIN (4–8 digits)"
                    value={pinForm.pin}
                    onChange={(event) =>
                      setPinForm((form) => ({
                        ...form,
                        pin: event.target.value,
                        error: null,
                      }))
                    }
                    className={pinClass()}
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    autoComplete="new-password"
                    maxLength={8}
                    aria-label="Confirm app lock PIN"
                    placeholder="Repeat PIN"
                    value={pinForm.confirm}
                    onChange={(event) =>
                      setPinForm((form) => ({
                        ...form,
                        confirm: event.target.value,
                        error: null,
                      }))
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Enter") saveAppLock(event);
                    }}
                    className={pinClass()}
                  />
                  <Button size="sm" type="submit" className="shrink-0">
                    Save App lock
                  </Button>
                  {!appLockNeedsSetup && (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="shrink-0"
                      onClick={() =>
                        setPinForm({
                          open: false,
                          pin: "",
                          confirm: "",
                          error: null,
                        })
                      }
                    >
                      Cancel
                    </Button>
                  )}
                </div>

                {pinForm.error && (
                  <p className="mt-2 text-[13px] text-muted">{pinForm.error}</p>
                )}
              </form>
            </div>
          )}

          {prefs.lockMethod === "app_lock" && !showPinForm && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-4 rounded-control border border-line/60 bg-background px-4 py-3.5">
              <span className="min-w-0">
                <span className="block text-sm text-foreground">
                  App lock is set up
                </span>
                <span className="mt-1 block text-[13px] text-muted">
                  Unlock with your KIVO PIN — the hash syncs with your account.
                </span>
              </span>
              <span className="flex shrink-0 gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setPinForm((form) => ({ ...form, open: true, error: null }))
                  }
                >
                  Change PIN
                </Button>
                <Button size="sm" variant="secondary" onClick={removeAppLock}>
                  Remove
                </Button>
              </span>
            </div>
          )}

          <div className="mt-2 flex flex-wrap items-center justify-between gap-4 py-2">
            <span className="min-w-0">
              <span className="block text-sm text-foreground">Lock on launch</span>
              <span className="mt-1 block text-[13px] text-muted">
                Ask for verification every time KIVO opens.
              </span>
            </span>
            <Toggle
              label="Lock on launch"
              checked={prefs.lockOnLaunch}
              onChange={() => set({ lockOnLaunch: !prefs.lockOnLaunch })}
            />
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-4 py-2">
            <span className="min-w-0">
              <span className="block text-sm text-foreground">Auto-lock after</span>
              <span className="mt-1 block text-[13px] text-muted">
                Lock the workspace after this much inactivity.
              </span>
            </span>
            <select
              aria-label="Auto-lock delay"
              value={prefs.autoLockMinutes}
              onChange={(event) => set({ autoLockMinutes: Number(event.target.value) })}
              className={selectClass()}
            >
              {AUTO_LOCK_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-4 py-2">
            <span className="min-w-0">
              <span className="block text-sm text-foreground">Windows Hello</span>
              <span className="mt-1 block text-[13px] text-muted">
                {helloStatus ?? "Run a test verification with fingerprint or PIN."}
              </span>
            </span>
            <Button
              size="sm"
              className="shrink-0 min-w-[112px]"
              disabled={helloBusy}
              onClick={() => void configureHello()}
            >
              {helloBusy ? "Waiting…" : "Configure"}
            </Button>
          </div>
        </section>
      )}

      {/* Access + modules */}
      <div className="mt-[clamp(14px,2.2vh,22px)] grid grid-cols-1 gap-[clamp(14px,1.6vw,22px)] min-[1100px]:grid-cols-2">
        <section className="rounded-card border border-line bg-surface px-[clamp(18px,2vw,28px)] py-[clamp(18px,2.6vh,26px)]">
          <h2 className="text-[19px] font-semibold tracking-tight text-foreground">
            App access
          </h2>

          <ul className="mt-5 flex flex-col">
            {access.map((item) => (
              <li
                key={item.title}
                className="flex items-center gap-4 border-b border-line/30 py-4"
              >
                <item.icon
                  className="h-5 w-5 shrink-0 text-foreground"
                  strokeWidth={1.75}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-foreground">
                    {item.title}
                  </span>
                  <span className="mt-1 block text-[13px] text-muted">
                    {item.description}
                  </span>
                </span>
                <span className="shrink-0 text-sm text-subtle">{item.value}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-card border border-line bg-surface px-[clamp(18px,2vw,28px)] py-[clamp(18px,2.6vh,26px)]">
          <h2 className="text-[19px] font-semibold tracking-tight text-foreground">
            Module-level protection
          </h2>
          <p className="mt-2 text-sm text-subtle">
            Choose which areas require verification.
          </p>

          <ul className="mt-5 flex flex-col">
            {Object.entries(prefs.modules).map(([label, enabled]) => (
              <li
                key={label}
                className="flex items-center justify-between gap-4 py-[clamp(12px,1.8vh,18px)]"
              >
                <span className="text-sm text-foreground">{label}</span>
                <Toggle
                  label={label}
                  checked={enabled}
                  onChange={() => set({ modules: { ...prefs.modules, [label]: !enabled } })}
                />
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Privacy */}
      <section className="mt-[clamp(14px,2.2vh,22px)] rounded-card border border-line bg-surface px-[clamp(18px,2vw,30px)] py-[clamp(18px,2.6vh,26px)]">
        <h2 className="text-[19px] font-semibold tracking-tight text-foreground">
          Privacy by design
        </h2>

        <ul className="mt-5 flex flex-col">
          {[
            {
              icon: Database,
              title: "Account-synced storage",
              description: "Records live in your own Turso database, tied to your Google account.",
              value: "Turso",
            },
            {
              icon: Fingerprint,
              title: "Biometric handling",
              description: "Windows verifies identity; the app does not store fingerprint images.",
              value: "Windows",
            },
          ].map((item) => (
            <li
              key={item.title}
              className="flex items-center gap-4 border-b border-line/30 py-4"
            >
              <item.icon
                className="h-5 w-5 shrink-0 text-foreground"
                strokeWidth={1.75}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm text-foreground">{item.title}</span>
                <span className="mt-1 block text-[13px] text-muted">
                  {item.description}
                </span>
              </span>
              <span className="shrink-0 text-sm text-subtle">{item.value}</span>
            </li>
          ))}
        </ul>
      </section>
    </ModulePage>
  );
}
