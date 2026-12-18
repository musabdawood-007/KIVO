import { SetupShell } from "@/components/common/SetupShell";
import { RadioCard } from "@/components/ui/RadioCard";
import { usePreferences } from "@/hooks/usePreferences";
import type { AccentChoice, ThemeChoice } from "@shared/types";

const ACCENTS: { id: AccentChoice; label: string; color: string }[] = [
  { id: "blue", label: "Blue", color: "#3b82f6" },
  { id: "cream", label: "Cream", color: "#efe7d3" },
  { id: "coral", label: "Coral", color: "#f0796d" },
  { id: "jade", label: "Jade", color: "#2fa97c" },
];

/**
 * Screen 04 — Setup step 3: appearance.
 *
 * Every choice writes through `usePreferences`, so the theme repaints the
 * whole app immediately, survives a restart (localStorage) and follows the
 * Google account (Turso).
 */
export function SetupAppearanceView() {
  const { prefs, set } = usePreferences();
  const theme: ThemeChoice = prefs.theme === "system" ? "dark" : prefs.theme;
  const accent = prefs.accent;
  const startup = prefs.openDashboard;
  const reminders = prefs.reminders;

  const chooseTheme = (value: ThemeChoice) => set({ theme: value });
  const chooseAccent = (value: AccentChoice) => set({ accent: value });

  return (
    <SetupShell
      step={3}
      title="Make the workspace yours"
      lead="Set a comfortable starting point. Every preference can be adjusted later in Settings."
      backLabel="Back"
      backTo="/setup/security"
      nextLabel="Review workspace"
      nextTo="/setup/complete"
      aside={
        <>
          <h2 className="text-[22px] font-semibold tracking-tight text-foreground">
            A few useful defaults
          </h2>

          <p className="mt-7 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            Startup
          </p>
          <div className="mt-3">
            <RadioCard
              selected={startup}
              onSelect={() => set({ openDashboard: !startup })}
              title="Open Dashboard"
              description="Go straight to your overview after launch."
            />
          </div>

          <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            Reminders
          </p>
          <div className="mt-3">
            <RadioCard
              selected={reminders}
              onSelect={() => set({ reminders: !reminders })}
              title="Enable reminders"
              description="Task and calendar notifications from Windows."
            />
          </div>
        </>
      }
    >
      <h2 className="text-[22px] font-semibold tracking-tight text-foreground">
        Choose your theme
      </h2>

      <div className="mt-6 grid grid-cols-2 gap-4">
        <RadioCard
          selected={theme === "light"}
          onSelect={() => chooseTheme("light")}
          title="Light"
          description="A bright, clear workspace for daytime use."
        />
        <RadioCard
          selected={theme === "dark"}
          onSelect={() => chooseTheme("dark")}
          title="Dark"
          description="A calm graphite workspace with restrained contrast."
        />
      </div>

      <p className="mt-7 text-base font-semibold text-foreground">
        Accent colour
      </p>

      <div className="mt-5 flex items-center gap-12">
        {ACCENTS.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => chooseAccent(option.id)}
            className="flex items-center gap-3"
          >
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full border-2 ${
                accent === option.id ? "border-primary" : "border-transparent"
              }`}
            >
              <span
                className="h-5 w-5 rounded-full"
                style={{ backgroundColor: option.color }}
              />
            </span>
            <span className="text-sm text-foreground">{option.label}</span>
          </button>
        ))}
      </div>
    </SetupShell>
  );
}
