import {
  Bell,
  CircleHelp,
  Database,
  Fingerprint,
  Keyboard,
  Palette,
  Search,
  Settings2,
  SlidersHorizontal,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ModulePage } from "@/components/module/ModulePage";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { usePreferences } from "@/hooks/usePreferences";
import { clearDomain, invalidateAll } from "@/store/dataStore";
import {
  dbPing,
  googleLogout,
  healthCheck,
  windowsHelloAvailable,
  windowsHelloVerify,
} from "@/services/desktop";
import { clearSession } from "@/services/session";
import { APP_NAME, APP_VERSION } from "@shared/constants";
import type { AccentChoice, ThemeChoice } from "@shared/types";

const SECTIONS = [
  { id: "general", label: "General", icon: SlidersHorizontal },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security & privacy", icon: Fingerprint },
  { id: "data", label: "Data", icon: Database },
  { id: "shortcuts", label: "Shortcuts", icon: Keyboard },
  { id: "about", label: "About", icon: CircleHelp },
];

const THEMES: { id: ThemeChoice; label: string }[] = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "system", label: "System" },
];

const ACCENTS: { id: AccentChoice; label: string; color: string }[] = [
  { id: "blue", label: "Blue", color: "#2563EB" },
  { id: "cream", label: "Cream", color: "#F5EFD9" },
  { id: "coral", label: "Coral", color: "#F26A4B" },
  { id: "jade", label: "Jade", color: "#2FBF71" },
];

const AUTO_LOCK: { value: number; label: string }[] = [
  { value: 0, label: "Never" },
  { value: 1, label: "1 minute" },
  { value: 2, label: "2 minutes" },
  { value: 5, label: "5 minutes" },
  { value: 15, label: "15 minutes" },
  { value: 30, label: "30 minutes" },
];

const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: "Ctrl + K", action: "Open the command palette" },
  { keys: "Ctrl + N", action: "Create a new item in the active module" },
  { keys: "Ctrl + ,", action: "Open Settings" },
  { keys: "Ctrl + L", action: "Open the Lock screen" },
  { keys: "Ctrl + B", action: "Toggle the sidebar" },
  { keys: "F11", action: "Toggle full screen" },
];

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

function selectClass(extra = "") {
  return `h-10 rounded-control border border-line bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none ${extra}`;
}

/**
 * Screen 18 — Settings. Every control writes through `usePreferences`
 * (localStorage instantly, Turso debounced) or runs a real backend call.
 */
export function SettingsView() {
  const navigate = useNavigate();
  const { prefs, set } = usePreferences();
  const [section, setSection] = useState("general");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const sections = SECTIONS.filter((item) =>
    item.label.toLowerCase().includes(query.trim().toLowerCase()),
  );

  async function run(action: () => Promise<string>) {
    setBusy(true);
    setStatus(null);
    try {
      setStatus(await action());
    } catch (err) {
      setStatus(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    try {
      await googleLogout();
    } catch {
      // Already signed out on the backend.
    }
    clearSession();
    invalidateAll();
    navigate("/unlock");
  }

  return (
    <ModulePage
      icon={Settings2}
      title="Settings"
      subtitle="Manage how KIVO looks, behaves and protects your local data."
      action={
        <div className="flex h-11 w-[clamp(220px,22vw,280px)] items-center gap-3 rounded-control border border-line bg-background px-4">
          <Search className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.75} />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a setting..."
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
          />
        </div>
      }
    >
      <div className="mt-[clamp(18px,3vh,30px)] grid grid-cols-1 gap-[clamp(16px,2vw,28px)] min-[1000px]:grid-cols-[clamp(200px,17vw,240px)_minmax(0,1fr)]">
        {/* Section nav (filtered by the search field) */}
        <nav className="h-fit rounded-card border border-line bg-surface p-3">
          <ul className="flex flex-col gap-1">
            {sections.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-left text-sm transition-colors duration-150 ${
                    item.id === section
                      ? "border border-line/40 border-l-[3px] border-l-primary bg-sunken font-medium text-foreground"
                      : "border border-transparent text-subtle hover:bg-hover hover:text-foreground"
                  }`}
                >
                  <item.icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  {item.label}
                </button>
              </li>
            ))}
            {sections.length === 0 && (
              <li className="px-3 py-2.5 text-sm text-muted">No matching setting.</li>
            )}
          </ul>
        </nav>

        {/* Content */}
        <div className="flex min-w-0 flex-col gap-[clamp(14px,2.2vh,22px)]">
          <div>
            <h2 className="text-[clamp(22px,2vw,26px)] font-semibold tracking-tight text-foreground">
              {SECTIONS.find((item) => item.id === section)?.label}
            </h2>
            <p className="mt-2 text-sm text-subtle">
              {section === "general" && "Workspace behaviour and everyday preferences."}
              {section === "appearance" && "Theme, accent and how the workspace feels."}
              {section === "notifications" && "What KIVO is allowed to tell you about."}
              {section === "security" && "How the workspace locks and who may open it."}
              {section === "data" && "Where your records live and how they are protected."}
              {section === "shortcuts" && "Keyboard shortcuts that work right now."}
              {section === "about" && "Version, connectivity and project details."}
            </p>
          </div>

          {section === "general" && (
            <>
              <section className="rounded-card border border-line bg-surface px-[clamp(18px,2vw,30px)] py-[clamp(16px,2.4vh,24px)]">
                <h3 className="text-[17px] font-semibold text-foreground">Startup &amp; behaviour</h3>
                <p className="mt-1.5 text-sm text-subtle">
                  Choose what happens when the application opens.
                </p>
                <div className="mt-4 h-px w-full bg-line/40" />

                <div className="mt-4 flex items-center justify-between gap-6 py-2">
                  <span className="min-w-0">
                    <span className="block text-sm text-foreground">Open Dashboard on launch</span>
                    <span className="mt-1 block text-[13px] text-muted">
                      Go straight to your overview after Windows sign-in.
                    </span>
                  </span>
                  <Toggle
                    label="Open Dashboard on launch"
                    checked={prefs.openDashboard}
                    onChange={() => set({ openDashboard: !prefs.openDashboard })}
                  />
                </div>
              </section>

              <section className="rounded-card border border-line bg-surface px-[clamp(18px,2vw,30px)] py-[clamp(16px,2.4vh,24px)]">
                <h3 className="text-[17px] font-semibold text-foreground">Account</h3>
                <p className="mt-1.5 text-sm text-subtle">
                  The Google account this workspace is synced to.
                </p>
                <div className="mt-4 h-px w-full bg-line/40" />
                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 py-2">
                  <span className="min-w-0 text-sm text-foreground">
                    Signed in — your records follow this account.
                  </span>
                  <Button size="sm" variant="secondary" onClick={handleSignOut}>
                    Sign out
                  </Button>
                </div>
              </section>
            </>
          )}

          {section === "appearance" && (
            <section className="rounded-card border border-line bg-surface px-[clamp(18px,2vw,30px)] py-[clamp(16px,2.4vh,24px)]">
              <h3 className="text-[17px] font-semibold text-foreground">Appearance</h3>
              <p className="mt-1.5 text-sm text-subtle">
                Keep the interface comfortable across long work sessions.
              </p>
              <div className="mt-4 h-px w-full bg-line/40" />

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4 py-2">
                <span className="text-sm text-foreground">Theme</span>
                <div className="flex items-center gap-3">
                  {THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => set({ theme: theme.id })}
                      className={`h-9 min-w-[76px] rounded-control px-4 text-sm transition-colors duration-150 ${
                        theme.id === prefs.theme
                          ? "border border-line/70 font-medium text-foreground"
                          : "border border-transparent text-subtle hover:text-foreground"
                      }`}
                    >
                      {theme.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-4 py-2">
                <span className="text-sm text-foreground">Accent colour</span>
                <div className="flex items-center gap-7">
                  {ACCENTS.map((accent) => (
                    <button
                      key={accent.id}
                      type="button"
                      onClick={() => set({ accent: accent.id })}
                      className="flex flex-col items-center gap-2"
                      aria-label={accent.label}
                      aria-pressed={accent.id === prefs.accent}
                    >
                      <span
                        className={`h-5 w-5 rounded-full ${
                          accent.id === prefs.accent
                            ? "ring-2 ring-foreground ring-offset-2 ring-offset-surface"
                            : ""
                        }`}
                        style={{ backgroundColor: accent.color }}
                      />
                      <span className="text-[12px] text-subtle">{accent.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <p className="mt-4 text-[13px] text-muted">
                Applied instantly and saved to your account.
              </p>
            </section>
          )}

          {section === "notifications" && (
            <section className="rounded-card border border-line bg-surface px-[clamp(18px,2vw,30px)] py-[clamp(16px,2.4vh,24px)]">
              <h3 className="text-[17px] font-semibold text-foreground">Notifications</h3>
              <p className="mt-1.5 text-sm text-subtle">
                Task reminders and calendar alerts from Windows.
              </p>
              <div className="mt-4 h-px w-full bg-line/40" />

              <div className="mt-4 flex items-center justify-between gap-6 py-2">
                <span className="min-w-0">
                  <span className="block text-sm text-foreground">Reminders</span>
                  <span className="mt-1 block text-[13px] text-muted">
                    Notify me about due tasks and upcoming events.
                  </span>
                </span>
                <Toggle
                  label="Reminders"
                  checked={prefs.reminders}
                  onChange={() => set({ reminders: !prefs.reminders })}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-4 py-2">
                <span className="min-w-0">
                  <span className="block text-sm text-foreground">Quiet hours</span>
                  <span className="mt-1 block text-[13px] text-muted">
                    No notifications during this window.
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <select
                    aria-label="Quiet hours start"
                    value={prefs.quietHours.start}
                    onChange={(event) =>
                      set({
                        quietHours: { ...prefs.quietHours, start: Number(event.target.value) },
                      })
                    }
                    className={selectClass()}
                  >
                    {HOURS.map((hour) => (
                      <option key={hour} value={hour}>
                        {String(hour).padStart(2, "0")}:00
                      </option>
                    ))}
                  </select>
                  <span className="text-sm text-muted">→</span>
                  <select
                    aria-label="Quiet hours end"
                    value={prefs.quietHours.end}
                    onChange={(event) =>
                      set({
                        quietHours: { ...prefs.quietHours, end: Number(event.target.value) },
                      })
                    }
                    className={selectClass()}
                  >
                    {HOURS.map((hour) => (
                      <option key={hour} value={hour}>
                        {String(hour).padStart(2, "0")}:00
                      </option>
                    ))}
                  </select>
                </span>
              </div>
            </section>
          )}

          {section === "security" && (
            <>
              <section className="rounded-card border border-line bg-surface px-[clamp(18px,2vw,30px)] py-[clamp(16px,2.4vh,24px)]">
                <h3 className="text-[17px] font-semibold text-foreground">Security &amp; privacy</h3>
                <p className="mt-1.5 text-sm text-subtle">
                  Optional protection for your local workspace.
                </p>
                <div className="mt-4 h-px w-full bg-line/40" />

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 py-2">
                  <span className="flex min-w-0 items-center gap-4">
                    <Fingerprint className="h-5 w-5 shrink-0 text-foreground" strokeWidth={1.75} />
                    <span className="min-w-0">
                      <span className="block text-sm text-foreground">Windows Hello</span>
                      <span className="mt-1 block text-[13px] text-muted">
                        Use fingerprint or PIN when available on this device.
                      </span>
                    </span>
                  </span>
                  <Button
                    size="sm"
                    className="shrink-0 min-w-[112px]"
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        const available = await windowsHelloAvailable();
                        if (!available) {
                          return "Windows Hello isn't set up on this PC yet.";
                        }
                        const verified = await windowsHelloVerify("Confirm it's you for KIVO");
                        return verified
                          ? "Verified — Windows Hello is ready."
                          : "Verification cancelled.";
                      })
                    }
                  >
                    {busy ? "Waiting…" : "Configure"}
                  </Button>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-4 py-2">
                  <span className="text-sm text-foreground">Lock on launch</span>
                  <Toggle
                    label="Lock on launch"
                    checked={prefs.lockOnLaunch}
                    onChange={() => set({ lockOnLaunch: !prefs.lockOnLaunch })}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-4 py-2">
                  <span className="text-sm text-foreground">Auto-lock after</span>
                  <select
                    aria-label="Auto-lock delay"
                    value={prefs.autoLockMinutes}
                    onChange={(event) => set({ autoLockMinutes: Number(event.target.value) })}
                    className={selectClass()}
                  >
                    {AUTO_LOCK.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </section>

              <section className="rounded-card border border-line bg-surface px-[clamp(18px,2vw,30px)] py-[clamp(16px,2.4vh,24px)]">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 shrink-0 text-foreground" strokeWidth={1.75} />
                  <h3 className="text-[17px] font-semibold text-foreground">Privacy</h3>
                </div>
                <p className="mt-2 text-sm text-subtle">
                  KIVO never sees your biometric data — Windows verifies the
                  fingerprint and only reports yes or no. Your records are
                  stored in your own Turso database.
                </p>
              </section>
            </>
          )}

          {section === "data" && (
            <>
              <section className="rounded-card border border-line bg-surface px-[clamp(18px,2vw,30px)] py-[clamp(16px,2.4vh,24px)]">
                <h3 className="text-[17px] font-semibold text-foreground">Database</h3>
                <p className="mt-1.5 text-sm text-subtle">
                  Your records sync to the Turso database tied to your account.
                </p>
                <div className="mt-4 h-px w-full bg-line/40" />
                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 py-2">
                  <span className="text-sm text-foreground">Connection</span>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => run(async () => `Database ${await dbPing()} — schema up to date.`)}
                  >
                    {busy ? "Checking…" : "Check now"}
                  </Button>
                </div>
              </section>


              <section className="rounded-card border border-line bg-surface px-[clamp(18px,2vw,30px)] py-[clamp(16px,2.4vh,24px)]">
                <h3 className="text-[17px] font-semibold text-foreground">Reset</h3>
                <p className="mt-1.5 text-sm text-subtle">
                  Remove every record in this workspace and start from zero.
                </p>
                <div className="mt-4 h-px w-full bg-line/40" />
                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 py-2">
                  <span className="text-sm text-foreground">Clear workspace data</span>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        await clearDomain();
                        return "Workspace cleared — everything starts from zero.";
                      })
                    }
                  >
                    {busy ? "Clearing…" : "Clear everything"}
                  </Button>
                </div>
              </section>
            </>
          )}

          {section === "shortcuts" && (
            <section className="rounded-card border border-line bg-surface px-[clamp(18px,2vw,30px)] py-[clamp(16px,2.4vh,24px)]">
              <h3 className="text-[17px] font-semibold text-foreground">Keyboard shortcuts</h3>
              <p className="mt-1.5 text-sm text-subtle">
                Available anywhere in the workspace.
              </p>
              <div className="mt-4 h-px w-full bg-line/40" />
              <ul className="mt-2 divide-y divide-line/30">
                {SHORTCUTS.map((shortcut) => (
                  <li
                    key={shortcut.keys}
                    className="flex items-center justify-between gap-4 py-2.5"
                  >
                    <span className="text-sm text-foreground">{shortcut.action}</span>
                    <kbd className="rounded-control border border-line/60 bg-background px-2.5 py-1 text-[12px] text-subtle">
                      {shortcut.keys}
                    </kbd>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {section === "about" && (
            <section className="rounded-card border border-line bg-surface px-[clamp(18px,2vw,30px)] py-[clamp(16px,2.4vh,24px)]">
              <div className="brand-plate mb-5 flex w-fit items-center justify-center rounded-control px-5 py-4">
                <img
                  src="/logos/KIVO-About-Logo.png"
                  alt="KIVO"
                  className="h-[clamp(72px,10vh,104px)] w-auto"
                />
              </div>
              <h3 className="text-[17px] font-semibold text-foreground">
                {APP_NAME} desktop
              </h3>
              <p className="mt-1.5 text-sm text-subtle">
                Local-first productivity workspace for Windows.
              </p>
              <div className="mt-4 h-px w-full bg-line/40" />
              <ul className="mt-2 divide-y divide-line/30">
                <li className="flex items-center justify-between gap-4 py-2.5">
                  <span className="text-sm text-foreground">Version</span>
                  <span className="text-sm text-subtle">{APP_VERSION}</span>
                </li>
                <li className="flex items-center justify-between gap-4 py-2.5">
                  <span className="text-sm text-foreground">Developed by</span>
                  <span className="text-sm text-subtle">Musab Dawood</span>
                </li>
                <li className="flex items-center justify-between gap-4 py-2.5">
                  <span className="text-sm text-foreground">Backend</span>
                  <span className="text-sm text-subtle">Tauri 2 · Rust · Turso</span>
                </li>
                <li className="flex items-center justify-between gap-4 py-2.5">
                  <span className="text-sm text-foreground">IPC health check</span>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    onClick={() =>
                      run(async () => `Backend ${await healthCheck()}.`)
                    }
                  >
                    {busy ? "Checking…" : "Run check"}
                  </Button>
                </li>
              </ul>
            </section>
          )}

          {status && (
            <p className="text-[13px] leading-relaxed text-muted" role="status">
              {status}
            </p>
          )}

          <p className="text-[13px] text-muted">
            Changes are stored locally and synced to your account.
          </p>
        </div>
      </div>
    </ModulePage>
  );
}
